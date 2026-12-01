import { prisma } from './prisma.client';

export interface AuditEntryRecord {
  id: bigint;
  correlationId: string;
  actorUserId: bigint | null;
  action: string;
  entityType: string;
  entityId: string;
  beforeJson: unknown;
  afterJson: unknown;
  prevHash: string;
  rowHash: string;
  createdAt: Date;
}

export class AuditRepository {
  async getLastEntry(): Promise<{ id: bigint; rowHash: string } | null> {
    return prisma.auditLog.findFirst({
      orderBy: { id: 'desc' },
      select: { id: true, rowHash: true },
    });
  }

  async appendEntry(params: {
    correlationId: string;
    actorUserId: bigint | null;
    action: string;
    entityType: string;
    entityId: string;
    beforeJson?: unknown;
    afterJson?: unknown;
    prevHash: string;
    rowHash: string;
  }): Promise<AuditEntryRecord> {
    return prisma.auditLog.create({
      data: {
        correlationId: params.correlationId,
        actorUserId: params.actorUserId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        beforeJson: params.beforeJson ? (params.beforeJson as object) : undefined,
        afterJson: params.afterJson ? (params.afterJson as object) : undefined,
        prevHash: params.prevHash,
        rowHash: params.rowHash,
      },
    });
  }

  async listAllOrdered(): Promise<AuditEntryRecord[]> {
    return prisma.auditLog.findMany({
      orderBy: { id: 'asc' },
    });
  }

  async saveCheckpoint(params: {
    lastAuditLogId: bigint;
    lastRowHash: string;
    checkpointHmac: string;
    exportedToWorm: boolean;
  }): Promise<void> {
    await prisma.hashCheckpoint.create({ data: params });
  }
}
