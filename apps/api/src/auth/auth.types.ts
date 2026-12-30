export type MembershipRole = 'OWNER' | 'ADMIN' | 'MANAGER' | 'CASHIER' | 'STOCK_MANAGER' | 'ACCOUNTANT' | 'VIEWER';

export interface AuthenticatedRequest {
  auth: { userId: string; email: string; organizationId: string; role: MembershipRole };
}
