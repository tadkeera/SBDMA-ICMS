import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ValidationError } from '@/core/errors/AppError';
import { generateCorrelationId } from '@/helpers/crypto';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';
import { ColdChainAndLabService } from '@/services/cold-chain-and-lab.service';
import { auditService } from '@/services/container';

const coldChainService = new ColdChainAndLabService();

const coldChainRequestSchema = z.object({
  batchId: z.string().min(1),
  requiresColdChain: z.boolean(),
  dataLoggerFileId: z.string().nullable().optional(),
  minRecordedCelsius: z.number().nullable().optional(),
  maxRecordedCelsius: z.number().nullable().optional(),
  generateBlindSampleBarcode: z.boolean().default(false),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    const { actor } = await requireAuth(request, 'regulatory.shipment.execute');
    const body: unknown = await request.json();
    const parsed = coldChainRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(
        'بيانات فحص سلسلة التبريد غير صالحة',
        'Invalid cold chain verification payload',
        parsed.error.flatten().fieldErrors,
      );
    }

    const result = coldChainService.verifyColdChain({
      requiresColdChain: parsed.data.requiresColdChain,
      minTempC: 2,
      maxTempC: 8,
      dataLoggerFileUploaded: Boolean(parsed.data.dataLoggerFileId),
      recordedMinTempC: parsed.data.minRecordedCelsius ?? undefined,
      recordedMaxTempC: parsed.data.maxRecordedCelsius ?? undefined,
    });

    const blindLabBarcode = parsed.data.generateBlindSampleBarcode
      ? coldChainService.generateBlindLabBarcode()
      : null;

    await auditService.log({
      correlationId,
      actorUserId: actor.userId,
      action: 'COLD_CHAIN_VERIFIED',
      entityType: 'ShipmentBatch',
      entityId: parsed.data.batchId,
      afterJson: { ...result, blindLabBarcode },
    });

    return NextResponse.json(
      { data: { ...result, blindLabBarcode }, correlation_id: correlationId },
      { status: 200, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
