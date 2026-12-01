import { describe, expect, it, vi } from 'vitest';
import { AuthorizationError, BusinessRuleError, ValidationError } from '@/core/errors/AppError';
import type { ActorContext } from '@/core/types/auth.types';
import { validateFileMagicBytes } from '@/integrations/local-storage.adapter';
import { ReliableJobRunner } from '@/jobs/job-runner.service';
import { EnforcementService } from '@/services/enforcement.service';
import { InspectionService } from '@/services/inspection.service';
import { OfflineSyncService, type OfflineSyncStore } from '@/services/offline-sync.service';

describe('Stage 3 — Inspection, Enforcement, Offline-First Sync, Jobs & Storage', () => {
  it('TC-14: fails warehouse inspection on critical violation even with >= 90% score, and handles overdue CAPA with feature flag', () => {
    const service = new InspectionService();
    const evalResult = service.evaluateInspection([
      { itemCode: 'GSP-01', maxScore: 90, earnedScore: 90, severity: 'MINOR', isMandatory: false, compliant: true },
      { itemCode: 'GSP-CRIT', maxScore: 10, earnedScore: 0, severity: 'CRITICAL', isMandatory: true, compliant: false },
    ]);

    expect(evalResult.percentageScore).toBe(90);
    expect(evalResult.hasCriticalFailure).toBe(true);
    expect(evalResult.outcome).toBe('FAILED_CRITICAL');

    const pastDue = new Date(Date.now() - 86400 * 1000);
    const escalatedOnly = service.evaluateOverdueCriticalCapa({
      severity: 'CRITICAL',
      dueDate: pastDue,
      status: 'OPEN',
      autoSuspendFeatureEnabled: false,
    });
    expect(escalatedOnly.escalatedToDirector).toBe(true);
    expect(escalatedOnly.autoSuspended).toBe(false);

    const autoSuspended = service.evaluateOverdueCriticalCapa({
      severity: 'CRITICAL',
      dueDate: pastDue,
      status: 'OPEN',
      autoSuspendFeatureEnabled: true,
    });
    expect(autoSuspended.autoSuspended).toBe(true);
  });

  it('TC-15: enforces scoped administrative holds, Maker-Checker on lift, and appeals feature flag', () => {
    const service = new EnforcementService();
    const holds = [
      { scopeType: 'WAREHOUSE' as const, scopeId: 50n, holdType: 'TEMPORARY' as const, isActive: true },
    ];

    expect(service.isEntityUnderHold(holds, { warehouseId: 50n })).toBe(true);
    expect(service.isEntityUnderHold(holds, { warehouseId: 99n })).toBe(false);

    const director: ActorContext = {
      userId: 2n,
      username: 'director',
      roleCode: 'reg_director',
      portal: 'EMPLOYEES',
      isTechnicalAdmin: false,
      permissions: [],
      scope: { companyId: null, portId: null, branchId: null },
    };

    expect(() => service.validateLiftHold(director, 2n)).toThrow(AuthorizationError);
    expect(() => service.validateLiftHold(director, 5n)).not.toThrow();
    expect(() => service.assertAppealsEnabled(false)).toThrow(BusinessRuleError);
  });

  it('TC-10 & TC-20: deduplicates offline operations and logs conflicts on base_version mismatch', async () => {
    const processed = new Set<string>();
    const conflicts: string[] = [];
    const store: OfflineSyncStore = {
      hasProcessedOperation: async (uuid) => processed.has(uuid),
      getCurrentEntityVersion: async () => 3,
      markOperationProcessed: async (uuid) => {
        processed.add(uuid);
      },
      logConflict: async () => {
        const id = `conflict-${conflicts.length + 1}`;
        conflicts.push(id);
        return id;
      },
    };

    const sync = new OfflineSyncService(store);

    // Matching version -> APPLIED
    const res1 = await sync.processFieldOperation({
      clientOperationUuid: 'op-uuid-1',
      entityType: 'WarehouseInspection',
      entityId: 10n,
      baseVersion: 3,
      payload: { notes: 'OK' },
    });
    expect(res1.status).toBe('APPLIED');

    // Retried same UUID -> DUPLICATE_IGNORED
    const resDup = await sync.processFieldOperation({
      clientOperationUuid: 'op-uuid-1',
      entityType: 'WarehouseInspection',
      entityId: 10n,
      baseVersion: 3,
      payload: { notes: 'OK' },
    });
    expect(resDup.status).toBe('DUPLICATE_IGNORED');

    // Stale baseVersion -> CONFLICT_LOGGED
    const resConflict = await sync.processFieldOperation({
      clientOperationUuid: 'op-uuid-2',
      entityType: 'WarehouseInspection',
      entityId: 10n,
      baseVersion: 1,
      payload: { notes: 'Offline stale edit' },
    });
    expect(resConflict.status).toBe('CONFLICT_LOGGED');
    expect(resConflict.conflictId).toBe('conflict-1');
  });

  it('prevents concurrent duplicate job execution and routes exhausted failures to DLQ', async () => {
    let locked = false;
    const dlqPush = vi.fn().mockResolvedValue(undefined);
    const runner = new ReliableJobRunner(
      {
        tryAcquire: async () => {
          if (locked) return false;
          locked = true;
          return true;
        },
        release: async () => {
          locked = false;
        },
      },
      { push: dlqPush },
    );

    const failRes = await runner.runJob(
      'capa-overdue-scan',
      { run: 1 },
      async () => {
        throw new Error('DB timeout');
      },
      2,
    );
    expect(failRes.status).toBe('MOVED_TO_DLQ');
    expect(failRes.attempts).toBe(2);
    expect(dlqPush).toHaveBeenCalledTimes(1);

    // Simulate already locked
    locked = true;
    const skipped = await runner.runJob('capa-overdue-scan', {}, async () => {});
    expect(skipped.status).toBe('SKIPPED_LOCKED');
  });

  it('validates file Magic Bytes and rejects spoofed MIME types', () => {
    const validPdf = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
    const fakePdf = Buffer.from('<html><script>alert(1)</script></html>');

    expect(() => validateFileMagicBytes(validPdf, 'application/pdf')).not.toThrow();
    expect(() => validateFileMagicBytes(fakePdf, 'application/pdf')).toThrow(ValidationError);
  });
});
