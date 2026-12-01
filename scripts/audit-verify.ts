import { auditService } from '../src/services/container';

/**
 * TC-17: CLI Audit Trail Tamper Detection Script (`npm run audit:verify`)
 */
async function main(): Promise<void> {
  const result = await auditService.verifyDatabaseChain();
  if (!result.valid) {
    console.error('AUDIT CHAIN TAMPER DETECTED:', result);
    process.exit(1);
  }
  console.log(`Audit chain verified intact (${result.checkedCount} records checked).`);
}

main().catch((err: unknown) => {
  console.error('Audit verification error:', err);
  process.exit(1);
});
