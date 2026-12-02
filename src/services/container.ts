import { AuditRepository } from '@/repositories/audit.repository';
import { AuthRepository } from '@/repositories/auth.repository';
import { BatchLedgerRepository } from '@/repositories/batch-ledger.repository';
import { DashboardRepository } from '@/repositories/dashboard.repository';
import { EnforcementRepository } from '@/repositories/enforcement.repository';
import { InspectionRepository } from '@/repositories/inspection.repository';
import { OfflineSyncRepository } from '@/repositories/offline-sync.repository';
import { PortsClearanceRepository } from '@/repositories/ports-clearance.repository';
import { SettingsRepository } from '@/repositories/settings.repository';
import { ShipmentRepository } from '@/repositories/shipment.repository';
import { TransitRepository } from '@/repositories/transit.repository';
import { AuditService } from './audit.service';
import { AuthService } from './auth.service';
import { BatchLedgerService } from './batch-ledger.service';
import { cacheService } from './cache.service';
import { ClearanceService } from './clearance.service';
import { QuarantineLabService } from './quarantine-lab.service';
import { RegulatoryWorkflowService } from './regulatory-workflow.service';
import { SettingsService } from './settings.service';
import { TransitService } from './transit.service';

const authRepository = new AuthRepository();
const settingsRepository = new SettingsRepository();
const auditRepository = new AuditRepository();
const batchLedgerRepository = new BatchLedgerRepository();
const shipmentRepository = new ShipmentRepository();
const transitRepository = new TransitRepository();
const inspectionRepository = new InspectionRepository();
const enforcementRepository = new EnforcementRepository();
const offlineSyncRepository = new OfflineSyncRepository();
const dashboardRepository = new DashboardRepository();
const portsClearanceRepository = new PortsClearanceRepository();

export const authService = new AuthService(authRepository);
export const settingsService = new SettingsService(settingsRepository, cacheService);
export const auditService = new AuditService(auditRepository);
export const batchLedgerService = new BatchLedgerService(batchLedgerRepository);
export const clearanceService = new ClearanceService();
export const quarantineLabService = new QuarantineLabService();
export const transitService = new TransitService();
export const regulatoryWorkflowService = new RegulatoryWorkflowService(
  shipmentRepository,
  transitRepository,
  clearanceService,
  transitService,
  auditService,
);

export const inspectionQueryService = {
  list: (params: { page: number; pageSize: number }) => inspectionRepository.listInspections(params),
};

export const enforcementQueryService = {
  listViolations: (
    scope: { companyId: bigint | null; portId: bigint | null; branchId: bigint | null },
    params: { page: number; pageSize: number },
  ) => enforcementRepository.listScopedViolations(scope, params),
};

export const offlineSyncGateway = {
  async process(params: {
    userId: bigint;
    clientOperationUuid: string;
    entityType: string;
    entityId: bigint;
    baseVersion: number;
    payload: Record<string, unknown>;
  }): Promise<{ status: 'APPLIED' | 'DUPLICATE_IGNORED' | 'CONFLICT_LOGGED'; serverVersion: number; conflictId?: string }> {
    const already = await offlineSyncRepository.hasProcessedOperation(params.clientOperationUuid);
    const serverVersion = await offlineSyncRepository.getCurrentEntityVersion(params.entityType, params.entityId);
    if (already) {
      return { status: 'DUPLICATE_IGNORED', serverVersion };
    }
    if (params.baseVersion !== serverVersion) {
      const conflictId = await offlineSyncRepository.logConflict({
        clientOperationUuid: params.clientOperationUuid,
        entityType: params.entityType,
        entityId: params.entityId,
        clientPayload: params.payload,
        serverVersion,
      });
      return { status: 'CONFLICT_LOGGED', serverVersion, conflictId };
    }
    const applied = await offlineSyncRepository.applyOperationAtomically({
      clientOperationUuid: params.clientOperationUuid,
      userId: params.userId,
      entityType: params.entityType,
      entityId: params.entityId,
      baseVersion: params.baseVersion,
      payload: params.payload,
    });
    return { status: 'APPLIED', serverVersion: applied.newVersion };
  },
};

export const dashboardQueryService = {
  getSummary: (scope: { companyId: bigint | null; portId: bigint | null; branchId: bigint | null }) =>
    dashboardRepository.getSummary(scope),
};

export const portsClearanceGateway = {
  listReceipts: (params: { page: number; pageSize: number }) =>
    portsClearanceRepository.listReceipts(params),
  createReceipt: (
    input: Parameters<PortsClearanceRepository['createReceipt']>[0],
    officerId: bigint,
  ) => portsClearanceRepository.createReceipt(input, officerId),
};
