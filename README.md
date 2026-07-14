# CV Filter — Agentic AI CV Screening (Starter Template)

A starter scaffold for an agentic AI application that ingests CVs from email,
extracts + evaluates them against job criteria using an LLM pipeline, and
displays results in a web dashboard.

This is a **working skeleton**, not a finished product: the pieces are wired
together and run end-to-end locally via Docker Compose. This template is
scoped to local development — no cloud/Kubernetes deployment files are
included yet. Once the pipeline behaves the way you want locally, add a
deploy target (see "Next steps").

## Project layout

```
cv-filter/
├── apps/
│   ├── api/        FastAPI backend (REST API, DB models)
│   ├── worker/      Celery worker (email polling, extraction, evaluation)
│   └── web/         React + TypeScript dashboard
├── packages/
│   └── agent_core/  Shared agent pipeline: extract -> evaluate -> decide
├── infra/
│   └── docker/      Dockerfiles for each service
├── tests/           Pytest unit tests (decision logic, schema validation)
├── .github/workflows/ci.yml   CI pipeline (lint, test, build-check images)
└── docker-compose.yml         Local dev environment (Postgres, Redis, MinIO,
                                 API, worker, web)
```

## Quick start (local dev)

1. **Copy env file and fill in secrets**
   ```bash
   cp .env.example .env
   # edit .env: GROQ_API_KEY, IMAP_HOST/USER/PASSWORD, etc.
   ```
   Get a free Groq API key (no credit card) at
   [console.groq.com/keys](https://console.groq.com/keys).

2. **Start everything**
   ```bash
   docker compose up --build
   ```
   This starts: Postgres, Redis, MinIO (S3-compatible storage), the FastAPI
   API (http://localhost:8000), the Celery worker, and the React dashboard
   (http://localhost:5173).

3. **Create the database tables** (first run only)
   ```bash
   docker compose exec api python -m apps.api.init_db
   ```

4. **Create a job criteria set** via the API or dashboard's Criteria page,
   then drop a sample PDF/DOCX CV as an email attachment (or use
   `scripts/seed_sample_cv.py`, if you add one) to see it flow through the
   pipeline.

## Running tests

```bash
pip install -r requirements.txt -r requirements-dev.txt
pytest tests/
```

## What's implemented vs. stubbed

| Area | Status |
|---|---|
| Email ingestion (IMAP) | Implemented, polling-based |
| CV text extraction (PDF/DOCX) | Implemented |
| LLM structured extraction | Implemented (calls Groq's `llama-3.3-70b-versatile` by default, free tier) |
| LLM evaluation against criteria | Implemented (same Groq model) |
| Deterministic decision layer | Implemented |
| REST API (candidates, criteria) | Implemented |
| React dashboard | Implemented (list, detail, criteria manager) |
| Auth on dashboard/API | **Stubbed** — add before deploying anywhere reachable |
| DB migrations (Alembic) | **Not included** — `init_db.py` uses `create_all` for the starter; swap in Alembic for production |
| Gmail push notifications / webhook ingestion | Not included — IMAP polling only |
| CI | GitHub Actions workflow included (lint + test + Docker build check, no push/deploy) |
| Cloud/Kubernetes deployment | **Not included** — out of scope for this local-first template |

## Next steps

- Get the pipeline working end-to-end locally first: real IMAP inbox, real
  criteria, a handful of real (or sample) CVs, and sanity-check the scores.
- Add Alembic migrations before your schema needs to evolve safely.
- Add auth (e.g. session-based login for recruiters) to the API and dashboard.
- Replace polling with Gmail API push notifications for lower latency.
- Add the golden-file regression tests described in the build guide to catch
  prompt drift on extraction/evaluation.
- When you're ready to deploy: push images to a registry from CI (extend
  `docker-build-check` in `.github/workflows/ci.yml`), and add a deploy
  target — Kubernetes manifests, ECS task defs, a single VPS with Compose,
  or a PaaS like Render/Fly.io all work fine here since the app is already
  containerized.
