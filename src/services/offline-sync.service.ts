export interface OfflineOperationInput {
  clientOperationUuid: string;
  entityType: string;
  entityId: bigint;
  baseVersion: number;
  payload: Record<string, unknown>;
}

export interface OfflineSyncResult {
  status: 'APPLIED' | 'DUPLICATE_IGNORED' | 'CONFLICT_LOGGED';
  clientOperationUuid: string;
  serverVersion: number;
  conflictId?: string;
}

export interface OfflineSyncStore {
  hasProcessedOperation(uuid: string): Promise<boolean>;
  getCurrentEntityVersion(entityType: string, entityId: bigint): Promise<number>;
  markOperationProcessed(uuid: string): Promise<void>;
  logConflict(params: {
    clientOperationUuid: string;
    entityType: string;
    entityId: bigint;
    clientPayload: Record<string, unknown>;
    serverVersion: number;
  }): Promise<string>;
}

export class OfflineSyncService {
  constructor(private readonly store: OfflineSyncStore) {}

  /**
   * TC-10 & TC-20:
   * 1. Deduplicates retried offline operations via client_operation_uuid.
   * 2. Detects concurrent edits by comparing baseVersion vs serverVersion and logs conflict
   *    for supervisor resolution instead of silently overwriting.
   */
  async processFieldOperation(input: OfflineOperationInput): Promise<OfflineSyncResult> {
    const alreadyProcessed = await this.store.hasProcessedOperation(input.clientOperationUuid);
    const currentVersion = await this.store.getCurrentEntityVersion(
      input.entityType,
      input.entityId,
    );

    if (alreadyProcessed) {
      return {
        status: 'DUPLICATE_IGNORED',
        clientOperationUuid: input.clientOperationUuid,
        serverVersion: currentVersion,
      };
    }

    if (input.baseVersion !== currentVersion) {
      const conflictId = await this.store.logConflict({
        clientOperationUuid: input.clientOperationUuid,
        entityType: input.entityType,
        entityId: input.entityId,
        clientPayload: input.payload,
        serverVersion: currentVersion,
      });
      return {
        status: 'CONFLICT_LOGGED',
        clientOperationUuid: input.clientOperationUuid,
        serverVersion: currentVersion,
        conflictId,
      };
    }

    await this.store.markOperationProcessed(input.clientOperationUuid);
    return {
      status: 'APPLIED',
      clientOperationUuid: input.clientOperationUuid,
      serverVersion: currentVersion + 1,
    };
  }
}
