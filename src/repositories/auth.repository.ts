import { prisma } from './prisma.client';

export interface AuthUserRecord {
  id: bigint;
  username: string;
  email: string;
  fullNameAr: string;
  fullNameEn: string;
  passwordHash: string;
  isActive: boolean;
  totpEnabled: boolean;
  totpSecret: string | null;
  failedLoginAttempts: number;
  lockedUntil: Date | null;
  companyId: bigint | null;
  portId: bigint | null;
  branchId: bigint | null;
  role: {
    code: string;
    portal: string;
    isTechnical: boolean;
  };
}

export class AuthRepository {
  async findByUsername(username: string): Promise<AuthUserRecord | null> {
    const user = await prisma.user.findUnique({
      where: { username },
      include: {
        role: {
          select: { code: true, portal: true, isTechnical: true },
        },
      },
    });
    return user;
  }

  async recordFailedAttempt(userId: bigint, failedLoginAttempts: number, lockedUntil: Date | null): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { failedLoginAttempts, lockedUntil },
    });
  }

  async resetFailedAttempts(userId: bigint): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { failedLoginAttempts: 0, lockedUntil: null },
    });
  }

  async createSession(params: {
    userId: bigint;
    tokenHash: string;
    expiresAt: Date;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ id: string }> {
    return prisma.userSession.create({
      data: {
        userId: params.userId,
        tokenHash: params.tokenHash,
        expiresAt: params.expiresAt,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
      select: { id: true },
    });
  }

  async revokeAllUserSessions(userId: bigint, reason: string): Promise<number> {
    const result = await prisma.userSession.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date(), revokeReason: reason },
    });
    return result.count;
  }

  async writeLoginLog(params: {
    username: string;
    userId?: bigint;
    success: boolean;
    failReason?: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<void> {
    await prisma.loginLog.create({
      data: {
        username: params.username,
        userId: params.userId,
        success: params.success,
        failReason: params.failReason,
        ipAddress: params.ipAddress,
        userAgent: params.userAgent,
      },
    });
  }
}
