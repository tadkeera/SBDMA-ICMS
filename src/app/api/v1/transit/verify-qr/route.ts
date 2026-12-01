import { NextRequest, NextResponse } from 'next/server';
import { ValidationError } from '@/core/errors/AppError';
import { generateCorrelationId } from '@/helpers/crypto';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';
import { regulatoryWorkflowService } from '@/services/container';
import { verifyQrInputSchema } from '@/validators/regulatory.validator';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    const { actor } = await requireAuth(request, 'inventory.transit.execute');
    const body: unknown = await request.json();
    const parsed = verifyQrInputSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        'بيانات التحقق من رمز QR غير صالحة',
        'Invalid QR verification payload',
        parsed.error.flatten().fieldErrors,
      );
    }

    const result = await regulatoryWorkflowService.verifyTransitQrAtCheckpoint(
      actor,
      parsed.data,
      correlationId,
    );
    return NextResponse.json(
      { data: result, correlation_id: correlationId },
      { status: result.valid ? 200 : 409, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
