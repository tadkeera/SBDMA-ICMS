import { NextResponse } from 'next/server';
import { AppError } from '@/core/errors/AppError';
import { generateCorrelationId } from '@/helpers/crypto';
import { logger } from '@/helpers/logger';

export function handleApiError(err: unknown, correlationId?: string): NextResponse {
  const corrId = correlationId ?? generateCorrelationId();

  if (err instanceof AppError) {
    logger.warn({ correlationId: corrId, code: err.code, statusCode: err.statusCode }, err.messageEn);
    return NextResponse.json(err.toApiPayload(corrId), {
      status: err.statusCode,
      headers: { 'X-Correlation-Id': corrId },
    });
  }

  logger.error({ correlationId: corrId, err }, 'Unhandled internal server error');

  const errObj = err as { code?: string; name?: string; message?: string } | null;
  if (errObj?.code === 'P1001' || errObj?.code === 'P1002' || errObj?.code === 'P1003' || errObj?.name === 'PrismaClientInitializationError') {
    return NextResponse.json(
      {
        code: 'DATABASE_UNAVAILABLE',
        message_ar: 'تعذر الاتصال بقاعدة البيانات (PostgreSQL) — يرجى التحقق من DATABASE_URL وتشغيل الخادم',
        message_en: 'Database connection failed. Verify DATABASE_URL and PostgreSQL service.',
        correlation_id: corrId,
      },
      { status: 503, headers: { 'X-Correlation-Id': corrId } },
    );
  }

  if (errObj?.code === 'P2021' || errObj?.code === 'P2022') {
    return NextResponse.json(
      {
        code: 'DATABASE_NOT_INITIALIZED',
        message_ar: 'جداول قاعدة البيانات غير مهيأة بعد — يرجى تنفيذ npx prisma db push ثم npx prisma db seed',
        message_en: 'Database schema is not initialized. Run prisma db push and prisma db seed.',
        correlation_id: corrId,
      },
      { status: 503, headers: { 'X-Correlation-Id': corrId } },
    );
  }

  if (errObj?.message?.includes('Invalid environment configuration')) {
    return NextResponse.json(
      {
        code: 'ENV_MISCONFIGURED',
        message_ar: 'متغيرات البيئة ناقصة في الخادم (DATABASE_URL / SESSION_SECRET / AUDIT_HMAC_SECRET)',
        message_en: 'Required server environment variables are missing or invalid.',
        correlation_id: corrId,
      },
      { status: 503, headers: { 'X-Correlation-Id': corrId } },
    );
  }

  // Never leak stack traces or SQL details in production
  return NextResponse.json(
    {
      code: 'INTERNAL_SERVER_ERROR',
      message_ar: 'حدث خطأ داخلي غير متوقع في الخادم',
      message_en: 'An unexpected internal server error occurred',
      correlation_id: corrId,
    },
    {
      status: 500,
      headers: { 'X-Correlation-Id': corrId },
    },
  );
}
