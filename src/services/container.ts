import { AuditRepository } from '@/repositories/audit.repository';
import { AuthRepository } from '@/repositories/auth.repository';
import { BatchLedgerRepository } from '@/repositories/batch-ledger.repository';
import { SettingsRepository } from '@/repositories/settings.repository';
import { AuditService } from './audit.service';
import { AuthService } from './auth.service';
import { BatchLedgerService } from './batch-ledger.service';
import { cacheService } from './cache.service';
import { ClearanceService } from './clearance.service';
import { QuarantineLabService } from './quarantine-lab.service';
import { SettingsService } from './settings.service';
import { TransitService } from './transit.service';

const authRepository = new AuthRepository();
const settingsRepository = new SettingsRepository();
const auditRepository = new AuditRepository();
const batchLedgerRepository = new BatchLedgerRepository();

export const authService = new AuthService(authRepository);
export const settingsService = new SettingsService(settingsRepository, cacheService);
export const auditService = new AuditService(auditRepository);
export const batchLedgerService = new BatchLedgerService(batchLedgerRepository);
export const clearanceService = new ClearanceService();
export const quarantineLabService = new QuarantineLabService();
export const transitService = new TransitService();
