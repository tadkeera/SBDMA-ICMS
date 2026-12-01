import { BusinessRuleError } from '@/core/errors/AppError';

export type BatchStatus =
  | 'PENDING_INSPECTION'
  | 'UNDER_QUARANTINE'
  | 'LAB_TESTING'
  | 'FINAL_RELEASED'
  | 'REJECTED'
  | 'DISPOSED'
  | 'RE_EXPORTED';

export type TransitStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'ISSUED'
  | 'DEPARTED'
  | 'IN_TRANSIT'
  | 'ARRIVED'
  | 'CLOSED'
  | 'CANCELLED';

const BATCH_TRANSITIONS: Record<BatchStatus, BatchStatus[]> = {
  PENDING_INSPECTION: ['UNDER_QUARANTINE', 'FINAL_RELEASED', 'REJECTED'],
  UNDER_QUARANTINE: ['LAB_TESTING', 'FINAL_RELEASED', 'REJECTED'],
  LAB_TESTING: ['UNDER_QUARANTINE', 'FINAL_RELEASED', 'REJECTED'],
  FINAL_RELEASED: ['DISPOSED', 'RE_EXPORTED'],
  REJECTED: ['DISPOSED', 'RE_EXPORTED'],
  DISPOSED: [],
  RE_EXPORTED: [],
};

const TRANSIT_TRANSITIONS: Record<TransitStatus, TransitStatus[]> = {
  REQUESTED: ['APPROVED', 'CANCELLED'],
  APPROVED: ['ISSUED', 'CANCELLED'],
  ISSUED: ['DEPARTED', 'CANCELLED'],
  DEPARTED: ['IN_TRANSIT', 'ARRIVED'],
  IN_TRANSIT: ['ARRIVED'],
  ARRIVED: ['CLOSED'],
  CLOSED: [],
  CANCELLED: [],
};

export function assertValidBatchTransition(from: BatchStatus, to: BatchStatus): void {
  const allowed = BATCH_TRANSITIONS[from];
  if (!allowed.includes(to)) {
    throw new BusinessRuleError(
      'INVALID_BATCH_STATE_TRANSITION',
      `انتقال حالة التشغيلة غير مسموح به من ${from} إلى ${to}`,
      `Invalid batch state transition from ${from} to ${to}`,
    );
  }
}

export function assertValidTransitTransition(from: TransitStatus, to: TransitStatus): void {
  const allowed = TRANSIT_TRANSITIONS[from];
  if (!allowed.includes(to)) {
    throw new BusinessRuleError(
      'INVALID_TRANSIT_STATE_TRANSITION',
      `انتقال حالة تصريح النقل غير مسموح به من ${from} إلى ${to}`,
      `Invalid transit permit transition from ${from} to ${to}`,
    );
  }
}
