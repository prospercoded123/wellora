import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Inject, Logger } from '@nestjs/common';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { databaseSchema } from '../database/database.schema';
import { videoRoom, attendanceEvent } from '../sessions/session.schema';
import { booking } from '../bookings/booking.schema';
import { and, eq } from 'drizzle-orm';
import type {
  VideoProvider,
  VideoRoomCredentials,
  CreateRoomOptions,
} from './video.provider';
import { randomUUID } from 'node:crypto';
import { fetchWithRetry } from './retry.util';

const DAILY_API_BASE = 'https://api.daily.co';

@Injectable()
export class DailyService implements VideoProvider {
  private readonly logger = new Logger(DailyService.name);
  private readonly dailyApiKey: string;
  private readonly dailyApiUrl: string;

  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: NodePgDatabase<typeof databaseSchema>,
  ) {
    this.dailyApiKey = process.env.DAILY_API_KEY ?? '';
    this.dailyApiUrl = process.env.DAILY_API_URL ?? DAILY_API_BASE;

    if (!this.dailyApiKey) {
      this.logger.warn(
        'DAILY_API_KEY environment variable not set. Daily.co integration may not work properly.',
      );
    }
  }

  async createRoom(options: CreateRoomOptions): Promise<VideoRoomCredentials> {
    const { bookingId, durationMinutes, clientId, practitionerUserId } =
      options;

    // Verify booking exists
    const [bookingRecord] = await this.db
      .select()
      .from(booking)
      .where(eq(booking.id, bookingId))
      .limit(1);

    if (!bookingRecord) {
      throw new NotFoundException('Booking not found');
    }

    // Check if video room already exists for this booking
    const [existingRoom] = await this.db
      .select()
      .from(videoRoom)
      .where(eq(videoRoom.bookingId, bookingId))
      .limit(1);

    if (existingRoom) {
      // Return cached room info
      const clientToken = await this.generateToken(
        existingRoom.providerRoomName,
        clientId,
        'client',
      );
      const practitionerToken = await this.generateToken(
        existingRoom.providerRoomName,
        practitionerUserId,
        'practitioner',
      );

      return {
        roomName: existingRoom.providerRoomName,
        clientToken,
        practitionerToken,
        expiresAt: existingRoom.expiresAt ?? undefined,
      };
    }

    // Generate unique room name
    const roomName = `wellora-${randomUUID()}`;
    const roomExpiresAt = new Date(
      bookingRecord.startsAt.getTime() +
        durationMinutes * 60 * 1000 +
        24 * 60 * 60 * 1000, // 24 hours after session ends
    );

    // Create room via Daily.co API
    try {
      await this.createDailyRoom(roomName, durationMinutes, roomExpiresAt);
    } catch (error) {
      this.logger.error('Failed to create Daily.co room', error);
      throw new InternalServerErrorException('Failed to create video room');
    }

    // Store video room record
    const [savedRoom] = await this.db
      .insert(videoRoom)
      .values({
        bookingId,
        providerRoomName: roomName,
        provider: 'daily',
        status: 'ready',
        expiresAt: roomExpiresAt,
      })
      .returning();

    if (!savedRoom) {
      throw new InternalServerErrorException(
        'Failed to save video room record',
      );
    }

    // Generate tokens for both participants
    const [clientToken, practitionerToken] = await Promise.all([
      this.generateToken(roomName, clientId, 'client'),
      this.generateToken(roomName, practitionerUserId, 'practitioner'),
    ]);

    return {
      roomName,
      clientToken,
      practitionerToken,
      expiresAt: roomExpiresAt,
    };
  }

  async generateToken(
    roomName: string,
    userId: string,
    role: 'client' | 'practitioner',
  ): Promise<string> {
    try {
      const response = await fetchWithRetry(
        `${this.dailyApiUrl}/1/grids/${roomName}/access_token`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.dailyApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            user_name: userId,
            is_owner: role === 'practitioner',
            permissions: {
              room: {
                name: roomName,
              },
              speak: true,
              video: true,
              screen_share: role === 'practitioner',
              private_networking: true,
            },
            expires_in: 24 * 60 * 60, // 24 hours
          }),
        },
        {
          maxAttempts: 3,
          baseDelayMs: 500,
        },
      );

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(
          error.message || `Daily.co API error: ${response.status}`,
        );
      }

      const data = await response.json();
      return data.access_token;
    } catch (error) {
      this.logger.error(
        { userId, role, roomName },
        `Failed to generate Daily.co token: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      throw error;
    }
  }

  async checkRoomStatus(
    roomName: string,
  ): Promise<{ exists: boolean; status: string }> {
    try {
      const response = await fetchWithRetry(
        `${this.dailyApiUrl}/1/rooms/${roomName}`,
        {
          headers: {
            Authorization: `Bearer ${this.dailyApiKey}`,
          },
        },
        {
          maxAttempts: 3,
          baseDelayMs: 500,
        },
      );

      if (response.status === 404) {
        return { exists: false, status: 'not_found' };
      }

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        return { exists: false, status: error.message || 'error' };
      }

      const data = await response.json();
      return {
        exists: true,
        status: data.room?.privacy || 'private',
      };
    } catch (error) {
      this.logger.error(`Failed to check room status: ${error}`);
      return { exists: false, status: 'error' };
    }
  }

  async getRoomExpiry(roomName: string): Promise<Date | null> {
    const [roomRecord] = await this.db
      .select()
      .from(videoRoom)
      .where(eq(videoRoom.providerRoomName, roomName))
      .limit(1);

    return roomRecord?.expiresAt ?? null;
  }

  private async createDailyRoom(
    roomName: string,
    durationMinutes: number,
    expiresAt: Date,
  ): Promise<void> {
    const response = await fetch(`${this.dailyApiUrl}/1/rooms`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.dailyApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: roomName,
        privacy: 'private',
        enable_screenshare: true,
        enable_chat: true,
        enable_join_screen: true,
        settings: {
          max_duration: durationMinutes,
          expire_at: Math.floor(expiresAt.getTime() / 1000),
        },
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        error.message || `Failed to create room: ${response.status}`,
      );
    }
  }

  async healthCheck(): Promise<boolean> {
    if (!this.dailyApiKey) {
      return false;
    }
    try {
      const response = await fetchWithRetry(
        `${this.dailyApiUrl}/1/rooms`,
        {
          headers: {
            Authorization: `Bearer ${this.dailyApiKey}`,
          },
        },
        { maxAttempts: 2, baseDelayMs: 500 },
      );
      return response.ok;
    } catch (error) {
      this.logger.error('Daily.co health check failed', error);
      return false;
    }
  }

  async recordAttendance(options: {
    roomId: string;
    providerEventId: string;
    participantRole: 'client' | 'practitioner';
    eventType: 'joined' | 'left';
    occurredAt: Date;
  }): Promise<void> {
    await this.db.insert(attendanceEvent).values({
      id: randomUUID(),
      roomId: options.roomId,
      providerEventId: options.providerEventId,
      participantRole: options.participantRole,
      eventType: options.eventType,
      occurredAt: options.occurredAt,
    });
  }
}
