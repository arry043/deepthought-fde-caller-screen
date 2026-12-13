# Video script — DeepThought FDE task (~6 minutes, camera on)

Goal: show you understand the caller's problem, demo the screen on one realistic
call, and defend the engineering choices. Speak in your own words — this is a
talking-points order, not a script to read.

## 0:00–0:40 — The problem (face to camera)
- "A cold caller to an SME owner gets maybe 90 seconds. Most calls die at
  'regarding what?' or 'send it on WhatsApp' — and nothing gets logged."
- "So I built the one screen a caller keeps open during the call: it guides
  the conversation stage by stage, captures the prospect's exact words, and
  never makes the caller type while talking."

## 0:40–1:20 — Design insight (face or screen)
- 8 stages, one visible at a time: Opening, Purpose, Permission, Their
  business, Their need in their words, Objection, Next step, Close.
- Permission before pitch. Their words mirrored back, not our features.
- Max 4 big tap outcomes per stage — thumb-first, mid-conversation.
- A vague close doesn't count: only a dated step, a dated callback, or a
  clean no. (Mention: stage list is data in one file, so it can be reordered
  from call data without touching the UI.)

## 1:20–3:40 — Live demo (screen share, demo prospect "Nexus Systems")
1. Start call: prospect + company, tap Start. Point at progress bar + stage rail.
2. Opening: read the script line aloud as the caller, tap "Right person".
3. Purpose: tap "Asked regarding what" — coach gives the plain answer line.
4. Permission: tap "Clear yes now".
5. Their business: type a short prospect line, show autosave.
6. Their need: type *"sab mere upar hi atka hai, sales follow-up nahi karti"* —
   say "this box is the hero: their exact words, carried into the close."
7. Objection: tap "Already have team, agency or consultant" — coach line
   shrinks the step instead of arguing.
8. Next step: tap "Document on WhatsApp or email" — coach insists on a time.
9. Close: tap "Next step recorded", End call → summary appears with their
   quoted words. Show it in Past calls with stage 8/8.

## 3:40–4:50 — Architecture (screen: README or simple diagram)
- React + Vite frontend on Vercel; Express API on Render; Supabase Postgres.
- Backend-only secrets: Supabase service-role key and Gemini key never reach
  the browser; RLS on with no public policies.
- Validation everywhere (zod), helmet headers, CORS allowlist, rate limiting,
  64kb body cap. Stage outcomes validated server-side per stage.

## 4:50–5:40 — The AI decision (the part to defend)
- Gemini suggests the next line + what to listen for, mirroring prospect words.
- "A live call must never block on an LLM." No key / quota / timeout / bad
  JSON → deterministic rule-based coach with a specific line per outcome.
  Demo proof: it works with the key removed.
- Same pattern for the call summary.

## 5:40–6:00 — Tests + close
- 14 backend tests: full lifecycle, validation, malformed/oversized bodies,
  coach fallback on Gemini 429/garbage, security headers, CORS.
- "What I'd do next with real call data: reorder stages/outcomes from where
  calls actually die, and add callback reminders." Thank them, stop.

## Before recording — checklist
- [ ] Open the deployed URL once first (free hosting cold-starts ~30–60s;
      don't let that eat video time). If not deployed yet, run locally:
      `cd backend && npm start` + `cd frontend && npm run dev`.
- [ ] Use the demo prospect (Nexus Systems) — no real prospect data on camera.
- [ ] One practice run through all 8 taps so the demo is under 2.5 minutes.
- [ ] Camera at eye level, quiet room, say your name + role in line one.
