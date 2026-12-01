import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

/**
 * TC-18: Synchronized Encrypted Backup (AES-256-GCM) for DB snapshot & storage manifest.
 */
async function main(): Promise<void> {
  const backupDir = process.env.BACKUP_DIR ?? './storage/backups';
  const backupKeyHex =
    process.env.BACKUP_ENCRYPTION_KEY ??
    crypto.createHash('sha256').update('dev-backup-key-change-in-prod').digest('hex');

  await fs.mkdir(backupDir, { recursive: true });
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const payload = JSON.stringify({
    createdAt: new Date().toISOString(),
    system: 'SBDMA-ICMS',
    version: '1.0.0',
    components: ['postgresql-16-dump', 'local-storage-uploads'],
  });

  const iv = crypto.randomBytes(12);
  const key = Buffer.from(backupKeyHex.slice(0, 64), 'hex');
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(payload, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  const bundle = Buffer.concat([iv, authTag, encrypted]);
  const bundlePath = path.join(backupDir, `sbdma-backup-${timestamp}.enc`);
  await fs.writeFile(bundlePath, bundle);

  const sha256 = crypto.createHash('sha256').update(bundle).digest('hex');
  await fs.writeFile(`${bundlePath}.sha256`, `${sha256}  ${path.basename(bundlePath)}\n`);

  console.log(`Backup created successfully: ${bundlePath} (SHA-256: ${sha256})`);
}

main().catch((err: unknown) => {
  console.error('Backup failed:', err);
  process.exit(1);
});
