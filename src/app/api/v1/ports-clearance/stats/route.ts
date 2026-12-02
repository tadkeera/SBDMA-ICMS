import { NextRequest, NextResponse } from 'next/server';
import { generateCorrelationId } from '@/helpers/crypto';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';
import { portsClearanceGateway } from '@/services/container';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    await requireAuth(request, 'regulatory.shipment.view');
    const result = await portsClearanceGateway.listReceipts({ page: 1, pageSize: 100 });
    const items = result.items;
    const stats = {
      totalReceipts: result.total,
      receivedCount: items.filter((i) => i.receivingStatus === 'RECEIVED').length,
      completeCount: items.filter((i) => i.receivingStatus === 'COMPLETE').length,
      missingDocsCount: items.filter((i) => i.receivingStatus === 'MISSING_DOCUMENTS').length,
      underReviewCount: items.filter((i) => i.receivingStatus === 'UNDER_REVIEW').length,
    };

    return NextResponse.json(
      { data: stats, correlation_id: correlationId },
      { status: 200, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
