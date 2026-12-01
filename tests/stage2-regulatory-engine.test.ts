import { describe, expect, it } from 'vitest';
import { BusinessRuleError } from '@/core/errors/AppError';
import type { ActorContext } from '@/core/types/auth.types';
import { AuditService, computeAuditRowHash, GENESIS_HASH } from '@/services/audit.service';
import { BatchLedgerService } from '@/services/batch-ledger.service';
import { ClearanceService } from '@/services/clearance.service';
import { QuarantineLabService } from '@/services/quarantine-lab.service';
import { TransitService } from '@/services/transit.service';
import type { AuditEntryRecord, AuditRepository } from '@/repositories/audit.repository';
import type {
  BatchLedgerRepository,
  BatchLockState,
  LedgerTxRecord,
} from '@/repositories/batch-ledger.repository';

/**
 * In-memory serialized lock simulator for BatchLedgerRepository to test
 * TC-01, TC-02, TC-03, and TC-13 (concurrent deductions).
 */
function createInMemoryLedgerRepo(initial: BatchLockState): BatchLedgerRepository {
  let state: BatchLockState = { ...initial };
  const txs = new Map<string, LedgerTxRecord>();
  let seq = 1n;
  let lockChain: Promise<void> = Promise.resolve();

  return {
    async findByIdempotencyKey(key: string): Promise<LedgerTxRecord | null> {
      return txs.get(key) ?? null;
    },
    async executeLockedLedgerMutation(
      batchId: bigint,
      mutate: (lockedBatch: BatchLockState) => {
        idempotencyKey: string;
        txType: string;
        quantityDelta: number;
        referenceType: string;
        referenceId: bigint;
        reversalOfId?: bigint;
        createdById: bigint;
        approvedById?: bigint;
      },
    ): Promise<LedgerTxRecord> {
      let releaseLock!: () => void;
      const prev = lockChain;
      lockChain = new Promise<void>((resolve) => {
        releaseLock = resolve;
      });
      await prev;
      try {
        const spec = mutate({ ...state });
        const nextBalance = Number((state.availableBalance + spec.quantityDelta).toFixed(3));
        state = { ...state, availableBalance: nextBalance };
        const record: LedgerTxRecord = {
          id: seq++,
          transactionUuid: `uuid-${seq.toString()}`,
          idempotencyKey: spec.idempotencyKey,
          batchId,
          txType: spec.txType,
          quantityDelta: spec.quantityDelta,
          balanceAfter: nextBalance,
          referenceType: spec.referenceType,
          referenceId: spec.referenceId,
          reversalOfId: spec.reversalOfId ?? null,
          createdById: spec.createdById,
          approvedById: spec.approvedById ?? null,
          createdAt: new Date(),
        };
        txs.set(spec.idempotencyKey, record);
        return record;
      } finally {
        releaseLock();
      }
    },
  } as unknown as BatchLedgerRepository;
}

