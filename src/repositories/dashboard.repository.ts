import { prisma } from './prisma.client';
import type { ScopeContext } from '@/core/types/auth.types';

export interface DashboardSummaryDto {
  kpis: {
    totalInspections: number;
    completedInspections: number;
    pendingInspections: number;
    passedInspections: number;
    failedInspections: number;
    totalShipments: number;
    activeQuarantine: number;
    activeTransitPermits: number;
    openViolations: number;
    passRatePct: number;
  };
  recentInspections: Array<{
    id: string;
    warehouseId: string;
    inspectorId: string;
    status: string;
    totalScore: number | null;
    hasCritical: boolean;
    inspectedAt: string;
  }>;
  recentActivity: Array<{
    id: string;
    action: string;
    entityType: string;
    entityId: string;
    createdAt: string;
  }>;
}

export class DashboardRepository {
  async getSummary(scope: ScopeContext): Promise<DashboardSummaryDto> {
    const shipmentWhere: Record<string, unknown> = {};
    if (scope.companyId !== null) shipmentWhere.companyId = scope.companyId;
    if (scope.portId !== null) shipmentWhere.portId = scope.portId;

    const violationWhere: Record<string, unknown> = { status: 'OPEN' };
    if (scope.companyId !== null) violationWhere.companyId = scope.companyId;

    const [
      totalInspections,
      completedInspections,
      pendingInspections,
      failedInspections,
      totalShipments,
      activeQuarantine,
      activeTransitPermits,
      openViolations,
      recentInspections,
      recentAudit,
    ] = await Promise.all([
      prisma.warehouseInspection.count(),
      prisma.warehouseInspection.count({ where: { status: 'COMPLETED' } }),
      prisma.warehouseInspection.count({ where: { status: { in: ['SCHEDULED', 'IN_PROGRESS'] } } }),
      prisma.warehouseInspection.count({ where: { hasCritical: true } }),
      prisma.importShipment.count({ where: shipmentWhere }),
      prisma.quarantineRecord.count({ where: { status: 'ACTIVE' } }),
      prisma.transitPermit.count({ where: { status: { in: ['ISSUED', 'DEPARTED', 'IN_TRANSIT'] } } }),
      prisma.violation.count({ where: violationWhere }),
      prisma.warehouseInspection.findMany({
        orderBy: { inspectedAt: 'desc' },
        take: 10,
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
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 8,
        select: { id: true, action: true, entityType: true, entityId: true, createdAt: true },
      }),
    ]);

    const passedInspections = Math.max(0, completedInspections - failedInspections);
    const passRatePct =
      completedInspections > 0
        ? Math.round((passedInspections / completedInspections) * 100)
        : 0;

    return {
      kpis: {
        totalInspections,
        completedInspections,
        pendingInspections,
        passedInspections,
        failedInspections,
        totalShipments,
        activeQuarantine,
        activeTransitPermits,
        openViolations,
        passRatePct,
      },
      recentInspections: recentInspections.map((r) => ({
        id: r.id.toString(),
        warehouseId: r.warehouseId.toString(),
        inspectorId: r.inspectorId.toString(),
        status: r.status,
        totalScore: r.totalScore !== null ? Number(r.totalScore) : null,
        hasCritical: r.hasCritical,
        inspectedAt: r.inspectedAt.toISOString(),
      })),
      recentActivity: recentAudit.map((a) => ({
        id: a.id.toString(),
        action: a.action,
        entityType: a.entityType,
        entityId: a.entityId,
        createdAt: a.createdAt.toISOString(),
      })),
    };
  }
}
