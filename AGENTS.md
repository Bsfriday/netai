# NetAI — Agent Reference

## Project Overview

NetAI is a full-stack AI video generation app built on TanStack Start + Netlify. Users submit a text prompt; the system generates a complete video script with scenes using Claude AI, then simulates visual generation and video rendering via a polling-based job queue backed by Netlify Database.

## Architecture

### Framework
- **TanStack Start** with React, file-based routing, server-side rendering
- Routes in `src/routes/` are auto-discovered by the Vite plugin
- API routes use `createFileRoute` with a `server.handlers` object
- Client pages use React with standard hooks

### Database
- **Netlify Database** (managed Postgres) via `@netlify/database` + Drizzle ORM (`@beta`)
- Schema: `db/schema.ts`, client: `db/index.ts`
- Migrations: `netlify/database/migrations/` (auto-applied on deploy)
- **Never** use `drizzle-kit migrate` or push directly — migrations apply automatically

### AI Pipeline (`src/lib/ai-pipeline.ts`)
- `initiateProcessing()` — called fire-and-forget after job creation; runs Claude script generation then advances DB state
- `advanceJobStage()` — called on each status poll; advances time-based mock stages (visuals, voiceover, rendering)
- Stages: `generating_script` → `generating_visuals` → `generating_voiceover` → `rendering_video` → `complete`
- Real AI: script generation with `claude-haiku-4-5` (fast, cost-effective)
- Mocked: image generation (gradient placeholders), voiceover, FFmpeg rendering

### Key Directories
```
src/routes/         — All pages and API endpoints
src/lib/            — Shared server-side logic
db/                 — Drizzle schema and client
netlify/database/migrations/  — SQL migrations (don't edit applied ones)
public/             — Static assets
```

## Coding Conventions

- TypeScript throughout; `.js` extensions in relative imports (ES module requirement)
- API routes: `createFileRoute('/api/...')({ server: { handlers: { GET/POST: ... } } })`
- Page routes: `createFileRoute('/path')({ component: MyComponent })`
- Dynamic params use `$` prefix in filenames: `processing.$jobId.tsx`
- CSS variables defined in `src/styles.css` (`:root`), Tailwind v4 for utilities
- Dark theme enforced globally via CSS variables (`--bg-primary`, `--accent`, etc.)

## Non-Obvious Decisions

- **Fire-and-forget processing**: `initiateProcessing()` runs async without awaiting in the route handler. Serverless functions can't maintain long connections, so Claude script generation happens inside the async call that's already been detached.
- **Poll-to-advance pattern**: The status endpoint (`api.status.$jobId.ts`) both reads AND advances non-AI stages based on elapsed time. This avoids the need for a Redis/BullMQ job queue.
- **Gradient placeholders**: Real image generation (OpenAI gpt-image-1) was intentionally skipped for the MVP — too slow for serverless time limits. The `imageUrls` field stores gradient metadata, designed to be swapped for real image URLs.
- **Drizzle beta**: Must use `drizzle-orm@beta` and `drizzle-kit@beta` — the Netlify DB adapter doesn't exist in stable releases.

## Extending the Pipeline

To add real image generation:
1. Call `openai.images.generate({ model: 'gpt-image-1', ... })` in `advanceJobStage` during `generating_visuals`
2. Store resulting base64 in Netlify Blobs, save blob URL to `imageUrls`
3. The result page's `VideoPlayer` already reads `imageUrls` — just provide real URLs instead of gradient metadata

To add real voiceover:
1. Use OpenAI TTS (`openai.audio.speech.create`) in the `generating_voiceover` stage
2. Store audio in Netlify Blobs, save URL to job record
3. Wire up to the video player's audio element
