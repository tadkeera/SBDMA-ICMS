import { prisma } from './prisma.client';

export interface InspectionSummaryDto {
  id: string;
  warehouseId: string;
  inspectorId: string;
  status: string;
  totalScore: number | null;
  hasCritical: boolean;
  inspectedAt: string;
}

export class InspectionRepository {
  async listInspections(params: {
    page: number;
    pageSize: number;
  }): Promise<{ items: InspectionSummaryDto[]; total: number }> {
    const [rows, total] = await Promise.all([
      prisma.warehouseInspection.findMany({
        orderBy: { inspectedAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        select: {
          id: true,
          warehouseId: true,
          inspectorId: true,
          status: true,
          totalScore: true,
          hasCritical: true,
          inspectedAt: true,
        },
      }),
      prisma.warehouseInspection.count(),
    ]);

    return {
      total,
      items: rows.map((r) => ({
        id: r.id.toString(),
        warehouseId: r.warehouseId.toString(),
        inspectorId: r.inspectorId.toString(),
        status: r.status,
        totalScore: r.totalScore !== null ? Number(r.totalScore) : null,
        hasCritical: r.hasCritical,
        inspectedAt: r.inspectedAt.toISOString(),
      })),
    };
  }
}
