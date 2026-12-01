import { NextRequest, NextResponse } from 'next/server';
import { generateCorrelationId } from '@/helpers/crypto';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';
import { dashboardQueryService } from '@/services/container';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    const { actor } = await requireAuth(request);
    const summary = await dashboardQueryService.getSummary(actor.scope);
    return NextResponse.json(
      { data: summary, correlation_id: correlationId },
      { status: 200, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
