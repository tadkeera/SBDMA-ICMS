import type { ICacheProvider } from '@/core/interfaces/providers';
import type { SettingsRepository, SettingRecord } from '@/repositories/settings.repository';
import type { UpdateSettingInput } from '@/validators/auth.validator';

const SETTINGS_CACHE_PREFIX = 'settings:';

export class SettingsService {
  constructor(
    private readonly repo: SettingsRepository,
    private readonly cache: ICacheProvider,
  ) {}

  async getSetting<T>(key: string, defaultValue: T): Promise<T> {
    const cacheKey = `${SETTINGS_CACHE_PREFIX}${key}`;
    const cached = await this.cache.get<T>(cacheKey);
    if (cached !== null) {
      return cached;
    }

    const record = await this.repo.findByKey(key);
    if (!record) {
      return defaultValue;
    }

    await this.cache.set(cacheKey, record.valueJson as T, 300);
    return record.valueJson as T;
  }

  async updateSetting(input: UpdateSettingInput, updatedById: bigint): Promise<SettingRecord> {
    const updated = await this.repo.upsert({
      key: input.key,
      valueJson: input.value,
      category: input.category,
      description: input.description,
      updatedById,
    });

    // Immediate cache invalidation on update
    await this.cache.del(`${SETTINGS_CACHE_PREFIX}${input.key}`);
    return updated;
  }
}
