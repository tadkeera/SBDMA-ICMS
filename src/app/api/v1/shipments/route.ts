import { NextRequest, NextResponse } from 'next/server';
import { ValidationError } from '@/core/errors/AppError';
import { generateCorrelationId } from '@/helpers/crypto';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';
import { regulatoryWorkflowService } from '@/services/container';
import { createShipmentInputSchema } from '@/validators/regulatory.validator';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    const { actor } = await requireAuth(request, 'regulatory.shipment.view');
    const page = Math.max(1, Number(request.nextUrl.searchParams.get('page') ?? '1'));
    const pageSize = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get('pageSize') ?? '20')));
    const status = request.nextUrl.searchParams.get('status') ?? undefined;

    const result = await regulatoryWorkflowService.listShipments(actor, { page, pageSize, status });
    return NextResponse.json(
      { data: result.items, meta: { page, pageSize, total: result.total }, correlation_id: correlationId },
      { status: 200, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    const { actor } = await requireAuth(request, 'regulatory.shipment.execute');
    const body: unknown = await request.json();
    const parsed = createShipmentInputSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        'بيانات تسجيل الشحنة غير صالحة',
        'Invalid shipment registration payload',
        parsed.error.flatten().fieldErrors,
      );
    }

    const created = await regulatoryWorkflowService.registerShipment(actor, parsed.data, correlationId);
    return NextResponse.json(
      { data: created, correlation_id: correlationId },
      { status: 201, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
