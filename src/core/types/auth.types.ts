export type PortalType = 'CONTROL' | 'EMPLOYEES' | 'COMPANY' | 'BRANCHES';

export type PermissionDimension =
  | 'EXECUTE'
  | 'VIEW'
  | 'EDIT'
  | 'APPROVE'
  | 'EXPORT'
  | 'USER_ADMIN';

export type RegulatoryAction =
  | 'RELEASE_DECISION'
  | 'QUARANTINE_RELEASE'
  | 'TRANSIT_PERMIT_APPROVE'
  | 'LAB_RESULT_MODIFY'
  | 'ADMIN_HOLD_LIFT'
  | 'VIOLATION_CLOSE'
  | 'DISPOSAL_APPROVE';

export interface ScopeContext {
  companyId: bigint | null;
  portId: bigint | null;
  branchId: bigint | null;
}

export interface ActorContext {
  userId: bigint;
  username: string;
  roleCode: string;
  portal: PortalType;
  isTechnicalAdmin: boolean;
  permissions: string[];
  scope: ScopeContext;
}
