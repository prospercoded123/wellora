import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { AuditModule } from './audit/audit.module';
import { DatabaseModule } from './database/database.module';
import { NotificationsModule } from './notifications/notifications.module';
import { SessionsModule } from './sessions/sessions.module';
import { FilesModule } from './files/files.module';
import { ChatModule } from './chat/chat.module';
import { LOG_REDACTION } from './observability/logging';
import { SentryExceptionFilter } from './observability/sentry-exception.filter';

type RequestSerializer = (request: { method: string }) => { method: string };

@Module({
  imports: [
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL || 'info',
        redact: LOG_REDACTION,
        serializers: {
          req: ((request) => ({ method: request.method })) as RequestSerializer,
        },
      },
    }),
    DatabaseModule,
    AuthModule,
    AuditModule,
    NotificationsModule,
    SessionsModule,
    FilesModule,
    ChatModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_FILTER, useClass: SentryExceptionFilter },
  ],
})
export class AppModule {}
