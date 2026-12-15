import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { FirebaseAdminService } from '../auth/firebase-admin.service';
import { MessagingService } from '../sessions/messaging.service';

interface SocketAuth {
  userId: string;
  role?: 'client' | 'practitioner' | 'admin';
}

interface ChatMessageBody {
  conversationId: string;
  clientMessageId: string;
  body?: string;
  attachment?: {
    contentType: string;
    sizeBytes: number;
    durationMs?: number;
    objectKey?: string;
  };
}

interface ChatClientMessage {
  messageId: string;
  conversationId: string;
  clientMessageId: string;
  body?: string;
  attachments?: Array<{
    id: string;
    messageId: string;
    contentType: string;
    sizeBytes: number;
    durationMs: number | null;
    objectKey: string;
  }>;
  senderId: string;
  createdAt: Date;
}

@WebSocketGateway({
  namespace: 'chat',
  transports: ['websocket', 'polling'],
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly socketsByConversation = new Map<string, Set<string>>();

  constructor(
    private readonly firebaseAdminService: FirebaseAdminService,
    private readonly messagingService: MessagingService,
  ) {}

  async handleConnection(client: Socket, ...args: any[]) {
    const token = client.handshake.auth.token as string;

    if (!token) {
      client.disconnect(true);
      return;
    }

    try {
      const decoded = await this.firebaseAdminService.verifyIdToken(token);
      const socketData: SocketAuth = {
        userId: decoded.uid,
        role: decoded.role as 'client' | 'practitioner' | 'admin' | undefined,
      };
      (client.data as SocketAuth) = socketData;
    } catch (error) {
      client.disconnect(true);
      return;
    }
  }

  handleDisconnect(client: Socket) {
    const socketData = client.data as SocketAuth | undefined;
    if (socketData) {
      // Remove from all conversations
      for (const [convId, socketSet] of this.socketsByConversation) {
        socketSet.delete(client.id);
        if (socketSet.size === 0) {
          this.socketsByConversation.delete(convId);
        }
      }
    }
  }

  @SubscribeMessage('join_conversation')
  async handleJoinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const socketData = client.data as SocketAuth;
    if (!socketData) {
      return { error: 'Unauthorized' };
    }

    // Verify user is a participant in this conversation
    try {
      const conv = await this.messagingService.getConversationByParticipant(
        data.conversationId,
        socketData.userId,
      );

      // Join the conversation room
      const room = `conversation:${data.conversationId}`;
      client.join(room);
      (client.data as any).conversationId = data.conversationId;

      // Track socket in conversation
      if (!this.socketsByConversation.has(data.conversationId)) {
        this.socketsByConversation.set(data.conversationId, new Set());
      }
      this.socketsByConversation.get(data.conversationId)?.add(client.id);

      return { success: true };
    } catch (error) {
      return { error: 'Unauthorized for this conversation' };
    }
  }

  @SubscribeMessage('leave_conversation')
  async handleLeaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const room = `conversation:${data.conversationId}`;
    client.leave(room);

    // Remove from tracking
    const socketSet = this.socketsByConversation.get(data.conversationId);
    if (socketSet) {
      socketSet.delete(client.id);
      if (socketSet.size === 0) {
        this.socketsByConversation.delete(data.conversationId);
      }
    }

    return { success: true };
  }

  @SubscribeMessage('send_message')
  async handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: ChatMessageBody,
  ) {
    const socketData = client.data as SocketAuth;
    if (!socketData) {
      return { error: 'Unauthorized' };
    }

    try {
      const result = await this.messagingService.sendMessage(socketData.userId, body);

      // Emit to sender
      const chatMessage: ChatClientMessage = {
        messageId: result.id,
        conversationId: body.conversationId,
        clientMessageId: body.clientMessageId,
        body: body.body,
        attachments: result.attachments
          ? [
              {
                id: result.attachments[0].id,
                messageId: result.id,
                contentType: result.attachments[0].contentType,
                sizeBytes: result.attachments[0].sizeBytes,
                durationMs: result.attachments[0].durationMs,
                objectKey: result.attachments[0].key,
              },
            ]
          : undefined,
        senderId: socketData.userId,
        createdAt: new Date(),
      };

      // Broadcast to conversation room (excluding sender)
      const room = `conversation:${body.conversationId}`;
      client.to(room).emit('message_received', chatMessage);

      return { success: true, messageId: result.id };
    } catch (error: any) {
      return { error: error.message ?? 'Failed to send message' };
    }
  }

  @SubscribeMessage('get_messages')
  async handleGetMessages(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string; limit?: number; offset?: number },
  ) {
    const socketData = client.data as SocketAuth;
    if (!socketData) {
      return { error: 'Unauthorized' };
    }

    try {
      const result = await this.messagingService.getMessages(data.conversationId, {
        limit: data.limit ?? 50,
        offset: data.offset ?? 0,
      });

      return { messages: result.messages, hasMore: result.hasMore };
    } catch (error: any) {
      return { error: error.message ?? 'Failed to get messages' };
    }
  }

  @SubscribeMessage('mark_read')
  async handleMarkRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ) {
    const socketData = client.data as SocketAuth;
    if (!socketData) {
      return { error: 'Unauthorized' };
    }

    try {
      await this.messagingService.markMessagesRead(socketData.userId, data.conversationId);
      return { success: true };
    } catch (error: any) {
      return { error: error.message ?? 'Failed to mark messages read' };
    }
  }
}