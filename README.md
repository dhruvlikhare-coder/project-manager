# Project Management System (PMS)

We built this web application for our software engineering project to manage academic projects, tasks, deliverable files, reviews, and progress reports across four roles: Admin, Professor, TA, and Student.

## Stack

- Backend: FastAPI (Python 3.11+), Beanie ODM, MongoDB
- Auth: JWT (`python-jose`), bcrypt (`passlib`)
- Frontend: React 18, Vite, React Router, Axios, plain CSS
- Reports: `csv` and `reportlab` (PDF)
- Tests: `pytest`

## Setup

### 1. MongoDB

Make sure MongoDB is running locally on `mongodb://localhost:27017` (or update `MONGODB_URL` in `.env`).

### 2. Backend

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
```

Environment variables in `backend/.env`:

- `MONGODB_URL` (default `mongodb://localhost:27017`)
- `DATABASE_NAME` (default `pms`)
- `SECRET_KEY` (JWT signing secret)
- `ACCESS_TOKEN_EXPIRE_MINUTES` (default `60`)
- `MAX_FILE_SIZE_MB` (default `10`)
- `UPLOAD_DIR` (default `uploads`)

Run the backend server:

```bash
uvicorn app.main:app --reload
```

Swagger docs are available at `http://localhost:8000/docs`.

### 3. Seed Data

From the project root:

```bash
python seed.py
```

Test logins created by `seed.py`:

- Admin: `admin@pms.edu` / `admin123`
- Professor: `prof@pms.edu` / `prof123`
- TA: `ta@pms.edu` / `ta123`
- Student 1: `ananya@pms.edu` / `student123`
- Student 2: `kabir@pms.edu` / `student123`
- Student 3: `sneha@pms.edu` / `student123`

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### 5. Tests

```bash
cd backend
pytest
```

## Folder Overview

- `backend/app/models/` - Beanie documents (`user`, `project`, `task`, `comment`, `deliverable`, `notification`)
- `backend/app/schemas/` - Pydantic request and response schemas
- `backend/app/routers/` - FastAPI route handlers (`auth`, `projects`, `tasks`, `comments`, `files`, `reports`, `users`, `notifications`)
- `backend/app/services/` - Progress recalculation and CSV/PDF report generation
- `backend/app/core/` - JWT security helpers and role-check dependencies
- `backend/tests/` - Pytest unit and API tests
- `frontend/src/` - React pages, components, auth context, Axios client, and CSS
- `seed.py` - Database seed script with sample projects, tasks, and users
