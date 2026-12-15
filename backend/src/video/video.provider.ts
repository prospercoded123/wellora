/**
 * Video Provider abstraction layer
 * Provides a common interface for video provider operations
 */

export interface VideoRoomCredentials {
  roomName: string;
  clientToken: string;
  practitionerToken?: string;
  expiresAt?: Date;
}

export interface CreateRoomOptions {
  bookingId: string;
  durationMinutes: number;
  clientId: string;
  practitionerUserId: string;
}

export interface RecordAttendanceOptions {
  roomId: string;
  providerEventId: string;
  participantRole: 'client' | 'practitioner';
  eventType: 'joined' | 'left';
  occurredAt: Date;
}

export interface VideoProvider {
  /**
   * Create a video room for a session
   * Returns room name and access tokens for both participants
   */
  createRoom(options: CreateRoomOptions): Promise<VideoRoomCredentials>;

  /**
   * Generate an access token for a participant
   */
  generateToken(
    roomName: string,
    userId: string,
    role: 'client' | 'practitioner',
  ): Promise<string>;

  /**
   * Check if a room exists and is accessible
   */
  checkRoomStatus(
    roomName: string,
  ): Promise<{ exists: boolean; status: string }>;

  /**
   * Get room expiration time
   */
  getRoomExpiry(roomName: string): Promise<Date | null>;

  /**
   * Record attendance event (joined/left) for a session
   */
  recordAttendance(options: RecordAttendanceOptions): Promise<void>;

  /**
   * Health check for the video provider service
   */
  healthCheck(): Promise<boolean>;
}
