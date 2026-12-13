# Deploy checklist — exact clicks for Arry (deadline 15 Dec 2026, 20:33 IST)

Everything in code is ready and tested. These steps need your logins — do them
in this order (each step produces a value the next one needs). Total ~20 min.
Use the alternate Google account **arryai.help@gmail.com** for Google sign-ins
where a choice is offered; never sign in arifquerry@gmail.com in the browser.

## 1. GitHub repo (~2 min) — Muse's GitHub app cannot create repos (403)
1. Open https://github.com/new (signed in as arry043).
2. Repository name: `deepthought-fde` · Public · do NOT add README/.gitignore.
3. Create repository. Then tell Muse "repo ban gaya" — Muse pushes all files
   and confirms the commit. (If push says no access: GitHub Settings →
   Applications → Muse app → add `deepthought-fde` to selected repositories.)

## 2. Supabase (~5 min)
1. https://supabase.com → Start your project → sign in with Google.
2. New project: name `deepthought-fde`, set a database password (save it),
   region Mumbai (ap-south-1) if offered. Wait for provisioning.
3. Left sidebar → SQL Editor → New query → paste all of `supabase/schema.sql`
   from the repo → Run. Expect "Success. No rows returned".
4. Project Settings → API: copy **Project URL** and **service_role** key.
   Give both to Muse (or paste into Render yourself in step 4).
   The service_role key is a secret — never put it in frontend code or chat
   screenshots.

## 3. Gemini key (~2 min)
1. https://aistudio.google.com/apikey → sign in → Create API key.
2. Copy the key for step 4. (App works without it via rule coach, but the
   brief asks for an LLM feature — include it.)

## 4. Render backend (~5 min + first build)
1. https://render.com → sign in with GitHub (arry043) → allow repo access.
2. New → Blueprint → select `deepthought-fde` repo → it reads `render.yaml`.
   (Or New → Web Service → repo → Root Directory `backend`,
   Build `npm install`, Start `npm start`.)
3. Environment variables:
   - `SUPABASE_URL` = step 2 Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = step 2 service_role key
   - `GEMINI_API_KEY` = step 3 key
   - `CORS_ORIGINS` = leave blank for now, fill after step 5
4. Deploy. Open `https://<service>.onrender.com/health` — expect
   `{"ok":true,...,"storage":"supabase","llm":"gemini"}`.
   Free tier sleeps when idle; first request can take ~50s. That is normal.

## 5. Vercel frontend (~4 min)
Option A (Muse does it): connect Vercel once at
https://agent.meta.ai/connectors/connect/vercel, then tell Muse — Muse
deploys `frontend/` and sets the env var.
Option B (manual): https://vercel.com → sign in with GitHub → Add New →
Project → import `deepthought-fde` → Root Directory `frontend` →
Environment Variable `VITE_API_URL` = your Render URL from step 4
(no trailing slash) → Deploy.

## 6. Close the loop (~2 min)
1. Render → your service → Environment → set
   `CORS_ORIGINS=https://<your-app>.vercel.app` → Save (auto-redeploys).
2. Open the Vercel URL. Start a demo call (Nexus Systems), tap through all
   8 stages, ask the coach, end the call. Confirm it appears in Past calls
   AND in Supabase → Table Editor → `calls`.
3. Send Muse the Vercel URL + GitHub repo URL for the submission note.

## 7. Video (your part)
Follow `docs/VIDEO_SCRIPT.md`. Open the deployed URL once before recording so
the free backend is awake. Record ~6 min, upload where the task asks, and
submit before 15 Dec 20:33 IST with: live URL, repo URL, video link.
