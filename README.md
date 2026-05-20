# NetAI — AI Video Generator

NetAI is a full-stack AI video generation platform inspired by Hailuo AI. Users enter a text prompt and the system generates a complete video experience including an AI-written script, scene breakdown, narration, and an interactive visual preview.

## Key Technologies

- **Framework**: TanStack Start (React, file-based routing, SSR)
- **Styling**: Tailwind CSS v4 + custom CSS variables (dark theme)
- **Database**: Netlify Database (managed Postgres) with Drizzle ORM
- **AI**: Anthropic Claude (via Netlify AI Gateway) for script generation
- **Platform**: Netlify (serverless functions, AI Gateway, Database)

## Features

- **Prompt to Script**: AI generates a full story script with scene breakdown using Claude
- **Scene Visuals**: Mood-based gradient visuals per scene (ready for real image generation)
- **Interactive Preview**: Browser-based scene slideshow player
- **Style & Duration Selection**: Cinematic, Anime, Documentary, Ad styles; 30s–10min
- **Job Queue**: Persistent job state in Postgres with polling-based progress tracking
- **Script Download**: Export full narration and scene breakdown as text

## Running Locally

```bash
npm install
netlify dev
```

The app runs at `http://localhost:8888`. Netlify Dev emulates the database and AI Gateway locally.

## Environment

The Netlify AI Gateway automatically injects `ANTHROPIC_API_KEY` — no manual API key setup is needed after the first production deploy.

## Architecture

```
src/routes/
  index.tsx              — Home page (prompt input)
  processing.$jobId.tsx  — Processing status page (polls API)
  result.$jobId.tsx      — Result page (video preview + download)
  api.generate.ts        — POST /api/generate
  api.status.$jobId.ts   — GET /api/status/:jobId
  api.result.$jobId.ts   — GET /api/result/:jobId
src/lib/
  ai-pipeline.ts         — Script generation + stage advancement logic
db/
  schema.ts              — Drizzle schema (video_jobs table)
  index.ts               — Database client
```
