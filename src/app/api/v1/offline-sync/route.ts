import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ValidationError } from '@/core/errors/AppError';
import { generateCorrelationId } from '@/helpers/crypto';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';
import { auditService, offlineSyncGateway } from '@/services/container';

const offlineSyncPayloadSchema = z.object({
  clientOperationUuid: z.string().uuid(),
  entityType: z.enum(['WarehouseInspection', 'ImportShipment']),
  entityId: z.coerce.bigint(),
  baseVersion: z.number().int().positive(),
  payload: z.record(z.unknown()),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    const { actor } = await requireAuth(request);
    const body: unknown = await request.json();
    const parsed = offlineSyncPayloadSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        'بيانات حزمة المزامنة غير صالحة',
        'Invalid offline sync payload',
        parsed.error.flatten().fieldErrors,
      );
    }

    const result = await offlineSyncGateway.process({
      userId: actor.userId,
      ...parsed.data,
    });

    await auditService.log({
      correlationId,
      actorUserId: actor.userId,
      action: 'OFFLINE_SYNC_PROCESSED',
      entityType: parsed.data.entityType,
      entityId: parsed.data.entityId.toString(),
      afterJson: result,
    });

    return NextResponse.json(
      { data: result, correlation_id: correlationId },
      {
        status: result.status === 'CONFLICT_LOGGED' ? 409 : 200,
        headers: { 'X-Correlation-Id': correlationId },
      },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
