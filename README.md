# Caller Screen — DeepThought FDE 48-hour task

The screen a caller keeps open on a cold call: an 8-stage guided flow
(Opening -> Purpose -> Permission -> Their business -> Their need, in their
words -> Objection -> Next step -> Close), one-tap outcomes per stage,
verbatim "prospect words" capture, an AI coach that suggests the next line,
call summaries, and a past-calls list.

## Architecture
- **Frontend** (`frontend/`): React + Vite SPA -> deploy on **Vercel**.
- **Backend** (`backend/`): Express API -> deploy on **Render** (`render.yaml`).
  Helmet, CORS allowlist, rate limiting, zod validation, 64kb body cap.
- **Database**: **Supabase** Postgres (`supabase/schema.sql`). Backend uses the
  service-role key server-side only; RLS is on with no public policies.
  Without Supabase env vars the backend uses an in-memory store, so the whole
  app runs locally with zero accounts.
- **LLM**: Gemini free tier (`GEMINI_API_KEY`, backend-only, key sent as
  header). Any failure (no key / quota / timeout / bad JSON) degrades to a
  deterministic rule-based coach — a live call never blocks on the LLM.

## API
| Method | Route | Purpose |
|---|---|---|
| GET | `/health` | liveness + storage/LLM mode |
| GET | `/api/stages` | the 8 stages (script, goal, outcomes) |
| POST | `/api/calls` | start a call |
| GET | `/api/calls?limit=&status=` | past calls |
| GET | `/api/calls/:id` | one call |
| PUT | `/api/calls/:id/stages` | upsert a stage tap + prospect words |
| POST | `/api/calls/:id/suggest` | AI/rule coach next line |
| POST | `/api/calls/:id/complete` | end call + summary |

## Run locally
```bash
cd backend && npm install && npm start        # :4000
cd frontend && npm install && npm run dev     # :5173 (proxies /api)
cd backend && npm test                        # 14 independent API + LLM tests
```

## Deploy (three free accounts + one free LLM key)
1. **Supabase**: create project -> SQL editor -> run `supabase/schema.sql`.
   Copy Project URL + `service_role` key.
2. **Gemini**: Google AI Studio -> create free API key.
3. **Render**: New Web Service from this repo (or Blueprint with `render.yaml`),
   root `backend`. Env: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`,
   `GEMINI_API_KEY`, `CORS_ORIGINS=https://<your-vercel-app>.vercel.app`.
4. **Vercel**: import repo, root `frontend`, framework Vite.
   Env: `VITE_API_URL=https://<your-render-service>.onrender.com`.
5. Verify: open the Vercel URL, start a call, tap through stages, ask the
   coach, end the call, check it appears in Past calls and in Supabase.

## Design decisions
See `docs/INSIGHTS.md`. Short version: permission before pitch, prospect's
own words mirrored back, pain quantified in their numbers, dated close or
clean no, thumb-first taps, AI that degrades gracefully.
