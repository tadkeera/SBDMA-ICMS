import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

/**
 * TC-18: Automated Restore Verification Test
 * Verifies SHA-256 checksum and AES-256-GCM decryption of the latest encrypted backup bundle.
 */
async function main(): Promise<void> {
  const backupDir = process.env.BACKUP_DIR ?? './storage/backups';
  const backupKeyHex =
    process.env.BACKUP_ENCRYPTION_KEY ??
    crypto.createHash('sha256').update('dev-backup-key-change-in-prod').digest('hex');

  const files = (await fs.readdir(backupDir)).filter((f) => f.endsWith('.enc')).sort();
  const latest = files[files.length - 1];
  if (!latest) {
    throw new Error(`No encrypted backup bundles found in ${backupDir}`);
  }

  const bundlePath = path.join(backupDir, latest);
  const bundle = await fs.readFile(bundlePath);
  const expectedLine = await fs.readFile(`${bundlePath}.sha256`, 'utf8');
  const expectedSha = expectedLine.trim().split(/\s+/)[0];
  const actualSha = crypto.createHash('sha256').update(bundle).digest('hex');

  if (actualSha !== expectedSha) {
    throw new Error('Backup integrity check failed: SHA-256 mismatch');
  }

  const iv = bundle.subarray(0, 12);
  const authTag = bundle.subarray(12, 28);
  const ciphertext = bundle.subarray(28);
  const key = Buffer.from(backupKeyHex.slice(0, 64), 'hex');

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  const parsed = JSON.parse(decrypted) as { system?: string };

  if (parsed.system !== 'SBDMA-ICMS') {
    throw new Error('Decrypted backup payload validation failed');
  }

  console.log(`Restore verification PASSED for ${latest} (SHA-256 verified & AES-256-GCM decrypted).`);
}

main().catch((err: unknown) => {
  console.error('Restore verification FAILED:', err);
  process.exit(1);
});
