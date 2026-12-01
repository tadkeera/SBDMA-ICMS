import crypto from 'crypto';
import { sha256Hex } from '@/helpers/crypto';
import type { AuditEntryRecord, AuditRepository } from '@/repositories/audit.repository';

export const GENESIS_HASH = '0'.repeat(64);

export interface AuditVerificationResult {
  valid: boolean;
  checkedCount: number;
  brokenAtId?: string;
  reason?: string;
}

export function computeAuditRowHash(params: {
  prevHash: string;
  correlationId: string;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  afterJson: unknown;
}): string {
  const canonical = JSON.stringify({
    prevHash: params.prevHash,
    correlationId: params.correlationId,
    actorUserId: params.actorUserId,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    afterJson: params.afterJson ?? null,
  });
  return sha256Hex(canonical);
}

export class AuditService {
  constructor(private readonly repo: AuditRepository) {}

  async log(params: {
    correlationId: string;
    actorUserId: bigint | null;
    action: string;
    entityType: string;
    entityId: string;
    beforeJson?: unknown;
    afterJson?: unknown;
  }): Promise<AuditEntryRecord> {
    const last = await this.repo.getLastEntry();
    const prevHash = last?.rowHash ?? GENESIS_HASH;
    const rowHash = computeAuditRowHash({
      prevHash,
      correlationId: params.correlationId,
      actorUserId: params.actorUserId ? params.actorUserId.toString() : null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      afterJson: params.afterJson ?? null,
    });

    return this.repo.appendEntry({
      ...params,
      prevHash,
      rowHash,
    });
  }

  /**
   * TC-17: Tamper-Evident Hash Chain Verification.
   * Detects any unauthorized modification, deletion, or reordering of audit_logs.
   */
  verifyChain(entries: AuditEntryRecord[]): AuditVerificationResult {
    let expectedPrevHash = GENESIS_HASH;

    for (const entry of entries) {
      if (entry.prevHash !== expectedPrevHash) {
        return {
          valid: false,
          checkedCount: entries.length,
          brokenAtId: entry.id.toString(),
          reason: 'PREV_HASH_MISMATCH',
        };
      }

      const recomputed = computeAuditRowHash({
        prevHash: entry.prevHash,
        correlationId: entry.correlationId,
        actorUserId: entry.actorUserId ? entry.actorUserId.toString() : null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        afterJson: entry.afterJson ?? null,
      });

      if (recomputed !== entry.rowHash) {
        return {
          valid: false,
          checkedCount: entries.length,
          brokenAtId: entry.id.toString(),
          reason: 'ROW_HASH_TAMPERED',
        };
      }

      expectedPrevHash = entry.rowHash;
    }

    return { valid: true, checkedCount: entries.length };
  }

  async verifyDatabaseChain(): Promise<AuditVerificationResult> {
    const entries = await this.repo.listAllOrdered();
    return this.verifyChain(entries);
  }

  computeCheckpointHmac(lastAuditLogId: bigint, lastRowHash: string, secret: string): string {
    return crypto
      .createHmac('sha256', secret)
      .update(`${lastAuditLogId.toString()}:${lastRowHash}`)
      .digest('hex');
  }
}
