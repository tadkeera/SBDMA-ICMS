import type { NextRequest } from 'next/server';
import { AuthenticationError } from '@/core/errors/AppError';
import type { ActorContext } from '@/core/types/auth.types';
import { assertPermission } from '@/policies/regulatory.policy';
import { authService } from '@/services/container';

export interface AuthenticatedRequestContext {
  sessionId: string;
  actor: ActorContext;
}

export async function requireAuth(
  request: NextRequest,
  requiredPermission?: string,
): Promise<AuthenticatedRequestContext> {
  const cookieToken = request.cookies.get('sbdma_session')?.value;
  const authHeader = request.headers.get('authorization');
  const bearerToken =
    authHeader && authHeader.toLowerCase().startsWith('bearer ')
      ? authHeader.slice(7).trim()
      : undefined;

  const token = cookieToken ?? bearerToken;
  if (!token) {
    throw new AuthenticationError(
      'يجب تسجيل الدخول للوصول إلى هذا المورد',
      'Authentication required',
    );
  }

  const resolved = await authService.resolveActorFromToken(token);
  if (requiredPermission) {
    assertPermission(resolved.actor, requiredPermission);
  }

  return resolved;
}
