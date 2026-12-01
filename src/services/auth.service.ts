import { getEnv } from '@/config/env';
import { AuthenticationError } from '@/core/errors/AppError';
import type { ActorContext, PortalType } from '@/core/types/auth.types';
import {
  generateSecureToken,
  hashPassword,
  sha256Hex,
  verifyPassword,
  verifyTotpToken,
} from '@/helpers/crypto';
import type { AuthRepository } from '@/repositories/auth.repository';
import type { ChangePasswordInput, LoginInput } from '@/validators/auth.validator';

export interface LoginResultDto {
  sessionId: string;
  sessionToken: string;
  expiresAt: string;
  user: {
    id: string;
    username: string;
    fullNameAr: string;
    fullNameEn: string;
    roleCode: string;
    portal: string;
  };
}

export class AuthService {
  constructor(private readonly authRepo: AuthRepository) {}

  async login(
    input: LoginInput,
    meta: { ipAddress?: string; userAgent?: string },
  ): Promise<LoginResultDto> {
    const env = getEnv();
    const user = await this.authRepo.findByUsername(input.username);

    if (!user || !user.isActive) {
      await this.authRepo.writeLoginLog({
        username: input.username,
        success: false,
        failReason: 'USER_NOT_FOUND_OR_INACTIVE',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw new AuthenticationError();
    }

    if (user.lockedUntil && user.lockedUntil.getTime() > Date.now()) {
      await this.authRepo.writeLoginLog({
        username: input.username,
        userId: user.id,
        success: false,
        failReason: 'ACCOUNT_LOCKED',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw new AuthenticationError(
        'الحساب مقفل مؤقتاً بسبب محاولات دخول فاشلة متكررة',
        'Account temporarily locked due to repeated failed login attempts',
      );
    }

    const passwordValid = await verifyPassword(user.passwordHash, input.password);
    if (!passwordValid) {
      const nextAttempts = user.failedLoginAttempts + 1;
      const shouldLock = nextAttempts >= env.AUTH_MAX_FAILED_ATTEMPTS;
      const lockedUntil = shouldLock
        ? new Date(Date.now() + env.AUTH_LOCKOUT_MINUTES * 60 * 1000)
        : null;

      await this.authRepo.recordFailedAttempt(user.id, nextAttempts, lockedUntil);
      await this.authRepo.writeLoginLog({
        username: input.username,
        userId: user.id,
        success: false,
        failReason: shouldLock ? 'LOCKED_ON_MAX_ATTEMPTS' : 'INVALID_PASSWORD',
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });
      throw new AuthenticationError();
    }

    if (user.totpEnabled && user.totpSecret) {
      if (!input.totpCode || !verifyTotpToken(user.totpSecret, input.totpCode)) {
        await this.authRepo.writeLoginLog({
          username: input.username,
          userId: user.id,
          success: false,
          failReason: 'INVALID_2FA_CODE',
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        });
        throw new AuthenticationError(
          'رمز التحقق الثنائي (2FA) غير صحيح أو مفقود',
          'Invalid or missing 2FA TOTP code',
        );
      }
    }

    await this.authRepo.resetFailedAttempts(user.id);

    const sessionToken = generateSecureToken(32);
    const tokenHash = sha256Hex(sessionToken);
    const expiresAt = new Date(Date.now() + env.SESSION_ABSOLUTE_LIFETIME_HOURS * 60 * 60 * 1000);

    const session = await this.authRepo.createSession({
      userId: user.id,
      tokenHash,
      expiresAt,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    await this.authRepo.writeLoginLog({
      username: input.username,
      userId: user.id,
      success: true,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return {
      sessionId: session.id,
      sessionToken,
      expiresAt: expiresAt.toISOString(),
      user: {
        id: user.id.toString(),
        username: user.username,
        fullNameAr: user.fullNameAr,
        fullNameEn: user.fullNameEn,
        roleCode: user.role.code,
        portal: user.role.portal,
      },
    };
  }

  /**
   * Resolves and validates an active session token into an ActorContext,
   * enforcing revocation, absolute expiry, idle timeout, and user active status.
   */
  async resolveActorFromToken(
    sessionToken: string,
    now: Date = new Date(),
  ): Promise<{ sessionId: string; actor: ActorContext }> {
    const env = getEnv();
    const tokenHash = sha256Hex(sessionToken);
    const session = await this.authRepo.findSessionByTokenHash(tokenHash);

    if (!session || session.revokedAt !== null || !session.user.isActive) {
      throw new AuthenticationError();
    }

    if (session.expiresAt.getTime() <= now.getTime()) {
      await this.authRepo.revokeSessionById(session.id, 'ABSOLUTE_EXPIRED');
      throw new AuthenticationError('انتهت صلاحية الجلسة', 'Session expired');
    }

    const idleLimitMs = env.SESSION_IDLE_TIMEOUT_MINUTES * 60 * 1000;
    if (now.getTime() - session.lastActiveAt.getTime() > idleLimitMs) {
      await this.authRepo.revokeSessionById(session.id, 'IDLE_TIMEOUT');
      throw new AuthenticationError(
        'انتهت الجلسة بسبب عدم النشاط',
        'Session expired due to inactivity',
      );
    }

    await this.authRepo.touchSession(session.id);

    const permSet = new Set<string>(
      session.user.role.rolePermissions.map((rp) => rp.permission.code),
    );
    for (const up of session.user.userPermissions) {
      if (up.granted) permSet.add(up.permission.code);
      else permSet.delete(up.permission.code);
    }

    return {
      sessionId: session.id,
      actor: {
        userId: session.user.id,
        username: session.user.username,
        roleCode: session.user.role.code,
        portal: session.user.role.portal as PortalType,
        isTechnicalAdmin: session.user.role.isTechnical,
        permissions: Array.from(permSet),
        scope: {
          companyId: session.user.companyId,
          portId: session.user.portId,
          branchId: session.user.branchId,
        },
      },
    };
  }

  async logout(sessionId: string): Promise<void> {
    await this.authRepo.revokeSessionById(sessionId, 'USER_LOGOUT');
  }

  async changePassword(userId: bigint, input: ChangePasswordInput): Promise<void> {
    const user = await this.authRepo.findById(userId);
    if (!user || !user.isActive) {
      throw new AuthenticationError();
    }

    const currentValid = await verifyPassword(user.passwordHash, input.currentPassword);
    if (!currentValid) {
      throw new AuthenticationError(
        'كلمة المرور الحالية غير صحيحة',
        'Current password is incorrect',
      );
    }

    const newHash = await hashPassword(input.newPassword);
    await this.authRepo.updatePasswordHash(userId, newHash);
    await this.authRepo.revokeAllUserSessions(userId, 'PASSWORD_CHANGED');
  }

  async revokeAllSessionsOnSecurityEvent(userId: bigint, reason: string): Promise<number> {
    return this.authRepo.revokeAllUserSessions(userId, reason);
  }
}
