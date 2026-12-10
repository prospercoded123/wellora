import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { DRIZZLE_DATABASE } from '../database/database.constants';
import type { databaseSchema } from '../database/database.schema';
import { user } from './auth.schema';
import { FirebaseAdminService } from './firebase-admin.service';
import { RateLimitService } from './rate-limit.service';

export type AuthRole = 'client' | 'practitioner' | 'admin';

export interface AuthSession {
  user: {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    role: AuthRole;
    preferredLanguage: string;
  };
  session: {
    id: string;
    expiresAt: Date;
  };
}

export interface CreateProfileInput {
  name: string;
  preferredLanguage?: string;
  ageConfirmed: true;
  termsAcceptedAt: string;
  termsVersion: string;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(DRIZZLE_DATABASE)
    private readonly db: NodePgDatabase<typeof databaseSchema>,
    private readonly firebaseAdmin: FirebaseAdminService,
    private readonly rateLimitService: RateLimitService,
  ) {}

  async createProfile(
    authorizationHeader: string | undefined,
    input: CreateProfileInput,
  ): Promise<AuthSession> {
    const identity = await this.verifyAuthorizationHeader(authorizationHeader);
    await this.rateLimitService.checkUser(identity.uid);
    const email = normalizeEmail(identity.email);
    if (!email) {
      throw new UnauthorizedException({
        error: {
          code: 'FIREBASE_EMAIL_REQUIRED',
          message: 'A Firebase account with an email address is required',
        },
      });
    }
    if (identity.email_verified !== true) {
      throw new ForbiddenException({
        error: {
          code: 'FIREBASE_EMAIL_NOT_VERIFIED',
          message: 'Verify your Firebase email before creating a profile',
        },
      });
    }

    const [profileByUid] = await this.db
      .select()
      .from(user)
      .where(eq(user.firebaseUid, identity.uid))
      .limit(1);
    const [profileByEmail] = await this.db
      .select()
      .from(user)
      .where(eq(user.email, email))
      .limit(1);

    if (
      profileByUid &&
      profileByEmail &&
      profileByUid.id !== profileByEmail.id
    ) {
      throw new ConflictException(
        'The Firebase account conflicts with an existing profile',
      );
    }

    const existing = profileByUid ?? profileByEmail;
    if (existing?.firebaseUid && existing.firebaseUid !== identity.uid) {
      throw new ConflictException(
        'This email is already linked to another Firebase account',
      );
    }
    if (existing?.status === 'deletion_pending') {
      throw new ConflictException(
        'This account deletion is still being processed',
      );
    }
    if (existing && existing.status !== 'active') {
      throw new ForbiddenException({
        error: {
          code: 'ACCOUNT_UNAVAILABLE',
          message: 'This account cannot be used',
        },
      });
    }

    const profileValues = {
      firebaseUid: identity.uid,
      name: input.name.trim(),
      email,
      emailVerified: true,
      status: 'active' as const,
      preferredLanguage:
        input.preferredLanguage ?? existing?.preferredLanguage ?? 'English',
      ageConfirmed: true,
      termsAcceptedAt: new Date(input.termsAcceptedAt),
      termsVersion: input.termsVersion,
      updatedAt: new Date(),
    };

    let profile: typeof user.$inferSelect;
    if (existing) {
      const [updated] = await this.db
        .update(user)
        .set(profileValues)
        .where(eq(user.id, existing.id))
        .returning();
      profile = updated;
    } else {
      const [created] = await this.db
        .insert(user)
        .values({
          id: randomUUID(),
          ...profileValues,
        })
        .returning();
      profile = created;
    }

    return toAuthSession(profile, identity.uid, identity.exp);
  }

  async getSession(authorizationHeader?: string): Promise<AuthSession | null> {
    const idToken = readBearerToken(authorizationHeader);
    if (!idToken) {
      return null;
    }

    const identity = await this.firebaseAdmin.verifyIdToken(idToken);
    await this.rateLimitService.checkUser(identity.uid);
    const email = normalizeEmail(identity.email);
    if (!email || identity.email_verified !== true) {
      return null;
    }

    const [profileByUid] = await this.db
      .select()
      .from(user)
      .where(eq(user.firebaseUid, identity.uid))
      .limit(1);

    if (profileByUid && profileByUid.status !== 'active') {
      return null;
    }

    let profile = profileByUid;
    if (!profile) {
      const [profileByEmail] = await this.db
        .select()
        .from(user)
        .where(eq(user.email, email))
        .limit(1);
      if (!profileByEmail) {
        return null;
      }
      if (profileByEmail.status !== 'active') {
        return null;
      }
      if (profileByEmail.firebaseUid) {
        throw new ConflictException(
          'This email is already linked to another Firebase account',
        );
      }

      const [linkedProfile] = await this.db
        .update(user)
        .set({
          firebaseUid: identity.uid,
          emailVerified: true,
          updatedAt: new Date(),
        })
        .where(eq(user.id, profileByEmail.id))
        .returning();
      profile = linkedProfile;
    } else if (profile.email !== email || profile.emailVerified !== true) {
      const [updatedProfile] = await this.db
        .update(user)
        .set({
          email,
          emailVerified: true,
          updatedAt: new Date(),
        })
        .where(eq(user.id, profile.id))
        .returning();
      profile = updatedProfile;
    }

    return toAuthSession(profile, identity.uid, identity.exp);
  }

  private async verifyAuthorizationHeader(
    authorizationHeader: string | undefined,
  ) {
    const idToken = readBearerToken(authorizationHeader);
    if (!idToken) {
      throw new UnauthorizedException({
        error: {
          code: 'UNAUTHENTICATED',
          message: 'A Firebase ID token is required',
        },
      });
    }
    return this.firebaseAdmin.verifyIdToken(idToken);
  }
}

function readBearerToken(authorizationHeader?: string): string | undefined {
  const match = authorizationHeader?.match(/^Bearer\s+(\S+)$/i);
  return match?.[1];
}

function normalizeEmail(email: string | undefined): string | undefined {
  const normalized = email?.trim().toLowerCase();
  return normalized || undefined;
}

function toAuthSession(
  profile: typeof user.$inferSelect,
  firebaseUid: string,
  tokenExpiresAt: number,
): AuthSession {
  return {
    user: {
      id: profile.id,
      name: profile.name,
      email: profile.email,
      emailVerified: profile.emailVerified,
      role: toAuthRole(profile.role),
      preferredLanguage: profile.preferredLanguage,
    },
    session: {
      id: firebaseUid,
      expiresAt: new Date(tokenExpiresAt * 1000),
    },
  };
}

function toAuthRole(role: string): AuthRole {
  if (role === 'client' || role === 'practitioner' || role === 'admin') {
    return role;
  }
  throw new Error(`Unknown account role: ${role}`);
}
