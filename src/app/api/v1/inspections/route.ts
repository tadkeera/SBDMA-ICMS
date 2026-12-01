import { NextRequest, NextResponse } from 'next/server';
import { generateCorrelationId } from '@/helpers/crypto';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';
import { inspectionQueryService } from '@/services/container';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    await requireAuth(request, 'inspection.warehouse.execute');
    const page = Math.max(1, Number(request.nextUrl.searchParams.get('page') ?? '1'));
    const pageSize = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get('pageSize') ?? '20')));
    const result = await inspectionQueryService.list({ page, pageSize });
    return NextResponse.json(
      { data: result.items, meta: { page, pageSize, total: result.total }, correlation_id: correlationId },
      { status: 200, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
