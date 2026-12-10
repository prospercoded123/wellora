import { Injectable, UnauthorizedException } from '@nestjs/common';
import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
} from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';

const FIREBASE_APP_NAME = 'wellora-auth';
const INVALID_TOKEN_CODES = new Set([
  'auth/argument-error',
  'auth/id-token-expired',
  'auth/id-token-revoked',
  'auth/invalid-id-token',
]);

@Injectable()
export class FirebaseAdminService {
  async verifyIdToken(idToken: string): Promise<DecodedIdToken> {
    try {
      return await getAuth(this.getFirebaseApp()).verifyIdToken(idToken);
    } catch (error) {
      if (isFirebaseAuthError(error) && INVALID_TOKEN_CODES.has(error.code)) {
        throw new UnauthorizedException({
          error: {
            code: 'INVALID_AUTH_TOKEN',
            message: 'A valid Firebase ID token is required',
          },
        });
      }
      throw error;
    }
  }

  async deleteUser(uid: string): Promise<void> {
    try {
      await getAuth(this.getFirebaseApp()).deleteUser(uid);
    } catch (error) {
      if (isFirebaseAuthError(error) && error.code === 'auth/user-not-found') {
        return;
      }
      throw error;
    }
  }

  private getFirebaseApp() {
    const projectId = process.env.FIREBASE_PROJECT_ID?.trim();
    if (!projectId) {
      throw new Error('FIREBASE_PROJECT_ID is required for Firebase auth');
    }

    const existingApp = getApps().find((app) => app.name === FIREBASE_APP_NAME);
    if (existingApp) {
      if (existingApp.options.projectId !== projectId) {
        throw new Error('Firebase app was initialized for a different project');
      }
      return existingApp;
    }

    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n');
    if (Boolean(clientEmail) !== Boolean(privateKey)) {
      throw new Error(
        'FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY must be configured together',
      );
    }

    const credential =
      clientEmail && privateKey
        ? cert({ projectId, clientEmail, privateKey })
        : applicationDefault();

    return initializeApp({ credential, projectId }, FIREBASE_APP_NAME);
  }
}

function isFirebaseAuthError(error: unknown): error is { code: string } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
  );
}
