import { prisma } from './prisma.client';

export interface SettingRecord {
  key: string;
  valueJson: unknown;
  category: string;
  description: string | null;
}

export class SettingsRepository {
  async findByKey(key: string): Promise<SettingRecord | null> {
    return prisma.systemSetting.findUnique({
      where: { key },
      select: { key: true, valueJson: true, category: true, description: true },
    });
  }

  async upsert(params: {
    key: string;
    valueJson: unknown;
    category: string;
    description?: string;
    updatedById: bigint;
  }): Promise<SettingRecord> {
    return prisma.systemSetting.upsert({
      where: { key: params.key },
      update: {
        valueJson: params.valueJson as object,
        category: params.category,
        description: params.description,
        updatedById: params.updatedById,
      },
      create: {
        key: params.key,
        valueJson: params.valueJson as object,
        category: params.category,
        description: params.description,
        updatedById: params.updatedById,
      },
      select: { key: true, valueJson: true, category: true, description: true },
    });
  }
}
