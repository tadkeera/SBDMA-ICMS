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

  /**
   * v1.1.0 Fix: Atomically applies the offline payload to the target entity,
   * increments its version, and records the processed sync batch in ONE transaction.
   */
  async applyOperationAtomically(params: {
    clientOperationUuid: string;
    userId: bigint;
    entityType: string;
    entityId: bigint;
    baseVersion: number;
    payload: Record<string, unknown>;
  }): Promise<{ newVersion: number }> {
    return prisma.$transaction(async (tx) => {
      const nextVersion = params.baseVersion + 1;

      if (params.entityType === 'WarehouseInspection') {
        const status = typeof params.payload.status === 'string' ? params.payload.status : undefined;
        await tx.warehouseInspection.update({
          where: { id: params.entityId },
          data: {
            ...(status ? { status } : {}),
            version: nextVersion,
          },
        });
      } else if (params.entityType === 'ImportShipment') {
        const status = typeof params.payload.status === 'string' ? params.payload.status : undefined;
        await tx.importShipment.update({
          where: { id: params.entityId },
          data: {
            ...(status ? { status } : {}),
            version: nextVersion,
          },
        });
      }

      await tx.offlineSyncBatch.create({
        data: {
          clientOperationUuid: params.clientOperationUuid,
          userId: params.userId,
          entityType: params.entityType,
          baseVersion: params.baseVersion,
          status: 'PROCESSED',
        },
      });

      return { newVersion: nextVersion };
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
