import { NextRequest, NextResponse } from 'next/server';
import { getEnv } from '@/config/env';
import { ValidationError } from '@/core/errors/AppError';
import { generateCorrelationId } from '@/helpers/crypto';
import { handleApiError } from '@/middleware/error-handler';
import { loginRateLimiter } from '@/middleware/rate-limit.middleware';
import { authService } from '@/services/container';
import { loginInputSchema } from '@/validators/auth.validator';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();

  try {
    const clientIp = request.headers.get('x-forwarded-for') ?? 'unknown';
    loginRateLimiter.consume(`login:${clientIp}`);

    const body: unknown = await request.json();
    const parsed = loginInputSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        'بيانات تسجيل الدخول غير صالحة',
        'Invalid login payload',
        parsed.error.flatten().fieldErrors,
      );
    }

    const result = await authService.login(parsed.data, {
      ipAddress: request.headers.get('x-forwarded-for') ?? undefined,
      userAgent: request.headers.get('user-agent') ?? undefined,
    });

    const env = getEnv();
    const response = NextResponse.json(
      {
        data: {
          sessionId: result.sessionId,
          expiresAt: result.expiresAt,
          user: result.user,
        },
        correlation_id: correlationId,
      },
      { status: 200, headers: { 'X-Correlation-Id': correlationId } },
    );

    response.cookies.set('sbdma_session', result.sessionToken, {
      httpOnly: true,
      secure: env.COOKIE_SECURE,
      sameSite: 'lax',
      path: '/',
      expires: new Date(result.expiresAt),
    });

    return response;
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
