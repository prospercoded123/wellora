import {
  Catch,
  HttpException,
  InternalServerErrorException,
  Injectable,
  type ArgumentsHost,
} from '@nestjs/common';
import { BaseExceptionFilter, HttpAdapterHost } from '@nestjs/core';
import * as Sentry from '@sentry/node';
import type { AuthenticatedRequest } from '../auth/authenticated-request';

@Catch()
@Injectable()
export class SentryExceptionFilter extends BaseExceptionFilter {
  constructor(httpAdapterHost: HttpAdapterHost) {
    super(httpAdapterHost.httpAdapter);
  }

  override catch(exception: unknown, host: ArgumentsHost): void {
    const status =
      exception instanceof HttpException ? exception.getStatus() : 500;

    if (status >= 500) {
      const request = host.switchToHttp().getRequest<AuthenticatedRequest>();
      const userId = request.welloraUser?.id;

      Sentry.withScope((scope) => {
        if (userId) {
          scope.setUser({ id: userId });
        }
        scope.setTag('service', 'api');
        Sentry.captureException(exception);
      });

      super.catch(new InternalServerErrorException(), host);
      return;
    }

    super.catch(exception, host);
  }
}
