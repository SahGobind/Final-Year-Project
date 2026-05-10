# Resume & Job Matching Tools

A collection of tools to help job seekers improve applications and match to jobs. This repository includes a Django backend API and a React + Vite frontend with AI-powered helpers for resumes, cover letters, LinkedIn optimization, interview practice, and job matching.

## Features

- Resume improvement and history
- Cover letter generation
- LinkedIn profile optimizers (headline, summary, skills)
- AI chat assistant and interview practice
- Job matching and tracking tools
- Admin dashboard for managing listings and users

## Tech stack

- Backend: Django, Django REST Framework, SQLite (dev)
- Frontend: React, Vite, JavaScript
- AI integrations: (project-specific services in `frontend/src/services`)

## Quick start (development)

Prerequisites:
- Python 3.10+ and pip
- Node.js 18+ and npm or yarn

Backend (from repo root):

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Frontend:

```bash
cd frontend
npm install
npm run dev
```

The frontend expects the backend API to be running at the URL configured in `frontend/src/services/api_new.js` or `frontend/src/services/api.js`.

## Project structure (high level)

- `backend/` — Django project and API app
- `frontend/` — Vite + React app
- `media/` — uploaded media such as profile photos

## Notes

- For production, replace SQLite with Postgres or another production-ready DB.
- Securely configure secrets and allowed hosts in `backend/backend/settings.py`.

## Contributing

Open issues or pull requests. Please add tests for backend changes and keep frontend components modular.

## License

Specify project license here.
