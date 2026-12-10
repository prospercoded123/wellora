import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { AuthenticatedRequest } from './authenticated-request';
import { RateLimitService } from './rate-limit.service';

@Injectable()
export class RateLimitGuard implements CanActivate {
  constructor(
    @Inject(RateLimitService)
    private readonly rateLimitService: Pick<RateLimitService, 'checkIp'>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (request.path.startsWith('/v1/')) {
      const ip = request.ip ?? request.socket.remoteAddress;
      if (!ip) {
        throw new ServiceUnavailableException({
          error: {
            code: 'RATE_LIMITING_UNAVAILABLE',
            message: 'This request cannot be processed right now',
          },
        });
      }
      try {
        await this.rateLimitService.checkIp(ip);
      } catch (error) {
        if (
          error instanceof HttpException &&
          error.getStatus() === HttpStatus.TOO_MANY_REQUESTS
        ) {
          const response = context.switchToHttp().getResponse<{
            setHeader: (name: string, value: string) => void;
          }>();
          const payload = error.getResponse();
          if (
            typeof payload === 'object' &&
            payload !== null &&
            'retryAfterSeconds' in payload &&
            typeof payload.retryAfterSeconds === 'number'
          ) {
            response.setHeader(
              'Retry-After',
              String(payload.retryAfterSeconds),
            );
          }
        }
        throw error;
      }
    }
    return true;
  }
}
