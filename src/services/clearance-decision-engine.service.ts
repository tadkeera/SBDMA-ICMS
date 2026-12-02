import { BusinessRuleError } from '@/core/errors/AppError';

export type BatchClearanceStatus =
  | 'PENDING_INSPECTION'
  | 'UNDER_INSPECTION'
  | 'TEMPORARY_RELEASE'
  | 'FINAL_RELEASE'
  | 'REJECTED';

export type BatchDecisionType = 'TEMPORARY_RELEASE' | 'FINAL_RELEASE' | 'REJECTED';

export type ShipmentAggregateStatus =
  | 'UNDER_REVIEW'
  | 'PARTIALLY_RELEASED'
  | 'FULLY_RELEASED'
  | 'FULLY_REJECTED';

export interface BatchDecisionInput {
  batchId: string;
  currentStatus: BatchClearanceStatus;
  decision: BatchDecisionType;
  decidedById: bigint;
  reasonAr: string;
  coaVerified: boolean;
  coldChainCompliant: boolean;
  shelfLifeCompliant: boolean;
  labPassedOrExempt: boolean;
}

export interface ImmutableDecisionRecord {
  batchId: string;
  previousStatus: BatchClearanceStatus;
  newStatus: BatchClearanceStatus;
  decision: BatchDecisionType;
  decidedById: string;
  reasonAr: string;
  decidedAt: string;
}

const ALLOWED_TRANSITIONS: Record<BatchClearanceStatus, BatchClearanceStatus[]> = {
  PENDING_INSPECTION: ['UNDER_INSPECTION'],
  UNDER_INSPECTION: ['TEMPORARY_RELEASE', 'FINAL_RELEASE', 'REJECTED'],
  TEMPORARY_RELEASE: ['FINAL_RELEASE', 'REJECTED'],
  FINAL_RELEASE: [],
  REJECTED: [],
};

export class ClearanceDecisionEngineService {
  /**
   * Sections 13, 14, 15, 16:
   * Enforces state transitions, technical prerequisites (CoA, Cold Chain, Shelf-Life, Lab),
   * and returns an immutable decision history record.
   */
  evaluateBatchDecision(input: BatchDecisionInput): ImmutableDecisionRecord {
    const allowed = ALLOWED_TRANSITIONS[input.currentStatus] ?? [];
    if (!allowed.includes(input.decision)) {
      throw new BusinessRuleError(
        'INVALID_BATCH_STATE_TRANSITION',
        `انتقال حالة غير مسموح به للتشغيلة من (${input.currentStatus}) إلى (${input.decision})`,
        `Invalid batch state transition from ${input.currentStatus} to ${input.decision}`,
      );
    }

    if (input.decision === 'FINAL_RELEASE') {
      if (!input.coaVerified || !input.coldChainCompliant || !input.shelfLifeCompliant || !input.labPassedOrExempt) {
        throw new BusinessRuleError(
          'FINAL_RELEASE_PREREQUISITES_MISSING',
          'لا يمكن منح الإفراج النهائي قبل استيفاء شهادة التحليل (CoA) وسلسلة التبريد والصلاحية المتبقية ونتيجة المختبر',
          'Final release requires verified CoA, compliant cold chain, valid shelf-life, and passed/exempt lab result',
        );
      }
    }

    if (input.decision === 'REJECTED' && input.reasonAr.trim().length < 5) {
      throw new BusinessRuleError(
        'REJECTION_REASON_REQUIRED',
        'يجب توضيح سبب الرفض الرقابي بشكل مفصل',
        'A detailed regulatory rejection reason is mandatory',
      );
    }

    return Object.freeze({
      batchId: input.batchId,
      previousStatus: input.currentStatus,
      newStatus: input.decision,
      decision: input.decision,
      decidedById: input.decidedById.toString(),
      reasonAr: input.reasonAr.trim(),
      decidedAt: new Date().toISOString(),
    });
  }

  /**
   * Section 14: Mixed Decisions within One Shipment.
   * Computes accurate Shipment-level status from its batch statuses.
   */
  aggregateShipmentStatus(batchStatuses: BatchClearanceStatus[]): ShipmentAggregateStatus {
    if (batchStatuses.length === 0) return 'UNDER_REVIEW';
    if (batchStatuses.every((s) => s === 'FINAL_RELEASE')) return 'FULLY_RELEASED';
    if (batchStatuses.every((s) => s === 'REJECTED')) return 'FULLY_REJECTED';
    if (batchStatuses.some((s) => s === 'FINAL_RELEASE' || s === 'TEMPORARY_RELEASE')) {
      return 'PARTIALLY_RELEASED';
    }
    return 'UNDER_REVIEW';
  }
}
