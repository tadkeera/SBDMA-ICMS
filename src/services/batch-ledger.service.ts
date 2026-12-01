import { BusinessRuleError } from '@/core/errors/AppError';
import { addDecimal, isNegativeDecimal, isZeroDecimal } from '@/helpers/decimal';
import type { BatchLedgerRepository, LedgerTxRecord } from '@/repositories/batch-ledger.repository';

export type LedgerTxType =
  | 'FINAL_RELEASE_IN'
  | 'LAB_SAMPLE_OUT'
  | 'TRANSIT_RESERVE'
  | 'TRANSIT_DISPATCH'
  | 'DISPOSAL_OUT'
  | 'REEXPORT_OUT'
  | 'REVERSAL';

export interface PostLedgerInput {
  idempotencyKey: string;
  batchId: bigint;
  txType: LedgerTxType;
  quantityDelta: number;
  referenceType: string;
  referenceId: bigint;
  reversalOfId?: bigint;
  createdById: bigint;
  approvedById?: bigint;
  allowWhileQuarantined?: boolean;
}

export class BatchLedgerService {
  constructor(private readonly repo: BatchLedgerRepository) {}

  async postTransaction(input: PostLedgerInput): Promise<LedgerTxRecord> {
    // TC-03: Idempotency guard — return existing transaction if key was already processed
    const existing = await this.repo.findByIdempotencyKey(input.idempotencyKey);
    if (existing) {
      return existing;
    }

    if (isZeroDecimal(input.quantityDelta)) {
      throw new BusinessRuleError(
        'ZERO_QUANTITY_DELTA',
        'لا يمكن تسجيل حركة كمية بقيمة صفر',
        'Ledger quantity delta cannot be zero',
      );
    }

    return this.repo.executeLockedLedgerMutation(input.batchId, (lockedBatch) => {
      // TC-01: Hard-Lock preventing outbound transit on quarantined batches
      if (
        lockedBatch.isQuarantined &&
        !input.allowWhileQuarantined &&
        (input.txType === 'TRANSIT_RESERVE' || input.txType === 'TRANSIT_DISPATCH')
      ) {
        throw new BusinessRuleError(
          'HARD_LOCK_QUARANTINED',
          'التشغيلة تحت التحريز (Hard-Lock) ولا يُسمح بنقلها أو تداولها',
          'Batch is under quarantine (Hard-Lock) and cannot be moved or distributed',
        );
      }

      // TC-02 & TC-13: Strict Non-Negative Balance Guard using exact Decimal arithmetic
      const projected = addDecimal(lockedBatch.availableBalance, input.quantityDelta);
      if (isNegativeDecimal(projected)) {
        throw new BusinessRuleError(
          'INSUFFICIENT_BALANCE',
          `الرصيد المتاح (${lockedBatch.availableBalance}) غير كافٍ لتنفيذ الحركة المطلوبة`,
          `Insufficient available balance (${lockedBatch.availableBalance}) for requested deduction`,
        );
      }

      return {
        idempotencyKey: input.idempotencyKey,
        txType: input.txType,
        quantityDelta: input.quantityDelta,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        reversalOfId: input.reversalOfId,
        createdById: input.createdById,
        approvedById: input.approvedById,
      };
    });
  }
}
