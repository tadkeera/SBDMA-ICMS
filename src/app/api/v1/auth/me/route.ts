import { NextRequest, NextResponse } from 'next/server';
import { generateCorrelationId } from '@/helpers/crypto';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    const { actor } = await requireAuth(request);
    return NextResponse.json(
      {
        data: {
          userId: actor.userId.toString(),
          username: actor.username,
          roleCode: actor.roleCode,
          portal: actor.portal,
          isTechnicalAdmin: actor.isTechnicalAdmin,
          permissions: actor.permissions,
          scope: {
            companyId: actor.scope.companyId?.toString() ?? null,
            portId: actor.scope.portId?.toString() ?? null,
            branchId: actor.scope.branchId?.toString() ?? null,
          },
        },
        correlation_id: correlationId,
      },
      { status: 200, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
