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
