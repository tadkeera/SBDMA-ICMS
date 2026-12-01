import { describe, expect, it, vi } from 'vitest';
import { AuthorizationError } from '@/core/errors/AppError';
import type { ActorContext } from '@/core/types/auth.types';
import type { ShipmentRepository } from '@/repositories/shipment.repository';
import type { TransitRepository } from '@/repositories/transit.repository';
import type { AuditService } from '@/services/audit.service';
import { ClearanceService } from '@/services/clearance.service';
import { RegulatoryWorkflowService } from '@/services/regulatory-workflow.service';
import { TransitService } from '@/services/transit.service';

describe('Phase 2 — Regulatory Core Workflows (Shipments, Scoping, QR Verification & Audit Integration)', () => {
  const companyActor: ActorContext = {
    userId: 10n,
    username: 'company_aden',
    roleCode: 'company_admin',
    portal: 'COMPANY',
    isTechnicalAdmin: false,
    permissions: ['regulatory.shipment.execute', 'regulatory.shipment.view'],
    scope: { companyId: 100n, portId: null, branchId: null },
  };

  const branchActor: ActorContext = {
    userId: 30n,
    username: 'branch_aden',
    roleCode: 'branch_officer',
    portal: 'BRANCHES',
    isTechnicalAdmin: false,
    permissions: ['inventory.transit.execute'],
    scope: { companyId: null, portId: null, branchId: 1n },
  };

  it('registers shipment with computed shelf-life and emits AuditLog, blocking cross-company registration', async () => {
    const createShipment = vi.fn().mockResolvedValue({
      id: '501',
      shipmentNumber: 'SHP-2026-001',
      importPermitNumber: 'IMP-2026-001',
      companyId: '100',
      portId: '1',
      status: 'SUBMITTED',
      arrivalDate: '2026-06-01T00:00:00.000Z',
      createdAt: '2026-06-01T00:00:00.000Z',
    });
    const auditLog = vi.fn().mockResolvedValue(undefined);

    const workflow = new RegulatoryWorkflowService(
      { createShipment } as unknown as ShipmentRepository,
      {} as unknown as TransitRepository,
      new ClearanceService(),
      new TransitService(),
      { log: auditLog } as unknown as AuditService,
    );

    const basePayload = {
      shipmentNumber: 'SHP-2026-001',
      importPermitNumber: 'IMP-2026-001',
      companyId: 100n,
      portId: 1n,
      arrivalDate: new Date('2026-06-01T00:00:00Z'),
      items: [
        {
          drugCatalogId: 5n,
          totalQuantity: 1000,
          unit: 'BOX',
          batches: [
            {
              batchNumber: 'B-01',
              manufactureDate: new Date('2026-01-01T00:00:00Z'),
              expiryDate: new Date('2028-01-01T00:00:00Z'),
              importedQuantity: 1000,
            },
          ],
        },
      ],
    };

    // Valid company scope
    const created = await workflow.registerShipment(companyActor, basePayload, 'corr-1');
    expect(created.id).toBe('501');
    expect(auditLog).toHaveBeenCalledTimes(1);

    // Cross-company IDOR attempt -> blocked
    await expect(
      workflow.registerShipment(companyActor, { ...basePayload, companyId: 999n }, 'corr-2'),
    ).rejects.toThrow(AuthorizationError);
  });

  it('verifies transit QR against DB record, logs checkpoint verification, and emits audit entry', async () => {
    const transitService = new TransitService();
    const expiresAt = new Date(Date.now() + 3600 * 1000);
    const signed = transitService.signPermitQr('TP-2026-999', 1n, expiresAt, 'v1');

    const logCheckpointVerification = vi.fn().mockResolvedValue(undefined);
    const auditLog = vi.fn().mockResolvedValue(undefined);

    const workflow = new RegulatoryWorkflowService(
      {} as unknown as ShipmentRepository,
      {
        findByPermitNumber: vi.fn().mockResolvedValue({
          id: 99n,
          permitNumber: 'TP-2026-999',
          companyId: 100n,
          destGovernorateId: 1n,
          status: 'ISSUED',
          qrKeyVersion: signed.keyVersion,
          qrSignature: signed.signature,
          expiresAt,
        }),
        logCheckpointVerification,
      } as unknown as TransitRepository,
      new ClearanceService(),
      transitService,
      { log: auditLog } as unknown as AuditService,
    );

    const res = await workflow.verifyTransitQrAtCheckpoint(
      branchActor,
      {
        permitNumber: 'TP-2026-999',
        signature: signed.signature,
        keyVersion: signed.keyVersion,
        checkpointId: 7n,
      },
      'corr-qr-1',
    );

    expect(res.valid).toBe(true);
    expect(res.status).toBe('VALID');
    expect(logCheckpointVerification).toHaveBeenCalledTimes(1);
    expect(auditLog).toHaveBeenCalledTimes(1);
  });
});
