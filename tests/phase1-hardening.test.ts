import { describe, expect, it, vi } from 'vitest';
import { AuthenticationError } from '@/core/errors/AppError';
import { hashPassword } from '@/helpers/crypto';
import { RateLimitError, SlidingWindowRateLimiter } from '@/middleware/rate-limit.middleware';
import type { ActiveSessionRecord, AuthRepository, AuthUserRecord } from '@/repositories/auth.repository';
import { AuthService } from '@/services/auth.service';

describe('Phase 1 — Foundation Hardening (Session Resolution, Idle Timeout, Rate Limit & Password Change)', () => {
  const buildSession = (overrides?: Partial<ActiveSessionRecord>): ActiveSessionRecord => ({
    id: 'sess-1',
    userId: 2n,
    lastActiveAt: new Date(),
    expiresAt: new Date(Date.now() + 3600 * 1000),
    revokedAt: null,
    user: {
      id: 2n,
      username: 'director',
      fullNameAr: 'مدير الإدارة',
      fullNameEn: 'Director',
      isActive: true,
      companyId: null,
      portId: null,
      branchId: null,
      role: {
        code: 'reg_director',
        portal: 'EMPLOYEES',
        isTechnical: false,
        rolePermissions: [
          { permission: { code: 'audit.logs.view' } },
          { permission: { code: 'regulatory.quarantine.approve' } },
        ],
      },
      userPermissions: [],
    },
    ...overrides,
  });

  it('resolves valid session token into ActorContext with permissions and touches session', async () => {
    const touchSession = vi.fn().mockResolvedValue(undefined);
    const repo = {
      findSessionByTokenHash: vi.fn().mockResolvedValue(buildSession()),
      touchSession,
      revokeSessionById: vi.fn(),
    } as unknown as AuthRepository;

    const service = new AuthService(repo);
    const result = await service.resolveActorFromToken('raw-token-123');

    expect(result.sessionId).toBe('sess-1');
    expect(result.actor.roleCode).toBe('reg_director');
    expect(result.actor.permissions).toContain('audit.logs.view');
    expect(touchSession).toHaveBeenCalledWith('sess-1');
  });

  it('rejects and revokes session when idle timeout is exceeded', async () => {
    const revokeSessionById = vi.fn().mockResolvedValue(undefined);
    const staleLastActive = new Date(Date.now() - 45 * 60 * 1000); // 45 mins ago (> 30 min idle limit)
    const repo = {
      findSessionByTokenHash: vi
        .fn()
        .mockResolvedValue(buildSession({ lastActiveAt: staleLastActive })),
      touchSession: vi.fn(),
      revokeSessionById,
    } as unknown as AuthRepository;

    const service = new AuthService(repo);
    await expect(service.resolveActorFromToken('raw-token-123')).rejects.toThrow(AuthenticationError);
    expect(revokeSessionById).toHaveBeenCalledWith('sess-1', 'IDLE_TIMEOUT');
  });

  it('enforces sliding-window rate limiting and throws 429 RateLimitError on excess', () => {
    const limiter = new SlidingWindowRateLimiter(2, 60_000);
    const now = 1_000_000;

    expect(() => limiter.consume('ip:1.2.3.4', now)).not.toThrow();
    expect(() => limiter.consume('ip:1.2.3.4', now + 100)).not.toThrow();
    expect(() => limiter.consume('ip:1.2.3.4', now + 200)).toThrow(RateLimitError);
    // Window resets after 60s
    expect(() => limiter.consume('ip:1.2.3.4', now + 61_000)).not.toThrow();
  });

  it('updates password hash and immediately revokes all sessions on changePassword', async () => {
    const currentHash = await hashPassword('OldPass@2026!12');
    const mockUser: AuthUserRecord = {
      id: 2n,
      username: 'director',
      email: 'director@sbdma.gov.ye',
      fullNameAr: 'مدير',
      fullNameEn: 'Director',
      passwordHash: currentHash,
      isActive: true,
      totpEnabled: false,
      totpSecret: null,
      failedLoginAttempts: 0,
      lockedUntil: null,
      companyId: null,
      portId: null,
      branchId: null,
      role: { code: 'reg_director', portal: 'EMPLOYEES', isTechnical: false },
    };

    const updatePasswordHash = vi.fn().mockResolvedValue(undefined);
    const revokeAllUserSessions = vi.fn().mockResolvedValue(3);
    const repo = {
      findById: vi.fn().mockResolvedValue(mockUser),
      updatePasswordHash,
      revokeAllUserSessions,
    } as unknown as AuthRepository;

    const service = new AuthService(repo);
    await service.changePassword(2n, {
      currentPassword: 'OldPass@2026!12',
      newPassword: 'NewStrongPass@2026!99',
    });

    expect(updatePasswordHash).toHaveBeenCalledTimes(1);
    expect(revokeAllUserSessions).toHaveBeenCalledWith(2n, 'PASSWORD_CHANGED');
  });
});
