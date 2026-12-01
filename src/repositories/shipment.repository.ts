import { prisma } from './prisma.client';
import type { ScopeContext } from '@/core/types/auth.types';

export interface ShipmentSummaryDto {
  id: string;
  shipmentNumber: string;
  importPermitNumber: string;
  companyId: string;
  portId: string;
  status: string;
  arrivalDate: string;
  createdAt: string;
}

export class ShipmentRepository {
  async listScoped(
    scope: ScopeContext,
    params: { page: number; pageSize: number; status?: string },
  ): Promise<{ items: ShipmentSummaryDto[]; total: number }> {
    const where: Record<string, unknown> = {};
    if (scope.companyId !== null) where.companyId = scope.companyId;
    if (scope.portId !== null) where.portId = scope.portId;
    if (params.status) where.status = params.status;

    const [rows, total] = await Promise.all([
      prisma.importShipment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        select: {
          id: true,
          shipmentNumber: true,
          importPermitNumber: true,
          companyId: true,
          portId: true,
          status: true,
          arrivalDate: true,
          createdAt: true,
        },
      }),
      prisma.importShipment.count({ where }),
    ]);

    return {
      total,
      items: rows.map((r) => ({
        id: r.id.toString(),
        shipmentNumber: r.shipmentNumber,
        importPermitNumber: r.importPermitNumber,
        companyId: r.companyId.toString(),
        portId: r.portId.toString(),
        status: r.status,
        arrivalDate: r.arrivalDate.toISOString(),
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }

  async createShipment(params: {
    shipmentNumber: string;
    importPermitNumber: string;
    companyId: bigint;
    portId: bigint;
    arrivalDate: Date;
    coldChainCompliant?: boolean;
    createdById: bigint;
    snapshotJson: Record<string, unknown>;
    items: Array<{
      drugCatalogId: bigint;
      totalQuantity: number;
      unit: string;
      batches: Array<{
        batchNumber: string;
        manufactureDate: Date;
        expiryDate: Date;
        remainingShelfLifePct: number;
        importedQuantity: number;
      }>;
    }>;
  }): Promise<ShipmentSummaryDto> {
    const created = await prisma.importShipment.create({
      data: {
        shipmentNumber: params.shipmentNumber,
        importPermitNumber: params.importPermitNumber,
        companyId: params.companyId,
        portId: params.portId,
        arrivalDate: params.arrivalDate,
        coldChainCompliant: params.coldChainCompliant,
        createdById: params.createdById,
        snapshotJson: params.snapshotJson as object,
        items: {
          create: params.items.map((item) => ({
            drugCatalogId: item.drugCatalogId,
            totalQuantity: item.totalQuantity,
            unit: item.unit,
            batches: {
              create: item.batches.map((b) => ({
                batchNumber: b.batchNumber,
                manufactureDate: b.manufactureDate,
                expiryDate: b.expiryDate,
                remainingShelfLifePct: b.remainingShelfLifePct,
                importedQuantity: b.importedQuantity,
              })),
            },
          })),
        },
      },
      select: {
        id: true,
        shipmentNumber: true,
        importPermitNumber: true,
        companyId: true,
        portId: true,
        status: true,
        arrivalDate: true,
        createdAt: true,
      },
    });

    return {
      id: created.id.toString(),
      shipmentNumber: created.shipmentNumber,
      importPermitNumber: created.importPermitNumber,
      companyId: created.companyId.toString(),
      portId: created.portId.toString(),
      status: created.status,
      arrivalDate: created.arrivalDate.toISOString(),
      createdAt: created.createdAt.toISOString(),
    };
  }
}
