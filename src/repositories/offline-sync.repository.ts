import { prisma } from './prisma.client';

export class OfflineSyncRepository {
  async hasProcessedOperation(uuid: string): Promise<boolean> {
    const existing = await prisma.offlineSyncBatch.findUnique({
      where: { clientOperationUuid: uuid },
      select: { id: true },
    });
    return existing !== null;
  }

  async getCurrentEntityVersion(entityType: string, entityId: bigint): Promise<number> {
    if (entityType === 'WarehouseInspection') {
      const row = await prisma.warehouseInspection.findUnique({
        where: { id: entityId },
        select: { version: true },
      });
      return row?.version ?? 1;
    }
    if (entityType === 'ImportShipment') {
      const row = await prisma.importShipment.findUnique({
        where: { id: entityId },
        select: { version: true },
      });
      return row?.version ?? 1;
    }
    return 1;
  }

  async markOperationProcessed(
    uuid: string,
    userId: bigint,
    entityType: string,
    baseVersion: number,
  ): Promise<void> {
    await prisma.offlineSyncBatch.create({
      data: {
        clientOperationUuid: uuid,
        userId,
        entityType,
        baseVersion,
        status: 'PROCESSED',
      },
    });
  }

  async logConflict(params: {
    clientOperationUuid: string;
    entityType: string;
    entityId: bigint;
    clientPayload: Record<string, unknown>;
    serverVersion: number;
  }): Promise<string> {
    const created = await prisma.offlineSyncConflict.create({
      data: {
        clientOperationUuid: params.clientOperationUuid,
        entityType: params.entityType,
        entityId: params.entityId,
        clientPayloadJson: params.clientPayload as object,
        serverPayloadJson: { serverVersion: params.serverVersion },
        resolutionStatus: 'PENDING',
      },
      select: { id: true },
    });
    return created.id.toString();
  }
}
