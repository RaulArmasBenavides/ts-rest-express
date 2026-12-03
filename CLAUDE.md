# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

TestsOnline: an app for taking and grading online tests. This folder is the **backend** (Express 5 + Sequelize/MySQL + JWT). The Vue frontend is in the sibling folder `../frontend` and calls this API at `VITE_API_URL` (default `http://localhost:5000/api/v1`).

Roles: `student` takes tests and sees its own results; `teacher` creates and deletes its own tests and sees correct answers.

## Commands

- Install: `npm install`
- Compile: `npm run build` (runs `tsc` into `dist/`)
- Typecheck only: `npm run typecheck`
- Run: `npm start` (runs `node dist/index.js`). There is no ts-node setup, so **build first**. The README suggests `nodemon dist/index.js` for watching.
- Tests: none yet (the `test` script is a placeholder that exits with an error).
- Lint: `npx tslint -c tslint.json "src/**/*.ts"` (no npm script).

## Configuration

- `index.ts` loads `.env` via `import 'dotenv/config'` as its **first** import. Config is read at module-evaluation time, so keep that import first.
- Variables (see `.env-template.txt`): `PORT` (default 8000 in code), `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` (defaults in `src/infrastructure/data/db/connection.ts` match the old hardcoded values), `JWT_SECRET` (required for login), `CORS_ORIGINS` (comma-separated, default `http://localhost:5173`).
- On startup `Server.dbConnection()` runs `sequelize.authenticate()` and then `sequelize.sync()`. `sync()` creates missing tables only; it does not alter existing ones. If a column changes, drop the table in development or migrate by hand.
- No MySQL is installed on the dev machine that was used to write this code, so runtime behavior was only checked by typecheck/build, not by hitting the database.

## Architecture

Layers under `src/`:

- `infrastructure/data/models/`: Sequelize v6 class models (`User` -> table `app_users`, `Test` -> `app_tests`, `Question`, `Option`, `Attempt`). Relations live in `models/associations.ts`, which `models/index.ts` imports. `Server.ts` imports `models/index.ts` so the models are registered before `sync()`. Keep tables prefixed `app_` because the same database has older tables (`product`, `Users`).
- `application/services/`: business logic and DB access for the new features. `auth.service.ts` hashes passwords with bcryptjs and signs JWTs (`{ id, role }`, 8h). `test.service.ts` has the test rules and grading.
- `application/errors/CustomError.ts`: throw `CustomError.badRequest/unauthorized/forbidden/notFound/internalServer(msg)`. The error middleware turns it into `{ error: msg }` with the status code. Other errors become 500 `{ error: 'Internal server error' }`.
- `presentation/middleware/auth.middleware.ts`: `requireAuth` reads `Authorization: Bearer <jwt>` and sets `req.user`. `requireRole('teacher')` checks the role. The `Express.Request.user` type is declared in this file.
- `presentation/routes/v1/`: routers. Mounted in `routes/v1/index.ts`:
  - `/api/v1/auth`: `POST /register`, `POST /login` (both return `{ token, user }`), `GET /me`.
  - `/api/v1/tests` (all require auth): `GET /`, `POST /` (teacher), `GET /attempts/mine`, `GET /:id`, `DELETE /:id` (teacher, owner only), `POST /:id/attempts` (submit answers as `{ answers: { [questionId]: optionId } }`).
  - Older `admin` (`/usuario`) and `producto` routers are still mounted. They were not written for this app and may be stale.

**Grading happens on the server.** `submitAttempt` loads the test with correct options, counts matches, stores an `Attempt` row, and returns `{ attemptId, score, total, review }`. The client never sends a score. `getTest` omits `isCorrect` unless the requester is the owning teacher. Keep it that way when adding endpoints.

**Error middleware order:** `Server.setRoutes()` mounts the routers and then `errorMiddleware`. Do not move the error handler back into `middlewares()`, because Express only runs error handlers that come after the failing route.

**Realtime (Socket.IO), not wired:** `presentation/ws/` has handlers, a JWT handshake check, and `SocketIOService`, but `Server.listen()` never calls `initSocketIO()`. Nothing in the test flow depends on it.

## Known rough edges

- The legacy `admin` user module (`user.sequelize.repository.ts`, `user.mapper.ts`, `domain/entities/user.entity.ts`) predates the new `User` model. Its mapper expects a `role` array, and its `toPersistence` references `img`. Do not build on it; new user code should go through `auth.service.ts`.
- Comments and some messages are in Spanish. Keep user-facing API messages in Spanish to match the frontend.
- `dist/` is gitignored and may be stale. Rebuild before running.
