import { NextRequest, NextResponse } from 'next/server';
import { ValidationError } from '@/core/errors/AppError';
import { generateCorrelationId } from '@/helpers/crypto';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';
import { auditService, portsClearanceGateway } from '@/services/container';
import { registerPhysicalReceiptSchema } from '@/validators/ports-clearance.validator';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    await requireAuth(request, 'regulatory.shipment.view');
    const page = Math.max(1, Number(request.nextUrl.searchParams.get('page') ?? '1'));
    const pageSize = Math.min(100, Math.max(1, Number(request.nextUrl.searchParams.get('pageSize') ?? '20')));
    const result = await portsClearanceGateway.listReceipts({ page, pageSize });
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
    const parsed = registerPhysicalReceiptSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        'بيانات استلام المستندات الورقية غير صالحة',
        'Invalid physical import document receipt payload',
        parsed.error.flatten().fieldErrors,
      );
    }

    const created = await portsClearanceGateway.createReceipt(parsed.data, actor.userId);
    await auditService.log({
      correlationId,
      actorUserId: actor.userId,
      action: 'IMPORT_PHYSICAL_DOCS_RECEIVED',
      entityType: 'ImportDocumentReceipt',
      entityId: created.id,
      afterJson: created,
    });

    return NextResponse.json(
      { data: created, correlation_id: correlationId },
      { status: 201, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
