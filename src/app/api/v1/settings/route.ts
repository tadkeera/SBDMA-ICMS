import { NextRequest, NextResponse } from 'next/server';
import { ValidationError } from '@/core/errors/AppError';
import { generateCorrelationId } from '@/helpers/crypto';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';
import { auditService, settingsService } from '@/services/container';
import { updateSettingInputSchema } from '@/validators/auth.validator';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    await requireAuth(request, 'system.settings.view');
    const key = request.nextUrl.searchParams.get('key');
    if (!key) {
      throw new ValidationError('معرف الإعداد (key) مطلوب', 'Setting key query parameter is required');
    }
    const value = await settingsService.getSetting<unknown>(key, null);
    return NextResponse.json(
      { data: { key, value }, correlation_id: correlationId },
      { status: 200, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}

export async function PUT(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    const { actor } = await requireAuth(request, 'system.settings.edit');
    const body: unknown = await request.json();
    const parsed = updateSettingInputSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        'بيانات تحديث الإعداد غير صالحة',
        'Invalid setting update payload',
        parsed.error.flatten().fieldErrors,
      );
    }

    const previousValue = await settingsService.getSetting<unknown>(parsed.data.key, null);
    const updated = await settingsService.updateSetting(parsed.data, actor.userId);

    await auditService.log({
      correlationId,
      actorUserId: actor.userId,
      action: 'SYSTEM_SETTING_UPDATED',
      entityType: 'SystemSetting',
      entityId: parsed.data.key,
      beforeJson: { value: previousValue },
      afterJson: { value: updated.valueJson },
    });

    return NextResponse.json(
      { data: updated, correlation_id: correlationId },
      { status: 200, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
