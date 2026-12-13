# SpotiHost

Self-hosted Spotify analytics. One Docker image (FastAPI serves built React SPA) + Postgres 15.

## Rules
- Never commit/push/tag. Suggest short commit message, e.g. `fix: include listen_id in /listens/recent`.
- No Claude co-author or AI attribution anywhere. Strictly forbidden.
- No or minimal code comments. Never mention Claude/AI.
- Upgrades first: every change must work when upgrading an existing install from any older release, with real data.
  - Schema/setting changes → new Alembic migration (runs on startup). Never edit old migrations.
  - Backfill defaults, no data loss, tolerate missing setting rows.
  - New env vars optional with defaults. Keep volumes, paths, ports stable.

## Stack
- Backend `backend/app/`: Python 3.12, FastAPI, SQLAlchemy 2, Alembic, APScheduler.
- Frontend `frontend/src/`: React 19, TS, Vite, Recharts, Bootstrap, SCSS modules.
- Release: tag `vX.Y.Z` → GH Action → DockerHub `nilsgenge/spotihost`.

## Dev
- `docker compose -f docker-compose.yml -f docker-compose.dev.yml up` (backend :8000, frontend :3001)
- Frontend checks: `npm run lint`, `npm run build`
- No tests.
