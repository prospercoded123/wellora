# Wellora

Wellora connects adults in Nigeria with verified psychologists and occupational therapists. This repository contains the NestJS API and supporting project documentation.

## Repository structure

```text
backend/       NestJS API, PostgreSQL schema, migrations, and Firebase Admin authentication
neon.ts        Neon project configuration
prd/           Product requirements and delivery documentation
docs/          Architecture and supporting documentation
```

## Prerequisites

- Node.js 20 or newer
- npm
- PostgreSQL or a Neon database
- A Firebase project

## Backend setup

1. Install the backend dependencies:

   ```bash
   cd backend
   npm install
   ```

2. Create the local environment file:

   ```bash
   cp .env.example .env
   ```

3. Set `DATABASE_URL` and `DATABASE_URL_UNPOOLED` to the pooled and direct PostgreSQL connection strings.

4. Configure Firebase Admin:

   - Set `FIREBASE_PROJECT_ID`.
   - Set `FIREBASE_CLIENT_EMAIL` and `FIREBASE_PRIVATE_KEY`, or
   - Set `GOOGLE_APPLICATION_CREDENTIALS` to a service-account credentials file.

5. Apply the database migrations:

   ```bash
   npm run db:migrate
   ```

6. Start the API:

   ```bash
   npm run start:dev
   ```

The API starts at `http://localhost:3000` and checks the PostgreSQL connection before it accepts requests.

## Authentication flow
Client applications sign users in with Firebase and send the Firebase ID token as a bearer token to the NestJS API.

- `POST /v1/auth/profile` creates or updates the user's Neon profile.
- `GET /v1/auth/session` returns the authenticated user's profile and role.

The Firebase project must have email/password authentication enabled. The backend verifies ID tokens with Firebase Admin and maps users to profiles in PostgreSQL.

## Database commands

Run these commands from `backend/`:

```bash
npm run db:generate
npm run db:migrate
npm run db:studio
```

## Tests

Backend unit and end-to-end tests:

```bash
cd backend
npm test
npm run test:e2e
```

## Neon configuration

The root `neon.ts` file defines the Wellora Neon project configuration:

- Object storage bucket `uploads` is private.
- New non-default branches expire after seven days.
