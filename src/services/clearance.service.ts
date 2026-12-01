import { BusinessRuleError } from '@/core/errors/AppError';
import { assertValidBatchTransition, type BatchStatus } from '@/core/state-machines/batch.state-machine';
import type { ActorContext } from '@/core/types/auth.types';
import {
  assertMakerChecker,
  assertNotTechnicalAdminForRegulatoryAction,
} from '@/policies/regulatory.policy';

export class ClearanceService {
  /**
   * REQ-002: Computes remaining shelf-life percentage between manufactureDate and expiryDate.
   */
  computeRemainingShelfLifePct(
    manufactureDate: Date,
    expiryDate: Date,
    arrivalDate: Date = new Date(),
  ): number {
    const totalMs = expiryDate.getTime() - manufactureDate.getTime();
    if (totalMs <= 0) {
      throw new BusinessRuleError(
        'INVALID_EXPIRY_DATE',
        'تاريخ الانتهاء يجب أن يكون بعد تاريخ الإنتاج',
        'Expiry date must be after manufacture date',
      );
    }
    const remainingMs = Math.max(0, expiryDate.getTime() - arrivalDate.getTime());
    return Number(((remainingMs / totalMs) * 100).toFixed(2));
  }

  validateReleaseDecision(
    actor: ActorContext,
    params: {
      currentStatus: BatchStatus;
      decisionType: 'CONDITIONAL_QUARANTINE' | 'FINAL_RELEASE' | 'REJECTED';
      createdById: bigint;
      remainingShelfLifePct: number;
      minShelfLifePct: number;
    },
  ): BatchStatus {
    assertNotTechnicalAdminForRegulatoryAction(actor, 'RELEASE_DECISION');
    assertMakerChecker(params.createdById, actor.userId);

    if (
      params.decisionType === 'FINAL_RELEASE' &&
      params.remainingShelfLifePct < params.minShelfLifePct
    ) {
      throw new BusinessRuleError(
        'SHELF_LIFE_BELOW_MINIMUM',
        `نسبة الصلاحية المتبقية (${params.remainingShelfLifePct}%) أقل من الحد الأدنى المعتمد (${params.minShelfLifePct}%)`,
        `Remaining shelf life (${params.remainingShelfLifePct}%) is below minimum (${params.minShelfLifePct}%)`,
      );
    }

    const nextStatus: BatchStatus =
      params.decisionType === 'CONDITIONAL_QUARANTINE'
        ? 'UNDER_QUARANTINE'
        : params.decisionType === 'FINAL_RELEASE'
          ? 'FINAL_RELEASED'
          : 'REJECTED';

    assertValidBatchTransition(params.currentStatus, nextStatus);
    return nextStatus;
  }
}
