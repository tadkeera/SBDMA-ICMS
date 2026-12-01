import { addDecimal, isNegativeDecimal } from '@/helpers/decimal';
import { prisma } from './prisma.client';

export interface LedgerTxRecord {
  id: bigint;
  transactionUuid: string;
  idempotencyKey: string;
  batchId: bigint;
  txType: string;
  quantityDelta: number;
  balanceAfter: number;
  referenceType: string;
  referenceId: bigint;
  reversalOfId: bigint | null;
  createdById: bigint;
  approvedById: bigint | null;
  createdAt: Date;
}

export interface BatchLockState {
  id: bigint;
  availableBalance: number;
  isQuarantined: boolean;
  status: string;
}

export class BatchLedgerRepository {
  async findByIdempotencyKey(idempotencyKey: string): Promise<LedgerTxRecord | null> {
    const tx = await prisma.batchLedgerTransaction.findUnique({
      where: { idempotencyKey },
    });
    if (!tx) return null;
    return {
      ...tx,
      quantityDelta: Number(tx.quantityDelta),
      balanceAfter: Number(tx.balanceAfter),
    };
  }

  /**
   * Executes a balance mutation inside a PostgreSQL transaction with SELECT ... FOR UPDATE
   * row-level locking on regulatory.shipment_batches to guarantee zero negative balances.
   */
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
    return prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        Array<{ id: bigint; available_balance: string; is_quarantined: boolean; status: string }>
      >`SELECT id, available_balance::text, is_quarantined, status FROM regulatory.shipment_batches WHERE id = ${batchId} FOR UPDATE`;

      const row = rows[0];
      if (!row) {
        throw new Error(`Batch ${batchId.toString()} not found`);
      }

      const currentBalance = Number(row.available_balance);
      const spec = mutate({
        id: row.id,
        availableBalance: currentBalance,
        isQuarantined: row.is_quarantined,
        status: row.status,
      });

      const nextBalance = addDecimal(currentBalance, spec.quantityDelta);
      if (isNegativeDecimal(nextBalance)) {
        throw new Error('NEGATIVE_BALANCE_GUARD');
      }

      await tx.shipmentBatch.update({
        where: { id: batchId },
        data: { availableBalance: nextBalance },
      });

      const created = await tx.batchLedgerTransaction.create({
        data: {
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
        },
      });

      return {
        ...created,
        quantityDelta: Number(created.quantityDelta),
        balanceAfter: Number(created.balanceAfter),
      };
    });
  }
}
