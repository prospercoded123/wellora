import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthService, type AuthRole } from './auth.service';
import { AUTHENTICATED_KEY } from './decorators/authenticated.decorator';
import type { AuthenticatedRequest } from './authenticated-request';
import { ROLES_KEY } from './roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authService: AuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const roles = this.reflector.getAllAndOverride<AuthRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const requiresAuthentication =
      this.reflector.getAllAndOverride<boolean>(AUTHENTICATED_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? false;

    if ((!roles || roles.length === 0) && !requiresAuthentication) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const session = await this.authService.getSession(
      request.headers.authorization,
    );
    if (!session) {
      throw new UnauthorizedException({
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Authentication is required',
        },
      });
    }

    request.welloraUser = session.user;

    if (roles?.length && !roles.includes(session.user.role)) {
      throw new ForbiddenException({
        error: {
          code: 'FORBIDDEN',
          message: 'This account does not have permission',
        },
      });
    }

    return true;
  }
}
