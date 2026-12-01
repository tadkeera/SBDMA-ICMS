import { BusinessRuleError } from '@/core/errors/AppError';
import { assertValidBatchTransition, type BatchStatus } from '@/core/state-machines/batch.state-machine';
import type { ActorContext } from '@/core/types/auth.types';
import {
  assertMakerChecker,
  assertNotTechnicalAdminForRegulatoryAction,
} from '@/policies/regulatory.policy';

export interface QuarantineReleaseApprovalInput {
  batchId: bigint;
  currentBatchStatus: BatchStatus;
  requestedQuantity: number;
  quarantinedQuantity: number;
  requestedById: bigint;
  labResult: {
    id: bigint;
    outcome: 'PASS' | 'FAIL' | 'INCONCLUSIVE';
    approvedById: bigint | null;
  } | null;
}

export interface QuarantineReleaseValidationResult {
  approved: true;
  nextBatchStatus: BatchStatus;
  releasedQuantity: number;
  remainingQuarantined: number;
}

export class QuarantineLabService {
  /**
   * TC-04, TC-05, TC-15, TC-16:
   * Enforces Hard-Lock rules before any quarantine release is approved:
   * 1. Actor cannot be sys_admin.
   * 2. Maker-Checker: approver !== requester.
   * 3. Lab result MUST exist (TC-04).
   * 4. Lab result MUST be PASS and approved by Lab Supervisor (TC-05).
   * 5. Requested quantity cannot exceed quarantined quantity.
   */
  validateQuarantineReleaseApproval(
    actor: ActorContext,
    input: QuarantineReleaseApprovalInput,
  ): QuarantineReleaseValidationResult {
    assertNotTechnicalAdminForRegulatoryAction(actor, 'QUARANTINE_RELEASE');
    assertMakerChecker(input.requestedById, actor.userId);

    if (!input.labResult) {
      throw new BusinessRuleError(
        'LAB_RESULT_REQUIRED',
        'لا يمكن فك التحريز قبل ورود نتيجة فحص المختبر',
        'Cannot release quarantine without a laboratory test result',
      );
    }

    if (input.labResult.outcome !== 'PASS' || input.labResult.approvedById === null) {
      throw new BusinessRuleError(
        'LAB_RESULT_NOT_PASSED',
        'نتيجة المختبر غير مطابقة أو غير معتمدة — يُمنع الإفراج عن التشغيلة',
        'Laboratory result is not PASS or not approved — release is strictly blocked',
      );
    }

    if (input.requestedQuantity <= 0 || input.requestedQuantity > input.quarantinedQuantity) {
      throw new BusinessRuleError(
        'INVALID_RELEASE_QUANTITY',
        'كمية فك التحريز المطلوبة غير صالحة أو تتجاوز الكمية المحرزة',
        'Requested release quantity is invalid or exceeds quarantined quantity',
      );
    }

    assertValidBatchTransition(input.currentBatchStatus, 'FINAL_RELEASED');

    const remainingQuarantined = Number((input.quarantinedQuantity - input.requestedQuantity).toFixed(3));
    return {
      approved: true,
      nextBatchStatus: remainingQuarantined === 0 ? 'FINAL_RELEASED' : 'UNDER_QUARANTINE',
      releasedQuantity: input.requestedQuantity,
      remainingQuarantined,
    };
  }
}
