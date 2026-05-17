import { User } from '../types';

export const ADMIN_ROLES = ['admin', 'super_admin', 'staff'] as const;

export function hasAdminAccess(role?: User['role'] | string | null) {
  return !!role && ADMIN_ROLES.includes(role as (typeof ADMIN_ROLES)[number]);
}
