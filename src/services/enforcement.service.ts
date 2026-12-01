import { BusinessRuleError } from '@/core/errors/AppError';
import type { ActorContext } from '@/core/types/auth.types';
import {
  assertMakerChecker,
  assertNotTechnicalAdminForRegulatoryAction,
} from '@/policies/regulatory.policy';

export type HoldScopeType = 'COMPANY' | 'WAREHOUSE' | 'BATCH' | 'PORT';
export type HoldType = 'TEMPORARY' | 'PERMANENT';

export interface ActiveHoldRecord {
  scopeType: HoldScopeType;
  scopeId: bigint;
  holdType: HoldType;
  isActive: boolean;
}

export class EnforcementService {
  /**
   * Checks whether a specific entity is blocked by an active administrative hold.
   */
  isEntityUnderHold(
    holds: ActiveHoldRecord[],
    target: { companyId?: bigint; warehouseId?: bigint; batchId?: bigint; portId?: bigint },
  ): boolean {
    return holds.some((h) => {
      if (!h.isActive) return false;
      if (h.scopeType === 'COMPANY' && target.companyId === h.scopeId) return true;
      if (h.scopeType === 'WAREHOUSE' && target.warehouseId === h.scopeId) return true;
      if (h.scopeType === 'BATCH' && target.batchId === h.scopeId) return true;
      if (h.scopeType === 'PORT' && target.portId === h.scopeId) return true;
      return false;
    });
  }

  /**
   * TC-15 & TC-16: Lifting an administrative hold requires non-technical role + Maker-Checker.
   */
  validateLiftHold(actor: ActorContext, createdById: bigint): void {
    assertNotTechnicalAdminForRegulatoryAction(actor, 'ADMIN_HOLD_LIFT');
    assertMakerChecker(createdById, actor.userId);
  }

  /**
   * Proposed PR-02: Appeals path guarded behind feature flag.
   */
  assertAppealsEnabled(featureEnabled: boolean): void {
    if (!featureEnabled) {
      throw new BusinessRuleError(
        'FEATURE_APPEALS_DISABLED',
        'مسار الاعتراضات الإلكتروني غير مفعل حالياً لحين اعتماد اللائحة',
        'Violation appeals workflow is currently disabled by policy flag',
      );
    }
  }
}
