import crypto from 'crypto';
import argon2 from 'argon2';
import { authenticator } from 'otplib';

export async function hashPassword(plain: string): Promise<string> {
  return argon2.hash(plain, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
  });
}

export async function verifyPassword(hash: string, plain: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plain);
  } catch {
    return false;
  }
}

export function sha256Hex(input: string | Buffer): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function generateSecureToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function generateCorrelationId(): string {
  return crypto.randomUUID();
}

export function generateTotpSecret(): string {
  return authenticator.generateSecret();
}

export function verifyTotpToken(secret: string, token: string): boolean {
  return authenticator.verify({ secret, token });
}

export function signQrPayload(payload: string, keyId: string, keysMap: Record<string, string>): string {
  const secret = keysMap[keyId];
  if (!secret) {
    throw new Error(`Unknown QR signing key version: ${keyId}`);
  }
  return crypto.createHmac('sha256', secret).update(`${keyId}:${payload}`).digest('hex');
}

export function verifyQrPayload(
  payload: string,
  keyId: string,
  signature: string,
  keysMap: Record<string, string>,
): boolean {
  const secret = keysMap[keyId];
  if (!secret) {
    return false;
  }
  const expected = crypto.createHmac('sha256', secret).update(`${keyId}:${payload}`).digest('hex');
  const expectedBuf = Buffer.from(expected, 'hex');
  const actualBuf = Buffer.from(signature, 'hex');
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}
