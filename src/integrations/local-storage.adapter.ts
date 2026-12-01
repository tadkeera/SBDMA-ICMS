import fs from 'fs/promises';
import path from 'path';
import { ValidationError } from '@/core/errors/AppError';
import type { IStorageProvider, StoredFileMeta } from '@/core/interfaces/providers';
import { sha256Hex } from '@/helpers/crypto';

const MAGIC_BYTES: Record<string, number[]> = {
  'application/pdf': [0x25, 0x50, 0x44, 0x46], // %PDF
  'image/png': [0x89, 0x50, 0x4e, 0x47], // .PNG
  'image/jpeg': [0xff, 0xd8, 0xff],
};

export function validateFileMagicBytes(buffer: Buffer, mimeType: string): void {
  const expected = MAGIC_BYTES[mimeType];
  if (!expected) {
    throw new ValidationError(
      `نوع الملف غير مدعوم: ${mimeType}`,
      `Unsupported MIME type: ${mimeType}`,
    );
  }
  const matches = expected.every((byte, idx) => buffer[idx] === byte);
  if (!matches) {
    throw new ValidationError(
      'توقيع الملف (Magic Bytes) لا يطابق النوع المصرح به',
      'File magic bytes do not match declared MIME type',
    );
  }
}

export class LocalStorageProvider implements IStorageProvider {
  constructor(private readonly rootDir: string) {}

  async putObject(key: string, buffer: Buffer, mimeType: string): Promise<StoredFileMeta> {
    validateFileMagicBytes(buffer, mimeType);
    const safeKey = key.replace(/\.\./g, '').replace(/^\/+/, '');
    const fullPath = path.join(this.rootDir, safeKey);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, buffer);

    return {
      storageKey: safeKey,
      mimeType,
      fileSizeBytes: buffer.byteLength,
      sha256Hash: sha256Hex(buffer),
    };
  }

  async getObject(key: string): Promise<Buffer> {
    const safeKey = key.replace(/\.\./g, '').replace(/^\/+/, '');
    return fs.readFile(path.join(this.rootDir, safeKey));
  }

  async deleteObject(key: string): Promise<void> {
    const safeKey = key.replace(/\.\./g, '').replace(/^\/+/, '');
    await fs.rm(path.join(this.rootDir, safeKey), { force: true });
  }

  async healthCheck(): Promise<{ ok: boolean; latencyMs: number }> {
    const start = Date.now();
    await fs.mkdir(this.rootDir, { recursive: true });
    return { ok: true, latencyMs: Date.now() - start };
  }
}
