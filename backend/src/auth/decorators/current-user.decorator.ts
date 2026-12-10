import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthSession } from '../auth.service';
import type { AuthenticatedRequest } from '../authenticated-request';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthSession['user'] => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.welloraUser) {
      throw new UnauthorizedException({
        error: {
          code: 'UNAUTHENTICATED',
          message: 'Authentication is required',
        },
      });
    }
    return request.welloraUser;
  },
);
