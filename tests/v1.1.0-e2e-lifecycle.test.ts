import { describe, expect, it } from 'vitest';
import type { ActorContext } from '@/core/types/auth.types';
import { addDecimal } from '@/helpers/decimal';
import { ClearanceService } from '@/services/clearance.service';
import { QuarantineLabService } from '@/services/quarantine-lab.service';
import { TransitService } from '@/services/transit.service';

describe('v1.1.0 — End-to-End Regulatory Lifecycle (Shipment -> Quarantine -> Lab PASS -> Release -> Transit QR)', () => {
  const director: ActorContext = {
    userId: 2n,
    username: 'director',
    roleCode: 'reg_director',
    portal: 'EMPLOYEES',
    isTechnicalAdmin: false,
    permissions: ['regulatory.quarantine.approve', 'inventory.transit.approve'],
    scope: { companyId: null, portId: null, branchId: null },
  };

  it('executes complete compliant regulatory flow from arrival to checkpoint QR verification', () => {
    const clearance = new ClearanceService();
    const quarantineLab = new QuarantineLabService();
    const transit = new TransitService();

    // 1. Remaining shelf-life check at port arrival
    const shelfLife = clearance.computeRemainingShelfLifePct(
      new Date('2026-01-01T00:00:00Z'),
      new Date('2028-01-01T00:00:00Z'),
      new Date('2026-04-01T00:00:00Z'),
    );
    expect(shelfLife).toBeGreaterThan(66.67);

    // 2. Conditional Quarantine decision at port (Maker-Checker: inspector 20 -> director 2)
    const statusAfterPort = clearance.validateReleaseDecision(director, {
      currentStatus: 'PENDING_INSPECTION',
      decisionType: 'CONDITIONAL_QUARANTINE',
      createdById: 20n,
      remainingShelfLifePct: shelfLife,
      minShelfLifePct: 66.67,
    });
    expect(statusAfterPort).toBe('UNDER_QUARANTINE');

    // 3. Lab PASS result received -> Quarantine Release approved
    const release = quarantineLab.validateQuarantineReleaseApproval(director, {
      batchId: 1001n,
      currentBatchStatus: 'LAB_TESTING',
      requestedQuantity: 5000,
      quarantinedQuantity: 5000,
      requestedById: 20n,
      labResult: { id: 88n, outcome: 'PASS', approvedById: 30n },
    });
    expect(release.nextBatchStatus).toBe('FINAL_RELEASED');

    // 4. Exact decimal balance after lab sample (-10) and transit reserve (-1500.5)
    const afterSample = addDecimal(5000, -10);
    const afterTransit = addDecimal(afterSample, -1500.5);
    expect(afterTransit).toBe(3489.5);

    // 5. Transit Permit QR signing & checkpoint verification
    const expiresAt = new Date(Date.now() + 7200 * 1000);
    const qr = transit.signPermitQr('TP-2026-E2E', 1n, expiresAt, 'v1');
    const check = transit.verifyPermitQr(
      {
        permitNumber: 'TP-2026-E2E',
        status: 'ISSUED',
        qrKeyVersion: qr.keyVersion,
        qrSignature: qr.signature,
        expiresAt,
        destGovernorateId: 1n,
      },
      qr.signature,
      qr.keyVersion,
    );
    expect(check.valid).toBe(true);
    expect(check.status).toBe('VALID');
  });
});
