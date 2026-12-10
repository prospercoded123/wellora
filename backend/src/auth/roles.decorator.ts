import { SetMetadata } from '@nestjs/common';
import type { AuthRole } from './auth.service';

export const ROLES_KEY = 'auth_roles';
export const Roles = (...roles: AuthRole[]) => SetMetadata(ROLES_KEY, roles);
