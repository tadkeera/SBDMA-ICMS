import { prisma } from './prisma.client';
import type { ScopeContext } from '@/core/types/auth.types';

export interface ViolationSummaryDto {
  id: string;
  recordNumber: string;
  companyId: string;
  violationType: string;
  status: string;
  createdAt: string;
}

export class EnforcementRepository {
  async listScopedViolations(
    scope: ScopeContext,
    params: { page: number; pageSize: number },
  ): Promise<{ items: ViolationSummaryDto[]; total: number }> {
    const where: Record<string, unknown> = {};
    if (scope.companyId !== null) where.companyId = scope.companyId;

    const [rows, total] = await Promise.all([
      prisma.violation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        select: {
          id: true,
          recordNumber: true,
          companyId: true,
          violationType: true,
          status: true,
          createdAt: true,
        },
      }),
      prisma.violation.count({ where }),
    ]);

    return {
      total,
      items: rows.map((r) => ({
        id: r.id.toString(),
        recordNumber: r.recordNumber,
        companyId: r.companyId.toString(),
        violationType: r.violationType,
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }
}
