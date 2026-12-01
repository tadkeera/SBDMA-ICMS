import { NotFoundError } from '@/core/errors/AppError';
import type { ActorContext } from '@/core/types/auth.types';
import { assertCompanyScope, assertPortScope } from '@/policies/regulatory.policy';
import type { ShipmentRepository, ShipmentSummaryDto } from '@/repositories/shipment.repository';
import type { TransitRepository } from '@/repositories/transit.repository';
import type { AuditService } from './audit.service';
import type { ClearanceService } from './clearance.service';
import type { QrVerificationResponse, TransitService } from './transit.service';
import type { CreateShipmentInput, VerifyQrInput } from '@/validators/regulatory.validator';

export class RegulatoryWorkflowService {
  constructor(
    private readonly shipmentRepo: ShipmentRepository,
    private readonly transitRepo: TransitRepository,
    private readonly clearanceService: ClearanceService,
    private readonly transitService: TransitService,
    private readonly auditService: AuditService,
  ) {}

  async listShipments(
    actor: ActorContext,
    params: { page: number; pageSize: number; status?: string },
  ): Promise<{ items: ShipmentSummaryDto[]; total: number }> {
    return this.shipmentRepo.listScoped(actor.scope, params);
  }

  async registerShipment(
    actor: ActorContext,
    input: CreateShipmentInput,
    correlationId: string,
  ): Promise<ShipmentSummaryDto> {
    assertCompanyScope(actor, input.companyId);
    assertPortScope(actor, input.portId);

    const enrichedItems = input.items.map((item) => ({
      drugCatalogId: item.drugCatalogId,
      totalQuantity: item.totalQuantity,
      unit: item.unit,
      batches: item.batches.map((b) => ({
        batchNumber: b.batchNumber,
        manufactureDate: b.manufactureDate,
        expiryDate: b.expiryDate,
        importedQuantity: b.importedQuantity,
        remainingShelfLifePct: this.clearanceService.computeRemainingShelfLifePct(
          b.manufactureDate,
          b.expiryDate,
          input.arrivalDate,
        ),
      })),
    }));

    const created = await this.shipmentRepo.createShipment({
      shipmentNumber: input.shipmentNumber,
      importPermitNumber: input.importPermitNumber,
      companyId: input.companyId,
      portId: input.portId,
      arrivalDate: input.arrivalDate,
      coldChainCompliant: input.coldChainCompliant,
      createdById: actor.userId,
      snapshotJson: {
        shipmentNumber: input.shipmentNumber,
        importPermitNumber: input.importPermitNumber,
        registeredBy: actor.username,
      },
      items: enrichedItems,
    });

    await this.auditService.log({
      correlationId,
      actorUserId: actor.userId,
      action: 'SHIPMENT_REGISTERED',
      entityType: 'ImportShipment',
      entityId: created.id,
      afterJson: created,
    });

    return created;
  }

  async verifyTransitQrAtCheckpoint(
    actor: ActorContext,
    input: VerifyQrInput,
    correlationId: string,
  ): Promise<QrVerificationResponse> {
    const permit = await this.transitRepo.findByPermitNumber(input.permitNumber);
    if (!permit || !permit.qrKeyVersion || !permit.qrSignature || !permit.expiresAt) {
      throw new NotFoundError(
        'تصريح النقل غير موجود أو غير مصدر برمز QR',
        'Transit permit not found or QR not issued',
      );
    }

    const verification = this.transitService.verifyPermitQr(
      {
        permitNumber: permit.permitNumber,
        status: permit.status,
        qrKeyVersion: permit.qrKeyVersion,
        qrSignature: permit.qrSignature,
        expiresAt: permit.expiresAt,
        destGovernorateId: permit.destGovernorateId,
      },
      input.signature,
      input.keyVersion,
    );

    await this.transitRepo.logCheckpointVerification({
      transitPermitId: permit.id,
      checkpointId: input.checkpointId,
      officerId: actor.userId,
      verificationRes: verification.status,
      notes: input.notes,
    });

    await this.auditService.log({
      correlationId,
      actorUserId: actor.userId,
      action: 'TRANSIT_QR_VERIFIED',
      entityType: 'TransitPermit',
      entityId: permit.id.toString(),
      afterJson: { status: verification.status, checkpointId: input.checkpointId.toString() },
    });

    return verification;
  }
}
