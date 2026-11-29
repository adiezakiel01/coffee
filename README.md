# Brew Tracker

A full-stack pour-over coffee journal. Tracks beans, bags, brews, parameters, ratings and flavor tags; derives correlations and next-brew suggestions from your own history; and optionally answers questions through a local Ollama model.

## Features

### Brew logging

Log every pour-over with bean/bag selection, grind size, water temperature, coffee/water/ice amounts, bloom and total time, rating (1–10), notes, flavor tags, hot/iced, and cone/flat filter.

### Beans & bags

A bean can have multiple bags, each with its own roast date. Bags can be created explicitly or from a bean's initial roast date. Brews can be tied to a bag.

### Analytics

- Rating trend over time
- Per-bean parameter/rating correlations (requires at least 5 brews with that parameter)
- Best-brew suggestion based on the highest-rated brew
- Ratio and temperature bucket charts

### AI assistant

Runs locally via Ollama when enabled. When disabled, the page offers a "brew summary" digest you can copy or download for use in another assistant.

### Access model

**View** is public read-only. **Log** requires the owner password and issues a JWT used for write requests. Login is rate-limited.

## Tech stack

### Backend

FastAPI, async SQLAlchemy 2 + asyncpg, PostgreSQL, Alembic, Pydantic v2 / pydantic-settings, pandas, slowapi, PyJWT + bcrypt, LangChain + langchain-ollama.

### Frontend

Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Recharts, lucide-react.

### Infrastructure

Docker Compose for Postgres; GitHub Actions for backend (ruff + Alembic + pytest) and frontend (lint + build).

### Prerequisites

Python 3.11+, Node 20+, Docker.

## Running locally

### Database

```bash
docker compose up -d postgres
```

Postgres listens on host port **5433** (user `coffee`, password `coffee`, db `coffee_tracker`).

### Backend

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
# create backend/.env (see env table below)
alembic upgrade head
uvicorn app.main:app --reload
```

API on `http://localhost:8000`; interactive docs at `/docs`; status at `/status` (use `/health` only from server-side scripts, not the browser).

### Frontend

```bash
cd frontend
npm install
# create frontend/.env.local (see env table below)
npm run dev
```

App on `http://localhost:3000`. The backend CORS allowlist includes `http://localhost:3000`.

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `DATABASE_URL` | yes | — | Async SQLAlchemy URL, e.g. `postgresql+asyncpg://coffee:coffee@localhost:5433/coffee_tracker` |
| `JWT_SECRET` | for Log mode | `""` | Signs owner JWTs; empty disables login/writes (fails closed) |
| `OWNER_PASSWORD_HASH` | for Log mode | `""` | bcrypt hash of the owner password |
| `ACCESS_TOKEN_EXPIRE_DAYS` | no | `30` | JWT lifetime |
| `OLLAMA_BASE_URL` | no | `http://localhost:11434` | Local Ollama endpoint |
| `OLLAMA_MODEL` | no | `qwen2.5-coder:7b` | Model used by the assistant |
| `RESEND_API_KEY` | no | `""` | Reserved for email; not used by current features |

### Frontend (`frontend/.env.local`)

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | yes | Backend base URL, e.g. `http://localhost:8000` |
| `NEXT_PUBLIC_ASSISTANT_ENABLED` | no | `"true"` enables the local Ollama chat UI; anything else shows digest export |

### Generating the owner password hash

```bash
python -c "import bcrypt; print(bcrypt.hashpw(b'your-password', bcrypt.gensalt()).decode())"
```

Do not commit your real `.env` or password hash.

## Tests and CI

```bash
# from backend/, with the local Postgres running
docker compose exec -T postgres psql -U coffee -d postgres -c "CREATE DATABASE coffee_tracker_test;"
pytest
ruff check .
```

Frontend: `npm run lint` and `npm run build`. CI runs these automatically (`.github/workflows/backend-ci.yml`, `.github/workflows/frontend-ci.yml`).

## API overview

Read endpoints on the data routers are public; `/auth/me` requires an owner token. Writes require an owner Bearer token.

- `/auth` — `POST /auth/login`, `GET /auth/me`
- `/beans` — CRUD
- `/bags` — `POST /bags`, `PATCH/DELETE /bags/{id}`, `GET /beans/{id}/bags`
- `/brews` — CRUD
- `/brews/{brew_id}/parameters` — list/create/delete brew parameters
- `/insights` — `GET /insights/rating-trend`, `/correlation/{bean_id}`, `/suggest/{bean_id}`
- `/chat` — `POST /chat` (owner), `GET /chat/digest` (public)
- `/status` — liveness (use from browser; `/health` is a server-side alias only)

## Notes

- Analytics correlation requires at least 5 brews with the given parameter.
- The assistant requires Ollama running locally.
- The frontend shows a cold-start screen while polling `/status`.
