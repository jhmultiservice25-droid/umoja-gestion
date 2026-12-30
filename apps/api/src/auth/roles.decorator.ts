import { SetMetadata } from '@nestjs/common';
import { MembershipRole } from './auth.types';
export const ROLES_KEY = 'umoja_roles';
export const Roles = (...roles: MembershipRole[]) => SetMetadata(ROLES_KEY, roles);
