import { describe, expect, it, vi } from 'vitest';
import { authenticator } from 'otplib';
import { AuthorizationError } from '@/core/errors/AppError';
import type { ActorContext, RegulatoryAction } from '@/core/types/auth.types';
import {
  generateTotpSecret,
  hashPassword,
  signQrPayload,
  verifyPassword,
  verifyQrPayload,
  verifyTotpToken,
} from '@/helpers/crypto';
import {
  assertCompanyScope,
  assertMakerChecker,
  assertNotTechnicalAdminForRegulatoryAction,
  assertPermission,
  assertPortScope,
} from '@/policies/regulatory.policy';
import { AuthService } from '@/services/auth.service';
import { InMemoryCacheService } from '@/services/cache.service';
import { SettingsService } from '@/services/settings.service';
import type { AuthRepository, AuthUserRecord } from '@/repositories/auth.repository';
import type { SettingsRepository } from '@/repositories/settings.repository';

describe('Stage 1 — Security, RBAC, Isolation & Crypto Controls', () => {
  const sysAdmin: ActorContext = {
    userId: 1n,
    username: 'sysadmin',
    roleCode: 'sys_admin',
    portal: 'CONTROL',
    isTechnicalAdmin: true,
    permissions: ['system.settings.edit', 'users.admin'],
    scope: { companyId: null, portId: null, branchId: null },
  };

  const regDirector: ActorContext = {
    userId: 2n,
    username: 'director',
    roleCode: 'reg_director',
    portal: 'EMPLOYEES',
    isTechnicalAdmin: false,
    permissions: ['regulatory.quarantine.approve'],
    scope: { companyId: null, portId: null, branchId: null },
  };

  const companyAUser: ActorContext = {
    userId: 10n,
    username: 'company_a',
    roleCode: 'company_admin',
    portal: 'COMPANY',
    isTechnicalAdmin: false,
    permissions: ['regulatory.shipment.view'],
    scope: { companyId: 100n, portId: null, branchId: null },
  };

  const portInspectorAden: ActorContext = {
    userId: 20n,
    username: 'inspector_aden',
    roleCode: 'port_inspector',
    portal: 'EMPLOYEES',
    isTechnicalAdmin: false,
    permissions: ['regulatory.shipment.execute'],
    scope: { companyId: null, portId: 5n, branchId: null },
  };

  it('TC-16: strictly blocks sys_admin from every regulatory decision', () => {
    const actions: RegulatoryAction[] = [
      'RELEASE_DECISION',
      'QUARANTINE_RELEASE',
      'TRANSIT_PERMIT_APPROVE',
      'LAB_RESULT_MODIFY',
      'ADMIN_HOLD_LIFT',
      'VIOLATION_CLOSE',
      'DISPOSAL_APPROVE',
    ];

    for (const action of actions) {
      expect(() => assertNotTechnicalAdminForRegulatoryAction(sysAdmin, action)).toThrow(
        AuthorizationError,
      );
      expect(() => assertNotTechnicalAdminForRegulatoryAction(regDirector, action)).not.toThrow();
    }
  });

  it('TC-06 / TC-07: enforces company tenant isolation and port scope isolation', () => {
    expect(() => assertCompanyScope(companyAUser, 100n)).not.toThrow();
    expect(() => assertCompanyScope(companyAUser, 200n)).toThrow(AuthorizationError);

    expect(() => assertPortScope(portInspectorAden, 5n)).not.toThrow();
    expect(() => assertPortScope(portInspectorAden, 9n)).toThrow(AuthorizationError);
  });

  it('enforces Maker-Checker separation and 6-dimension permission checks', () => {
    expect(() => assertMakerChecker(20n, 20n)).toThrow(AuthorizationError);
    expect(() => assertMakerChecker(20n, 2n)).not.toThrow();

    expect(() => assertPermission(regDirector, 'regulatory.quarantine.approve')).not.toThrow();
    expect(() => assertPermission(regDirector, 'regulatory.disposal.approve')).toThrow(
      AuthorizationError,
    );
  });

  it('hashes & verifies passwords with Argon2id and validates TOTP 2FA', async () => {
    const hash = await hashPassword('Sbdma@2026!Secure');
    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await verifyPassword(hash, 'Sbdma@2026!Secure')).toBe(true);
    expect(await verifyPassword(hash, 'WrongPassword!')).toBe(false);

    const secret = generateTotpSecret();
    const token = authenticator.generate(secret);
    expect(verifyTotpToken(secret, token)).toBe(true);
    expect(verifyTotpToken(secret, '000000')).toBe(false);
  });

  it('supports QR HMAC-SHA256 Key Versioning during key rotation', () => {
    const keys = { v1: 'secret-key-version-1', v2: 'secret-key-version-2' };
    const payload = 'PERMIT-2026-0001|ADEN|3000';
    const sigV1 = signQrPayload(payload, 'v1', keys);
    const sigV2 = signQrPayload(payload, 'v2', keys);

    expect(verifyQrPayload(payload, 'v1', sigV1, keys)).toBe(true);
    expect(verifyQrPayload(payload, 'v2', sigV2, keys)).toBe(true);
    expect(verifyQrPayload(payload, 'v2', sigV1, keys)).toBe(false);
  });

  it('locks account progressively after max failed login attempts', async () => {
    const hash = await hashPassword('CorrectPass123!');
    const mockUser: AuthUserRecord = {
      id: 7n,
      username: 'inspector1',
      email: 'i1@sbdma.gov.ye',
      fullNameAr: 'مفتش',
      fullNameEn: 'Inspector',
      passwordHash: hash,
      isActive: true,
      totpEnabled: false,
      totpSecret: null,
      failedLoginAttempts: 4,
      lockedUntil: null,
      companyId: null,
      portId: 1n,
      branchId: null,
      role: { code: 'port_inspector', portal: 'EMPLOYEES', isTechnical: false },
    };

    const recordFailedAttempt = vi.fn().mockResolvedValue(undefined);
    const mockRepo = {
      findByUsername: vi.fn().mockResolvedValue(mockUser),
      recordFailedAttempt,
      resetFailedAttempts: vi.fn(),
      createSession: vi.fn(),
      revokeAllUserSessions: vi.fn().mockResolvedValue(2),
      writeLoginLog: vi.fn().mockResolvedValue(undefined),
    } as unknown as AuthRepository;

    const service = new AuthService(mockRepo);
    await expect(service.login({ username: 'inspector1', password: 'WrongPassword!' }, {})).rejects.toThrow();

    expect(recordFailedAttempt).toHaveBeenCalledTimes(1);
    const callArgs = recordFailedAttempt.mock.calls[0];
    expect(callArgs?.[1]).toBe(5);
    expect(callArgs?.[2]).toBeInstanceOf(Date);
  });

  it('caches settings and invalidates immediately upon update', async () => {
    const cache = new InMemoryCacheService();
    const findByKey = vi.fn().mockResolvedValue({
      key: 'regulatory.min_shelf_life_pct',
      valueJson: 66.67,
      category: 'regulatory',
      description: null,
    });
    const upsert = vi.fn().mockResolvedValue({
      key: 'regulatory.min_shelf_life_pct',
      valueJson: 75,
      category: 'regulatory',
      description: null,
    });

    const repo = { findByKey, upsert } as unknown as SettingsRepository;
    const service = new SettingsService(repo, cache);

    expect(await service.getSetting('regulatory.min_shelf_life_pct', 50)).toBe(66.67);
    expect(await service.getSetting('regulatory.min_shelf_life_pct', 50)).toBe(66.67);
    expect(findByKey).toHaveBeenCalledTimes(1);

    await service.updateSetting(
      { key: 'regulatory.min_shelf_life_pct', value: 75, category: 'regulatory' },
      1n,
    );
    expect(await cache.get('settings:regulatory.min_shelf_life_pct')).toBeNull();
  });
});
