import { NextRequest, NextResponse } from 'next/server';
import { ValidationError } from '@/core/errors/AppError';
import { generateCorrelationId } from '@/helpers/crypto';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';
import { authService } from '@/services/container';
import { changePasswordInputSchema } from '@/validators/auth.validator';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    const { actor } = await requireAuth(request);
    const body: unknown = await request.json();
    const parsed = changePasswordInputSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        'كلمة المرور الجديدة لا تستوفي شروط التعقيد المطلوبة',
        'Invalid password change payload',
        parsed.error.flatten().fieldErrors,
      );
    }

    await authService.changePassword(actor.userId, parsed.data);

    const response = NextResponse.json(
      {
        data: { passwordChanged: true, sessionsRevoked: true },
        correlation_id: correlationId,
      },
      { status: 200, headers: { 'X-Correlation-Id': correlationId } },
    );
    response.cookies.delete('sbdma_session');
    return response;
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
