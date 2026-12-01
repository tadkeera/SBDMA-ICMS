import { NextRequest, NextResponse } from 'next/server';
import { generateCorrelationId } from '@/helpers/crypto';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';
import { authService } from '@/services/container';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    const { sessionId } = await requireAuth(request);
    await authService.logout(sessionId);

    const response = NextResponse.json(
      { data: { loggedOut: true }, correlation_id: correlationId },
      { status: 200, headers: { 'X-Correlation-Id': correlationId } },
    );
    response.cookies.delete('sbdma_session');
    return response;
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
