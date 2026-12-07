# Docker & Production Deployment Guide

## Container Topology (`docker-compose.yml`)
1. `db` (`postgres:16-alpine`): Primary relational store with healthcheck.
2. `redis` (`redis:7-alpine`): Broker and result backend for Celery background tasks.
3. `backend` (Django + Gunicorn): Runs migrations, `seed_platform`, and serves `/api/*` on port `8000`.
4. `celery`: Executes asynchronous ML/ETL tasks when `CELERY_TASK_ALWAYS_EAGER=False`.
5. `frontend` (React + Vite -> Nginx): Serves static production bundle and reverse-proxies `/api/` to `backend:8000`.

## Running the Stack
```bash
docker compose up --build -d
```
Access the web application at `http://localhost:8080`.
