# Frontend — Resume & Job Matching Tools

This is the React + Vite frontend for the Resume & Job Matching Tools project. It contains UI components, pages, and services that communicate with the Django backend API.

## What you'll find here

- Production-ready React components and pages under `src/components` and `src/pages`
- API service clients in `src/services` (see `api_new.js` and `api.js`)
- Tools for resume building, cover letters, LinkedIn optimization, interview practice, and job matching

## Prerequisites

- Node.js 18+ and npm (or yarn)

## Local development

Install dependencies and run the dev server:

```bash
cd frontend
npm install
npm run dev
```

Open the URL shown by Vite (usually `http://localhost:5173`). The frontend expects the backend API to be available; by default the API base URL is configured in `src/services/api_new.js`.

## Build for production

```bash
cd frontend
npm run build
```

The production build will be output to the `dist/` folder.

## Linting & formatting

This project includes ESLint config. Run:

```bash
npm run lint
```

## Notes for developers

- Component entrypoints: `src/main.jsx` and `src/App.jsx`.
- Key pages are in `src/pages/` (e.g., `AIResumeBuilder.jsx`, `JobMatch.jsx`).
- For API changes, update serializers and views in the Django `backend/api` app and coordinate with `src/services`.

If you want, I can also add a short troubleshooting or environment section with exact env vars and example `.env` entries.
