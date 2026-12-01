import { AuthorizationError } from '@/core/errors/AppError';
import type { ActorContext, RegulatoryAction } from '@/core/types/auth.types';

/**
 * TC-16: Strict Separation between Technical Admin (sys_admin) and Regulatory Decisions.
 * Technical administrators are programmatically forbidden from executing or approving
 * any regulatory decision.
 */
export function assertNotTechnicalAdminForRegulatoryAction(
  actor: ActorContext,
  action: RegulatoryAction,
): void {
  if (actor.isTechnicalAdmin || actor.roleCode === 'sys_admin' || actor.portal === 'CONTROL') {
    throw new AuthorizationError(
      `يُحظر على مدير النظام التقني تنفيذ أو اعتماد القرار الرقابي (${action})`,
      `Technical administrators are strictly prohibited from performing regulatory action (${action})`,
    );
  }
}

/**
 * Maker-Checker Enforcement: The approver cannot be the same user who created/initiated the record.
 */
export function assertMakerChecker(createdById: bigint, approverId: bigint): void {
  if (createdById === approverId) {
    throw new AuthorizationError(
      'لا يجوز لمنشئ الطلب اعتماد نفس القرار (قاعدة ثنائية التحقق Maker-Checker)',
      'Maker-Checker violation: creator cannot approve their own request',
    );
  }
}

/**
 * TC-06 & TC-07: Tenant / Company Isolation (Anti-IDOR).
 */
export function assertCompanyScope(actor: ActorContext, targetCompanyId: bigint): void {
  if (actor.portal === 'COMPANY') {
    if (actor.scope.companyId === null || actor.scope.companyId !== targetCompanyId) {
      throw new AuthorizationError(
        'غير مصرح بالوصول إلى بيانات شركة أخرى',
        'Cross-tenant access denied: record belongs to another company',
      );
    }
  }
}

/**
 * Port Scope Isolation for Port Inspectors.
 */
export function assertPortScope(actor: ActorContext, targetPortId: bigint): void {
  if (actor.roleCode === 'port_inspector') {
    if (actor.scope.portId === null || actor.scope.portId !== targetPortId) {
      throw new AuthorizationError(
        'غير مصرح بالوصول إلى شحنات منفذ خارج نطاق عملك',
        'Port scope violation: record belongs to another port',
      );
    }
  }
}

/**
 * 6-Dimension Permission Check.
 */
export function assertPermission(actor: ActorContext, permissionCode: string): void {
  if (!actor.permissions.includes(permissionCode)) {
    throw new AuthorizationError(
      `تفتقر إلى الصلاحية المطلوبة: ${permissionCode}`,
      `Missing required permission: ${permissionCode}`,
    );
  }
}
