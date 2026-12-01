import { NextRequest, NextResponse } from 'next/server';
import { generateCorrelationId } from '@/helpers/crypto';
import { handleApiError } from '@/middleware/error-handler';
import { auditService } from '@/services/container';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    const result = await auditService.verifyDatabaseChain();
    return NextResponse.json(
      { data: result, correlation_id: correlationId },
      { status: result.valid ? 200 : 409, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
