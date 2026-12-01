import { NextRequest, NextResponse } from 'next/server';
import { ValidationError } from '@/core/errors/AppError';
import { generateCorrelationId } from '@/helpers/crypto';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';
import { inspectionQueryService, regulatoryWorkflowService } from '@/services/container';

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    const { actor } = await requireAuth(request, 'reports.export');
    const type = request.nextUrl.searchParams.get('type') ?? 'shipments';

    if (type !== 'shipments' && type !== 'inspections') {
      throw new ValidationError(
        'نوع التقرير غير مدعوم (المتاح: shipments, inspections)',
        'Unsupported report type (supported: shipments, inspections)',
      );
    }

    let csv = '';
    if (type === 'shipments') {
      const res = await regulatoryWorkflowService.listShipments(actor, { page: 1, pageSize: 500 });
      const header = 'id,shipment_number,import_permit_number,company_id,port_id,status,arrival_date';
      const lines = res.items.map((r) =>
        [r.id, r.shipmentNumber, r.importPermitNumber, r.companyId, r.portId, r.status, r.arrivalDate]
          .map(escapeCsvCell)
          .join(','),
      );
      csv = [header, ...lines].join('\n');
    } else {
      const res = await inspectionQueryService.list({ page: 1, pageSize: 500 });
      const header = 'id,warehouse_id,inspector_id,status,total_score,has_critical,inspected_at';
      const lines = res.items.map((r) =>
        [r.id, r.warehouseId, r.inspectorId, r.status, r.totalScore, r.hasCritical, r.inspectedAt]
          .map(escapeCsvCell)
          .join(','),
      );
      csv = [header, ...lines].join('\n');
    }

    return new NextResponse(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="sbdma-${type}-report.csv"`,
        'X-Correlation-Id': correlationId,
      },
    });
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
