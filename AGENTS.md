# Agent instructions

1. Never guess object shapes or properties (for example, defaulting with `??` or `||` to paper over uncertainty). Check the source of truth first: the backend, data layer or schema where the object is defined (Drizzle schemas in `backend/src/**/*.schema.ts`).

2. I prefer pnpm, but this repo currently uses npm lockfiles in `backend/` and `frontend/`. Keep npm there and don't convert lockfiles unless I ask.

3. Don't edit migration files in `backend/drizzle/` by hand. Generate them with `npm run db:generate` and apply them with `npm run db:migrate` (both run from `backend/`). Never run migrations unless I explicitly say so.

4. I love reusable, modular code. Make utilities reusable and avoid duplication.

5. Write clean, maintainable code with high cohesion and low coupling between modules.

6. Keep prompts for AI models concise and specific. Keep your responses to me concise too, unless I clearly want depth.

7. You don't have to run tests for every change. Run them only when a major feature is implemented; fixes aren't major features, and you can run just the tests that apply.

8. Write user-facing copy (UI labels, errors, consent text, marketing, emails, policy pages) in short, plain language; never use em dashes. Design copy lives in `docs/design/copy/`. Use the [wellora-language](.agents/skills/wellora-language/SKILL.md) skill with the `humanizer` skill whenever writing or editing user-facing copy.

9. Use the `verify-app` skill when choosing, generating or running tests.

10. When verification needs login, reuse a valid session first; otherwise read the credentials for the required role (`client`, `practitioner` or `admin`) from `playwright/auth.json`. Never commit or print credentials. This file holds login credentials, not Playwright storage state.

11. Use `debug-app` for debugging: read the relevant code and recent logs, fix the root cause, then verify. Backend logs come from the NestJS console output of `npm run start:dev` in `backend/`. TODO: no persisted log file yet. Fix only clearly related incidental issues.

12. Never push to or switch to `main` unless I explicitly say so.

13. Don't compare conditions against literal strings. Reuse an existing shared constant or enum; if none exists, declare the value once in an appropriate shared module and import it wherever it's needed. For example, compare against an exported role constant instead of `'admin'`.
