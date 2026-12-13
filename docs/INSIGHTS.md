# Design insights — why the screen looks like this

> Stage design is grounded in the task brief (screen a caller keeps open on a
> cold call to SME owners), standard cold-call practice, and the aggregate
> transcript patterns at the bottom of this file. The stage list is data
> (`backend/src/lib/stages.js`), not hard-coded UI, so stages can be
> reordered without touching the frontend.

Aggregate patterns the design encodes:
1. **First 30 seconds decide the call** -> Stage 1 is permission, not pitch.
   A caller who pitches before permission gets hung up on.
2. **Owners recognise peer problems, not features** -> Stage 2 leads with a
   peer situation ("growth owner par atki hai"), product name comes later.
3. **Their words beat our words** -> every stage captures verbatim prospect
   words; Stage 6 (pitch) and the AI coach mirror that phrasing back.
4. **Pain without a number does not move budget** -> Stage 4 explicitly asks
   for a monthly time/money/order estimate in their numbers.
5. **Most "objections" are brush-offs** -> Stage 7 separates price/timing/
   trust/"send details" as distinct taps, each with a different shrink-step.
6. **Vague closes die** -> Stage 8 only counts a dated slot, a dated callback,
   or a clean no. "Dekhte hain" is recorded as no next step.
7. **Mid-call UI must be thumb-first** -> max 4 large tap outcomes per stage,
   one stage visible, script line readable at a glance, autosaved notes.
8. **AI must never block the call** -> coach suggestion falls back to rules
   on quota/timeout/no-key; the screen works fully offline of the LLM.


## Transcript validation (100 calls, aggregate only)
Median duration ~94s, median 18 turns. Only ~11% reach a real next step; 13% not logged. Regarding-what in ~41 calls, WhatsApp/email/report ask ~36, redirect ~15, busy/later ~13. Stages now follow prescribed structure: Opening, Purpose, Permission, Their business, Their need in their words, Objection, Next step, Close. Demo example T060 Nexus Systems (fictional) for video walkthrough.
