import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthSession } from '../auth/auth.service';
import { MessagingService } from './messaging.service';

@Controller({
  path: 'convos',
  version: '1',
})
@UseGuards(RolesGuard)
export class MessagesController {
  constructor(private readonly messagingService: MessagingService) {}

  // ========================================
  // M6-T1: Conversation management
  // ========================================

  @Get('clients/:clientId/practitioners/:practitionerId')
  @Roles('client', 'practitioner')
  async getOrCreateConversation(
    @CurrentUser() user: AuthSession['user'],
    @Param('clientId') clientId: string,
    @Param('practitionerId') practitionerId: string,
  ) {
    // The caller may act for themselves (client) or for a practitioner profile
    // they own. practitionerId is a practitionerProfile.id.
    await this.messagingService.assertCanManageConversation(
      clientId,
      practitionerId,
      user.id,
    );

    return this.messagingService.getOrCreateConversation(clientId, practitionerId);
  }

  @Get(':conversationId')
  @Roles('client', 'practitioner')
  async getConversation(
    @CurrentUser() user: AuthSession['user'],
    @Param('conversationId') conversationId: string,
  ) {
    await this.messagingService.assertParticipant(conversationId, user.id);
    return this.messagingService.getConversation(conversationId);
  }

  // ========================================
  // M6-T4: Chat messages
  // ========================================

  @Post(':conversationId/messages')
  @Roles('client', 'practitioner')
  async sendMessage(
    @CurrentUser() user: AuthSession['user'],
    @Param('conversationId') conversationId: string,
    @Body()
    body: {
      clientMessageId: string;
      body?: string;
      attachment?: {
        objectKey: string;
        contentType: string;
        sizeBytes: number;
        durationMs?: number;
      };
    },
  ) {
    await this.messagingService.assertParticipant(conversationId, user.id);
    return this.messagingService.sendMessage(user.id, {
      conversationId,
      clientMessageId: body.clientMessageId,
      body: body.body,
      attachment: body.attachment,
    });
  }

  @Get(':conversationId/messages')
  @Roles('client', 'practitioner')
  async getMessages(
    @CurrentUser() user: AuthSession['user'],
    @Param('conversationId') conversationId: string,
    @Query('limit') limit = '50',
    @Query('offset') offset = '0',
  ) {
    await this.messagingService.assertParticipant(conversationId, user.id);
    return this.messagingService.getMessages(conversationId, {
      limit: parseInt(limit, 10),
      offset: parseInt(offset, 10),
    });
  }

  @Patch(':conversationId/messages/read')
  @Roles('client', 'practitioner')
  async markMessagesRead(
    @CurrentUser() user: AuthSession['user'],
    @Param('conversationId') conversationId: string,
  ) {
    return this.messagingService.markMessagesRead(user.id, conversationId);
  }

  // ========================================
  // M6-T7: Voice notes & M6-T8: Conversation close
  // ========================================

  @Patch(':conversationId/close')
  @Roles('practitioner')
  async closeConversation(
    @CurrentUser() user: AuthSession['user'],
    @Param('conversationId') conversationId: string,
  ) {
    await this.messagingService.closeConversation(user.id, conversationId);
    return { success: true };
  }

  @Patch(':conversationId/reopen')
  @Roles('practitioner')
  async reopenConversation(
    @CurrentUser() user: AuthSession['user'],
    @Param('conversationId') conversationId: string,
  ) {
    await this.messagingService.reopenConversation(user.id, conversationId);
    return { success: true };
  }

  // ========================================
  // File upload pre-signed URLs
  // ========================================

  @Post(':conversationId/attachments/presigned-url')
  @Roles('client', 'practitioner')
  async getPresignedUploadUrl(
    @CurrentUser() user: AuthSession['user'],
    @Param('conversationId') conversationId: string,
    @Body()
    body: {
      contentType: string;
      sizeBytes: number;
    },
  ) {
    await this.messagingService.assertParticipant(conversationId, user.id);

    const objectKey = this.messagingService.buildAttachmentObjectKey(
      conversationId,
      body.contentType,
    );
    const result = await this.messagingService.getPresignedUploadUrl(
      objectKey,
      body.contentType,
      body.sizeBytes,
    );

    return {
      ...result,
      objectKey,
    };
  }
}
