import { prisma } from './prisma.client';
import type { TransitStatus } from '@/core/state-machines/batch.state-machine';
import type { ScopeContext } from '@/core/types/auth.types';

export interface TransitPermitRecord {
  id: bigint;
  permitNumber: string;
  companyId: bigint;
  destGovernorateId: bigint;
  status: TransitStatus;
  qrKeyVersion: string | null;
  qrSignature: string | null;
  expiresAt: Date | null;
}

export class TransitRepository {
  async listScoped(
    scope: ScopeContext,
    params: { page: number; pageSize: number },
  ): Promise<{ items: Array<{ id: string; permitNumber: string; status: string; expiresAt: string | null }>; total: number }> {
    const where: Record<string, unknown> = {};
    if (scope.companyId !== null) where.companyId = scope.companyId;

    const [rows, total] = await Promise.all([
      prisma.transitPermit.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (params.page - 1) * params.pageSize,
        take: params.pageSize,
        select: { id: true, permitNumber: true, status: true, expiresAt: true },
      }),
      prisma.transitPermit.count({ where }),
    ]);

    return {
      total,
      items: rows.map((r) => ({
        id: r.id.toString(),
        permitNumber: r.permitNumber,
        status: r.status,
        expiresAt: r.expiresAt?.toISOString() ?? null,
      })),
    };
  }

  async findByPermitNumber(permitNumber: string): Promise<TransitPermitRecord | null> {
    const row = await prisma.transitPermit.findUnique({
      where: { permitNumber },
      select: {
        id: true,
        permitNumber: true,
        companyId: true,
        destGovernorateId: true,
        status: true,
        qrKeyVersion: true,
        qrSignature: true,
        expiresAt: true,
      },
    });
    if (!row) return null;
    return {
      ...row,
      status: row.status as TransitStatus,
    };
  }

  async logCheckpointVerification(params: {
    transitPermitId: bigint;
    checkpointId: bigint;
    officerId: bigint;
    verificationRes: string;
    notes?: string;
  }): Promise<void> {
    await prisma.checkpointVerification.create({
      data: params,
    });
  }
}