describe('Stage 2 — Regulatory Engine, Batch Ledger, Quarantine/Lab, Transit QR & Audit Chain', () => {
  const regDirector: ActorContext = {
    userId: 2n,
    username: 'director',
    roleCode: 'reg_director',
    portal: 'EMPLOYEES',
    isTechnicalAdmin: false,
    permissions: ['regulatory.quarantine.approve'],
    scope: { companyId: null, portId: null, branchId: null },
  };

  it('TC-01: blocks transit movement on a quarantined batch (Hard-Lock)', async () => {
    const repo = createInMemoryLedgerRepo({
      id: 10n,
      availableBalance: 5000,
      isQuarantined: true,
      status: 'UNDER_QUARANTINE',
    });
    const service = new BatchLedgerService(repo);

    await expect(
      service.postTransaction({
        idempotencyKey: 'idem-tc01',
        batchId: 10n,
        txType: 'TRANSIT_RESERVE',
        quantityDelta: -100,
        referenceType: 'TRANSIT_PERMIT',
        referenceId: 1n,
        createdById: 20n,
      }),
    ).rejects.toThrow(BusinessRuleError);
  });

  it('TC-02: blocks transit quantity exceeding available balance', async () => {
    const repo = createInMemoryLedgerRepo({
      id: 11n,
      availableBalance: 500,
      isQuarantined: false,
      status: 'FINAL_RELEASED',
    });
    const service = new BatchLedgerService(repo);

    await expect(
      service.postTransaction({
        idempotencyKey: 'idem-tc02',
        batchId: 11n,
        txType: 'TRANSIT_RESERVE',
        quantityDelta: -600,
        referenceType: 'TRANSIT_PERMIT',
        referenceId: 2n,
        createdById: 20n,
      }),
    ).rejects.toThrow(BusinessRuleError);
  });

  it('TC-03: prevents duplicate ledger deductions via Idempotency-Key', async () => {
    const repo = createInMemoryLedgerRepo({
      id: 12n,
      availableBalance: 1000,
      isQuarantined: false,
      status: 'FINAL_RELEASED',
    });
    const service = new BatchLedgerService(repo);

    const first = await service.postTransaction({
      idempotencyKey: 'idem-duplicate-key',
      batchId: 12n,
      txType: 'TRANSIT_RESERVE',
      quantityDelta: -250,
      referenceType: 'TRANSIT_PERMIT',
      referenceId: 3n,
      createdById: 20n,
    });

    const second = await service.postTransaction({
      idempotencyKey: 'idem-duplicate-key',
      batchId: 12n,
      txType: 'TRANSIT_RESERVE',
      quantityDelta: -250,
      referenceType: 'TRANSIT_PERMIT',
      referenceId: 3n,
      createdById: 20n,
    });

    expect(first.id).toBe(second.id);
    expect(second.balanceAfter).toBe(750);
  });

  it('TC-13: prevents negative balance under concurrent deduction requests', async () => {
    const repo = createInMemoryLedgerRepo({
      id: 13n,
      availableBalance: 1000,
      isQuarantined: false,
      status: 'FINAL_RELEASED',
    });
    const service = new BatchLedgerService(repo);

    const results = await Promise.allSettled([
      service.postTransaction({
        idempotencyKey: 'conc-1',
        batchId: 13n,
        txType: 'TRANSIT_RESERVE',
        quantityDelta: -700,
        referenceType: 'TRANSIT_PERMIT',
        referenceId: 101n,
        createdById: 20n,
      }),
      service.postTransaction({
        idempotencyKey: 'conc-2',
        batchId: 13n,
        txType: 'TRANSIT_RESERVE',
        quantityDelta: -700,
        referenceType: 'TRANSIT_PERMIT',
        referenceId: 102n,
        createdById: 20n,
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
  });

  it('TC-04 & TC-05: blocks quarantine release without lab result or with FAIL result, allows PASS', () => {
    const service = new QuarantineLabService();

    // TC-04: No lab result
    expect(() =>
      service.validateQuarantineReleaseApproval(regDirector, {
        batchId: 1n,
        currentBatchStatus: 'UNDER_QUARANTINE',
        requestedQuantity: 1000,
        quarantinedQuantity: 1000,
        requestedById: 20n,
        labResult: null,
      }),
    ).toThrow(BusinessRuleError);

    // TC-05: FAIL lab result
    expect(() =>
      service.validateQuarantineReleaseApproval(regDirector, {
        batchId: 1n,
        currentBatchStatus: 'LAB_TESTING',
        requestedQuantity: 1000,
        quarantinedQuantity: 1000,
        requestedById: 20n,
        labResult: { id: 5n, outcome: 'FAIL', approvedById: 30n },
      }),
    ).toThrow(BusinessRuleError);

    // Valid PASS & approved
    const ok = service.validateQuarantineReleaseApproval(regDirector, {
      batchId: 1n,
      currentBatchStatus: 'LAB_TESTING',
      requestedQuantity: 1000,
      quarantinedQuantity: 1000,
      requestedById: 20n,
      labResult: { id: 6n, outcome: 'PASS', approvedById: 30n },
    });
    expect(ok.nextBatchStatus).toBe('FINAL_RELEASED');
    expect(ok.remainingQuarantined).toBe(0);
  });

  it('TC-08 & TC-09: detects EXPIRED and CANCELLED transit permits during QR verification', () => {
    const service = new TransitService();
    const futureExpiry = new Date(Date.now() + 3600 * 1000);
    const pastExpiry = new Date(Date.now() - 3600 * 1000);

    const signedActive = service.signPermitQr('TP-2026-001', 1n, futureExpiry, 'v1');
    const validRes = service.verifyPermitQr(
      {
        permitNumber: 'TP-2026-001',
        status: 'ISSUED',
        qrKeyVersion: signedActive.keyVersion,
        qrSignature: signedActive.signature,
        expiresAt: futureExpiry,
        destGovernorateId: 1n,
      },
      signedActive.signature,
      signedActive.keyVersion,
    );
    expect(validRes.valid).toBe(true);
    expect(validRes.status).toBe('VALID');

    // TC-08: Expired
    const signedExpired = service.signPermitQr('TP-2026-002', 1n, pastExpiry, 'v1');
    const expiredRes = service.verifyPermitQr(
      {
        permitNumber: 'TP-2026-002',
        status: 'ISSUED',
        qrKeyVersion: signedExpired.keyVersion,
        qrSignature: signedExpired.signature,
        expiresAt: pastExpiry,
        destGovernorateId: 1n,
      },
      signedExpired.signature,
      signedExpired.keyVersion,
    );
    expect(expiredRes.valid).toBe(false);
    expect(expiredRes.status).toBe('EXPIRED');

    // TC-09: Cancelled
    const cancelledRes = service.verifyPermitQr(
      {
        permitNumber: 'TP-2026-001',
        status: 'CANCELLED',
        qrKeyVersion: signedActive.keyVersion,
        qrSignature: signedActive.signature,
        expiresAt: futureExpiry,
        destGovernorateId: 1n,
      },
      signedActive.signature,
      signedActive.keyVersion,
    );
    expect(cancelledRes.valid).toBe(false);
    expect(cancelledRes.status).toBe('CANCELLED');
  });

  it('TC-17: detects tampering in AuditLog hash chain', () => {
    const auditService = new AuditService({} as AuditRepository);

    const row1Hash = computeAuditRowHash({
      prevHash: GENESIS_HASH,
      correlationId: 'c-1',
      actorUserId: '2',
      action: 'RELEASE_DECISION',
      entityType: 'ShipmentBatch',
      entityId: '10',
      afterJson: { status: 'FINAL_RELEASED' },
    });

    const row2Hash = computeAuditRowHash({
      prevHash: row1Hash,
      correlationId: 'c-2',
      actorUserId: '2',
      action: 'TRANSIT_ISSUED',
      entityType: 'TransitPermit',
      entityId: '50',
      afterJson: { qty: 1000 },
    });

    const validEntries: AuditEntryRecord[] = [
      {
        id: 1n,
        correlationId: 'c-1',
        actorUserId: 2n,
        action: 'RELEASE_DECISION',
        entityType: 'ShipmentBatch',
        entityId: '10',
        beforeJson: null,
        afterJson: { status: 'FINAL_RELEASED' },
        prevHash: GENESIS_HASH,
        rowHash: row1Hash,
        createdAt: new Date(),
      },
      {
        id: 2n,
        correlationId: 'c-2',
        actorUserId: 2n,
        action: 'TRANSIT_ISSUED',
        entityType: 'TransitPermit',
        entityId: '50',
        beforeJson: null,
        afterJson: { qty: 1000 },
        prevHash: row1Hash,
        rowHash: row2Hash,
        createdAt: new Date(),
      },
    ];

    expect(auditService.verifyChain(validEntries).valid).toBe(true);

    // Tamper with row 1 payload
    const tampered = validEntries.map((e, idx) =>
      idx === 0 ? { ...e, afterJson: { status: 'TAMPERED' } } : e,
    );
    const check = auditService.verifyChain(tampered);
    expect(check.valid).toBe(false);
    expect(check.brokenAtId).toBe('1');
    expect(check.reason).toBe('ROW_HASH_TAMPERED');
  });

  it('validates remaining shelf-life calculation and minimum threshold', () => {
    const clearance = new ClearanceService();
    const mfg = new Date('2026-01-01T00:00:00Z');
    const exp = new Date('2028-01-01T00:00:00Z');
    const arrival = new Date('2026-07-02T00:00:00Z');
    const pct = clearance.computeRemainingShelfLifePct(mfg, exp, arrival);
    expect(pct).toBeGreaterThan(70);
  });
});
