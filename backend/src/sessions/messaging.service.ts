import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Inject } from '@nestjs/common';
import { and, desc, eq } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import type { databaseSchema } from '../database/database.schema';
import {
  conversation,
  message,
  messageAttachment,
} from './session.schema';
import { practitionerProfile } from '../catalog/catalog.schema';
import { NotificationsService } from '../notifications/notifications.service';
import type { FileStorage } from '../catalog/interfaces/file-storage.interface';

export type MessageAttachmentKind = 'audio' | 'file';

@Injectable()
export class MessagingService {
  private fileStorage: FileStorage | null = null;

  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: NodePgDatabase<typeof databaseSchema>,
    private readonly notificationsService: NotificationsService,
  ) {}

  setFileStorage(storage: FileStorage) {
    this.fileStorage = storage;
  }

  private getFileStorage(): FileStorage {
    if (!this.fileStorage) {
      throw new Error('FileStorage not configured');
    }
    return this.fileStorage;
  }

  private async getPractitionerByUserId(userId: string): Promise<{ id: string; userId: string } | null> {
    const [record] = await this.db
      .select({ id: practitionerProfile.id, userId: practitionerProfile.userId })
      .from(practitionerProfile)
      .where(eq(practitionerProfile.userId, userId))
      .limit(1);

    return record ?? null;
  }

  // conversation.practitionerId references practitionerProfile.id, not the user id.
  private async getPractitionerUserIdByProfileId(profileId: string): Promise<string | null> {
    const [record] = await this.db
      .select({ userId: practitionerProfile.userId })
      .from(practitionerProfile)
      .where(eq(practitionerProfile.id, profileId))
      .limit(1);

    return record?.userId ?? null;
  }

  // Throws unless userId is either the client or the practitioner assigned to
  // the conversation (matched by practitionerProfile.id).
  async assertParticipant(conversationId: string, userId: string): Promise<void> {
    const conv = await this.getConversation(conversationId);
    if (conv.clientId === userId) {
      return;
    }
    const practitionerRecord = await this.getPractitionerByUserId(userId);
    if (practitionerRecord?.id === conv.practitionerId) {
      return;
    }
    throw new UnauthorizedException('Not authorized for this conversation');
  }

  // Pre-creation authorization: the caller may be the client acting for
  // themselves, or a practitioner acting for a profile they own.
  async assertCanManageConversation(
    clientId: string,
    practitionerId: string,
    userId: string,
  ): Promise<void> {
    if (userId === clientId) {
      return;
    }
    const practitionerRecord = await this.getPractitionerByUserId(userId);
    if (practitionerRecord?.id === practitionerId) {
      return;
    }
    throw new UnauthorizedException('Not authorized for this conversation');
  }

  async getOrCreateConversation(
    clientId: string,
    practitionerId: string,
  ): Promise<{ id: string; exists: boolean }> {
    // First check if conversation already exists
    const [existing] = await this.db
      .select()
      .from(conversation)
      .where(
        and(
          eq(conversation.clientId, clientId),
          eq(conversation.practitionerId, practitionerId),
        ),
      )
      .limit(1);

    if (existing) {
      return { id: existing.id, exists: true };
    }

    // Create new conversation
    const [created] = await this.db
      .insert(conversation)
      .values({
        id: randomUUID(),
        clientId,
        practitionerId,
      })
      .returning();

    return { id: created.id, exists: false };
  }

  async getConversation(id: string): Promise<{
    id: string;
    clientId: string;
    practitionerId: string;
    closedAt: Date | null;
    createdAt: Date;
  }> {
    const [conv] = await this.db
      .select()
      .from(conversation)
      .where(eq(conversation.id, id))
      .limit(1);

    if (!conv) {
      throw new NotFoundException('Conversation not found');
    }

    return {
      id: conv.id,
      clientId: conv.clientId,
      practitionerId: conv.practitionerId,
      closedAt: conv.closedAt,
      createdAt: conv.createdAt,
    };
  }

  async getConversationByParticipant(
    id: string,
    userId: string,
  ): Promise<{
    id: string;
    clientId: string;
    practitionerId: string;
    closedAt: Date | null;
    createdAt: Date;
  }> {
    const [conv] = await this.db
      .select()
      .from(conversation)
      .where(eq(conversation.id, id))
      .limit(1);

    if (!conv) {
      throw new NotFoundException('Conversation not found');
    }

    // Verify user is the client or the practitioner who owns this conversation
    if (conv.clientId !== userId) {
      const practitionerRecord = await this.getPractitionerByUserId(userId);
      if (practitionerRecord?.id !== conv.practitionerId) {
        throw new UnauthorizedException('User not authorized for this conversation');
      }
    }

    return {
      id: conv.id,
      clientId: conv.clientId,
      practitionerId: conv.practitionerId,
      closedAt: conv.closedAt,
      createdAt: conv.createdAt,
    };
  }

  async sendMessage(
    senderId: string,
    input: {
      conversationId: string;
      clientMessageId: string;
      body?: string;
      attachment?: {
        objectKey?: string;
        contentType: string;
        sizeBytes: number;
        durationMs?: number;
      };
    },
  ): Promise<{
    id: string;
    status: 'sent' | 'pending';
    attachments?: Array<{
      id: string;
      key: string;
      contentType: string;
      sizeBytes: number;
      durationMs: number | null;
    }>;
  }> {
    // Verify conversation exists and is open
    const [conv] = await this.db
      .select()
      .from(conversation)
      .where(eq(conversation.id, input.conversationId))
      .limit(1);

    if (!conv) {
      throw new NotFoundException('Conversation not found');
    }

    // M6-T8: Check conversation is not closed
    if (conv.closedAt) {
      throw new ConflictException({
        error: {
          code: 'CONVERSATION_CLOSED',
          message: 'Cannot send messages to a closed conversation',
        },
      });
    }

    // Verify sender is the client or the practitioner who owns this conversation
    const isClient = conv.clientId === senderId;
    if (!isClient) {
      const practitionerRecord = await this.getPractitionerByUserId(senderId);
      if (practitionerRecord?.id !== conv.practitionerId) {
        throw new UnauthorizedException('User not authorized for this conversation');
      }
    }

    // Check for duplicate message by sender + clientMessageId
    // (matches the partial unique index on (senderId, clientMessageId))
    const [existing] = await this.db
      .select()
      .from(message)
      .where(
        and(
          eq(message.conversationId, input.conversationId),
          eq(message.senderId, senderId),
          eq(message.clientMessageId, input.clientMessageId),
        ),
      )
      .limit(1);

    if (existing) {
      // Dedupe - return existing message
      return {
        id: existing.id,
        status: 'sent',
      };
    }

    // Resolve the practitioner's user id (conversation.practitionerId is a profile id)
    const practitionerUserIdForNotify = await this.getPractitionerUserIdByProfileId(
      conv.practitionerId,
    );

    // Build storage key for attachment if present. Honor an already-uploaded
    // objectKey when it is scoped to this conversation; otherwise generate one.
    const attachmentKeys: { key: string; contentType: string; sizeBytes: number; durationMs: number | null }[] = [];
    if (input.attachment) {
      const providedKey = input.attachment.objectKey ?? '';
      const expectedPrefix = `chat/${input.conversationId}/`;
      const objectKey =
        providedKey.startsWith(expectedPrefix) && providedKey.length > expectedPrefix.length
          ? providedKey
          : this.buildAttachmentObjectKey(input.conversationId, input.attachment.contentType);
      attachmentKeys.push({
        key: objectKey,
        contentType: input.attachment.contentType,
        sizeBytes: input.attachment.sizeBytes,
        durationMs: input.attachment.durationMs ?? null,
      });
    }

    // Insert message and attachment in a transaction
    const result = await this.db.transaction(async (tx) => {
      const insertResult = await tx
        .insert(message)
        .values({
          id: randomUUID(),
          conversationId: input.conversationId,
          senderId,
          clientMessageId: input.clientMessageId,
          body: input.body ?? null,
        })
        .returning();

      const saved = insertResult[0];
      const messageId = saved.id;

      // Insert attachment record if present
      let attachmentRecordId: string | undefined;
      if (input.attachment && attachmentKeys.length > 0) {
        const [attachmentResult] = await tx
          .insert(messageAttachment)
          .values({
            messageId: saved.id,
            objectKey: attachmentKeys[0].key,
            contentType: input.attachment.contentType,
            sizeBytes: input.attachment.sizeBytes,
            durationMs: input.attachment.durationMs,
          })
          .returning();
        attachmentRecordId = attachmentResult.id;
      }

      return { messageId, attachmentRecordId };
    });

    const savedMessageId = result.messageId;
    const savedAttachmentId = result.attachmentRecordId;

    // Send notification to the other participant
    // If sender is client, notify practitioner
    // If sender is practitioner, notify client
    const otherPartyUserId = isClient ? practitionerUserIdForNotify ?? '' : conv.clientId;
    if (otherPartyUserId) {
      await this.notificationsService.send({
        userId: otherPartyUserId,
        type: 'new_message',
        resourceType: 'message',
        resourceId: savedMessageId,
      });
    }

    return {
      id: savedMessageId,
      status: 'sent',
      attachments:
        attachmentKeys.length > 0 && savedAttachmentId
          ? [
              {
                ...attachmentKeys[0],
                id: savedAttachmentId,
              },
            ]
          : undefined,
    };
  }

  async getMessages(
    conversationId: string,
    params: {
      limit: number;
      offset: number;
    },
  ): Promise<{
    messages: Array<{
      id: string;
      conversationId: string;
      senderId: string | null;
      clientMessageId: string;
      body: string | null;
      attachments?: Array<{
        id: string;
        contentType: string;
        sizeBytes: number;
        durationMs: number | null;
      }>;
      createdAt: Date;
    }>;
    hasMore: boolean;
  }> {
    const [conv] = await this.db
      .select()
      .from(conversation)
      .where(eq(conversation.id, conversationId))
      .limit(1);

    if (!conv) {
      throw new NotFoundException('Conversation not found');
    }

    const results = await this.db
      .select()
      .from(message)
      .where(eq(message.conversationId, conversationId))
      .orderBy(desc(message.createdAt))
      .limit(params.limit + params.offset)
      .offset(params.offset);

    const messages = await Promise.all(
      results.slice(params.offset, params.offset + params.limit).map(async (msg) => {
        const attachments = await this.db
          .select()
          .from(messageAttachment)
          .where(eq(messageAttachment.messageId, msg.id));

        return {
          id: msg.id,
          conversationId: msg.conversationId,
          senderId: msg.senderId,
          clientMessageId: msg.clientMessageId,
          body: msg.body,
          attachments: attachments.length > 0 ? attachments : undefined,
          createdAt: msg.createdAt,
        };
      }),
    );

    return {
      messages,
      hasMore: results.length > params.offset + params.limit,
    };
  }

  async markMessagesRead(
    userId: string,
    conversationId: string,
  ): Promise<{ updated: number }> {
    const [conv] = await this.db
      .select()
      .from(conversation)
      .where(eq(conversation.id, conversationId))
      .limit(1);

    if (!conv) {
      throw new NotFoundException('Conversation not found');
    }

    // Verify user is the client or the practitioner who owns this conversation
    const isClient = conv.clientId === userId;
    if (!isClient) {
      const practitionerRecord = await this.getPractitionerByUserId(userId);
      if (practitionerRecord?.id !== conv.practitionerId) {
        throw new UnauthorizedException('User not authorized for this conversation');
      }
    }

    // Mark the other party's messages as read. When the client views, the
    // messages to mark belong to the practitioner (by user id). When the
    // practitioner views, they belong to the client.
    let senderFilter: string;
    if (isClient) {
      const practitionerUserId = await this.getPractitionerUserIdByProfileId(
        conv.practitionerId,
      );
      if (!practitionerUserId) {
        return { updated: 0 };
      }
      senderFilter = practitionerUserId;
    } else {
      senderFilter = conv.clientId;
    }

    const result = await this.db
      .update(message)
      .set({ readAt: new Date() })
      .where(
        and(
          eq(message.conversationId, conversationId),
          eq(message.senderId, senderFilter),
        ),
      );

    return { updated: result.rowCount ?? 0 };
  }

  async closeConversation(
    practitionerUserId: string,
    conversationId: string,
  ): Promise<void> {
    const [conv] = await this.db
      .select()
      .from(conversation)
      .where(eq(conversation.id, conversationId))
      .limit(1);

    if (!conv) {
      throw new NotFoundException('Conversation not found');
    }

    // Verify the practitioner's profile owns this conversation
    const practitionerRecord = await this.getPractitionerByUserId(practitionerUserId);
    if (!practitionerRecord || conv.practitionerId !== practitionerRecord.id) {
      throw new UnauthorizedException('Practitioner not authorized for this conversation');
    }

    // Check if already closed
    if (conv.closedAt) {
      throw new ConflictException('Conversation already closed');
    }

    await this.db
      .update(conversation)
      .set({ closedAt: new Date() })
      .where(eq(conversation.id, conversationId));

    // Notify client
    await this.notificationsService.send({
      userId: conv.clientId,
      type: 'new_message',
      resourceType: 'conversation',
      resourceId: conversationId,
    });
  }

  async reopenConversation(
    practitionerUserId: string,
    conversationId: string,
  ): Promise<void> {
    const [conv] = await this.db
      .select()
      .from(conversation)
      .where(eq(conversation.id, conversationId))
      .limit(1);

    if (!conv) {
      throw new NotFoundException('Conversation not found');
    }

    const practitionerRecord = await this.getPractitionerByUserId(practitionerUserId);
    if (!practitionerRecord || conv.practitionerId !== practitionerRecord.id) {
      throw new UnauthorizedException('Practitioner not authorized for this conversation');
    }

    if (!conv.closedAt) {
      throw new ConflictException('Conversation is not closed');
    }

    await this.db
      .update(conversation)
      .set({ closedAt: null })
      .where(eq(conversation.id, conversationId));

    // Notify client
    await this.notificationsService.send({
      userId: conv.clientId,
      type: 'new_message',
      resourceType: 'conversation',
      resourceId: conversationId,
    });
  }

  async getPresignedUploadUrl(
    objectKey: string,
    contentType: string,
    sizeBytes: number,
  ): Promise<{ uploadUrl: string; headers: Record<string, string>; expiresAt: Date }> {
    return this.getFileStorage().getPresignedUploadUrl(objectKey, contentType, sizeBytes);
  }

  async getPresignedDownloadUrl(objectKey: string): Promise<{ downloadUrl: string; expiresAt: Date }> {
    return this.getFileStorage().getPresignedDownloadUrl(objectKey);
  }

  async objectExists(objectKey: string): Promise<boolean> {
    return this.getFileStorage().objectExists(objectKey);
  }

  async deleteAttachment(objectKey: string): Promise<void> {
    await this.getFileStorage().deleteObject(objectKey);
  }

  private getExtensionFromContentType(contentType: string): string {
    const map: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'application/pdf': 'pdf',
      'audio/ogg': 'ogg',
      'audio/opus': 'opus',
    };
    return map[contentType] ?? 'bin';
  }

  // Build the deterministic storage key for a new attachment in a conversation.
  buildAttachmentObjectKey(conversationId: string, contentType: string): string {
    return `chat/${conversationId}/${randomUUID()}.${this.getExtensionFromContentType(contentType)}`;
  }
}