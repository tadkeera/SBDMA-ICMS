import { AuthRepository } from '@/repositories/auth.repository';
import { SettingsRepository } from '@/repositories/settings.repository';
import { AuthService } from './auth.service';
import { cacheService } from './cache.service';
import { SettingsService } from './settings.service';

const authRepository = new AuthRepository();
const settingsRepository = new SettingsRepository();

export const authService = new AuthService(authRepository);
export const settingsService = new SettingsService(settingsRepository, cacheService);
