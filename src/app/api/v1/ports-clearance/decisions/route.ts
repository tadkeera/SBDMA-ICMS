import { NextRequest, NextResponse } from 'next/server';
import { ValidationError } from '@/core/errors/AppError';
import { generateCorrelationId } from '@/helpers/crypto';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';
import { ClearanceDecisionEngineService } from '@/services/clearance-decision-engine.service';
import { auditService } from '@/services/container';
import { batchDecisionSchema } from '@/validators/ports-clearance.validator';

const decisionEngine = new ClearanceDecisionEngineService();

export async function POST(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    const { actor } = await requireAuth(request, 'regulatory.quarantine.approve');
    const body: unknown = await request.json();
    const parsed = batchDecisionSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        'بيانات قرار الإفراج على مستوى التشغيلة غير صالحة',
        'Invalid batch-level clearance decision payload',
        parsed.error.flatten().fieldErrors,
      );
    }

    const record = decisionEngine.evaluateBatchDecision({
      ...parsed.data,
      decidedById: actor.userId,
    });

    await auditService.log({
      correlationId,
      actorUserId: actor.userId,
      action: `BATCH_DECISION_${record.decision}`,
      entityType: 'ShipmentBatch',
      entityId: record.batchId,
      beforeJson: { status: record.previousStatus },
      afterJson: record,
    });

    return NextResponse.json(
      { data: record, correlation_id: correlationId },
      { status: 201, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
