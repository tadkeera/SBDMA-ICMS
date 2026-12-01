import path from 'path';
import { NextRequest, NextResponse } from 'next/server';
import { ValidationError } from '@/core/errors/AppError';
import { generateCorrelationId } from '@/helpers/crypto';
import { LocalStorageProvider } from '@/integrations/local-storage.adapter';
import { requireAuth } from '@/middleware/auth.middleware';
import { handleApiError } from '@/middleware/error-handler';
import { auditService } from '@/services/container';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export async function POST(request: NextRequest): Promise<NextResponse> {
  const correlationId = request.headers.get('x-correlation-id') ?? generateCorrelationId();
  try {
    const { actor } = await requireAuth(request);
    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      throw new ValidationError('الملف المرفق مطلوب', 'Uploaded file field is required');
    }

    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      throw new ValidationError(
        'حجم الملف يجب أن يكون بين 1 بايت و10 ميجابايت',
        'File size must be between 1 byte and 10 MB',
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = path.basename(file.name).replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageKey = `${actor.userId.toString()}/${Date.now()}-${safeName}`;
    const storageRoot = process.env.LOCAL_STORAGE_ROOT ?? './storage/uploads';

    const provider = new LocalStorageProvider(storageRoot);
    const meta = await provider.putObject(storageKey, buffer, file.type);

    await auditService.log({
      correlationId,
      actorUserId: actor.userId,
      action: 'DOCUMENT_UPLOADED',
      entityType: 'DocumentVersion',
      entityId: meta.storageKey,
      afterJson: { mimeType: meta.mimeType, size: meta.fileSizeBytes, sha256: meta.sha256Hash },
    });

    return NextResponse.json(
      { data: meta, correlation_id: correlationId },
      { status: 201, headers: { 'X-Correlation-Id': correlationId } },
    );
  } catch (err: unknown) {
    return handleApiError(err, correlationId);
  }
}
