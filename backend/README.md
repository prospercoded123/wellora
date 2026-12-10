# Wellora API

The Wellora API is a NestJS service for authentication, Neon PostgreSQL data access, and Firebase-backed user sessions.

## Setup

```bash
npm install
cp .env.example .env
```

Update `.env` with the PostgreSQL and Firebase settings described in `.env.example`, then apply the migrations:

```bash
npm run db:migrate
```

Start the API in development mode:

```bash
npm run start:dev
```

The API runs at `http://localhost:3000` and requires a reachable `DATABASE_URL` before it starts.

## Firebase authentication

The frontend signs users in with Firebase and sends the Firebase ID token as `Authorization: Bearer <id-token>`. The API verifies the token with Firebase Admin.

Configure `FIREBASE_PROJECT_ID` and either:

- `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY`, or
- `GOOGLE_APPLICATION_CREDENTIALS` for Application Default Credentials.

The API exposes:

- `POST /v1/auth/profile` - creates or updates the user's Neon profile.
- `GET /v1/auth/session` - returns the authenticated profile and role.

## Database commands

```bash
npm run db:generate
npm run db:migrate
npm run db:studio
```

## Tests

See [TESTING.md](./TESTING.md) for focused, unit, end-to-end, watch-mode, and coverage commands.

```bash
npm test
npm run test:e2e
npm run test:cov
```
