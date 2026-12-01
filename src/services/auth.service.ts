import { getEnv } from '@/config/env';
import { AuthenticationError } from '@/core/errors/AppError';
import { generateSecureToken, sha256Hex, verifyPassword, verifyTotpToken } from '@/helpers/crypto';
import type { AuthRepository } from '@/repositories/auth.repository';
import type { LoginInput } from '@/validators/auth.validator';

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

  async revokeAllSessionsOnSecurityEvent(userId: bigint, reason: string): Promise<number> {
    return this.authRepo.revokeAllUserSessions(userId, reason);
  }
}
