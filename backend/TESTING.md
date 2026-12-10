# Running backend tests

Run these commands from the `backend/` directory. Install dependencies first with `npm install` if needed.

## Run the role guard test

```bash
npm test -- --runInBand src/auth/roles.guard.spec.ts
```

Run all authentication tests:

```bash
npm test -- --runInBand src/auth
```

## Run the test suites

Run all unit tests:

```bash
npm test
```

Run the end-to-end tests:

```bash
npm run test:e2e
```

Run unit tests in watch mode:

```bash
npm run test:watch
```

Run unit tests with coverage:

```bash
npm run test:cov
```

Build the backend:

```bash
npm run build
```
