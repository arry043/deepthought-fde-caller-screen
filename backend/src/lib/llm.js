// LLM feature (backend-only): given the live call state, suggest the caller's
// next line + one thing to listen for. Gemini free tier via GEMINI_API_KEY.
// Graceful degradation is a product requirement, not an afterthought: a caller
// mid-call must ALWAYS get a usable suggestion, so any failure (no key, quota,
// timeout, bad JSON) falls back to a deterministic rule-based coach.
import { stageById, STAGES } from './stages.js';

const MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
const TIMEOUT_MS = 6000;

export function ruleBasedSuggestion({ stageId, prospectWords='', outcome='' }){
  const stage = stageById(stageId) ?? STAGES[0];
  const words = prospectWords.trim();
  // Keys are the exact tap outcomes from stages.js — if an outcome is renamed
  // there, rename it here too (llm.test.js pins the important mappings).
  const byOutcome = {
    'Switchboard or assistant':'“Owner se baat ho sakti hai? Unka naam aur sahi time bata dijiye, main usi time call karunga.” Naam + time dono note karo.',
    'Busy, driving or in meeting':'“Bilkul, kab call karun — aaj shaam ya kal subah?” Ek exact time fix karke hi rakho, “baad me” par mat chhodo.',
    'Wrong person or left company':'“Maafi chahta hoon. Owner / decision lene wale ka naam bata dijiye, unhi se baat kar lunga.”',
    'Asked regarding what':'Seedha jawab do, ghumao mat: “Growth report ke baare me — kahan growth atki hai, wahi dikhata hai. Do minute lagenge.”',
    'Asked what we do':'“Hum SME owners ke liye growth report banate hain — kahan atka hai, kya badalna hai. Isi par do minute.” Product features mat ginnao.',
    'Asked where we got the number':'Sach batao, source chhupao mat. Phir permission par wapas aao: “Do minute baat kar sakte hain, ya named time par call karun?”',
    'Callback at a named time':'Time dohra kar confirm karo aur WhatsApp par ek line bhej do: “Kal 11 baje call kar raha hoon.” Named time hi commitment hai.',
    'Send on WhatsApp first':'“Bhej deta hoon. Saath me kal 11 baje 15 minute rakh lein taaki report par sawal wahi clear ho jayein?” Bina time ke document mar jaata hai.',
    'Clear no':'Respect karo, argue mat karo. Ek last sawal chal sakta hai: “Theek hai, bas ye bata dijiye — abhi sabse badi dikkat kya hai?” Jawab note karke close karo.',
    'Corrected us':'Correction ko unke shabdon me note karo aur dohrao: “Samajh gaya — matlab aapka kaam is taraf hai.” Galti manna trust banata hai.',
    'Asked about us first':'Ek line me jawab, phir sawal unpar wapas: “Hum growth report banate hain. Aapke yahan growth kahan se aati hai?”',
    'One line, waiting for pitch':'Pitch mat shuru karo. Ek sawal aur: “Agar ek cheez badal sakte, to sabse pehle kya badalte?” Unke shabd hi pitch hain.',
    'Everything is fine':'“Bahut badhiya. Phir bhi ek cheez — agle saal growth kahan se laane ka socha hai?” “Fine” ke peeche aksar asli need hoti hai.',
    'Turned it back to us':'Unke sawal ka chhota jawab do, phir wapas: “Aapke case me sabse zyada time kahan jaata hai?”',
    'No need stated':'Zor mat do. “Theek hai, report bhej deta hoon, kabhi kaam aaye to dekh lena.” Door khula rakho, call band karo.',
    'Already have team, agency or consultant':'“Achha hai. Report unke kaam ko check karne ke liye bhi kaam aayegi — kahan atka hai, wo dikhega. Ek baar dekh lijiye, commitment koi nahi.”',
    'Not the right person':'“Sahi person kaun honge iske liye? Naam bata dijiye, main unse baat kar lunga — aapka reference de sakta hoon?”',
    'Send something in writing':'“Bhej deta hoon. Aap kab dekh payenge — kal subah? Us time 10 minute baat kar lein, sawal wahi clear ho jayenge.”',
    'Not interested or no need':'Ek shrink-step: “Sirf report dekh lijiye, 2 minute lagega, koi commitment nahi.” Phir bhi no ho to clean close.',
    'Document on WhatsApp or email':'Abhi bhejo, call ke baad nahi. Saath me dekha jaane ka time fix karo: “Kal subah tak dekh payenge?”',
    'Time named by them':'Time dohrao, WhatsApp par confirm karo, calendar me daalo. Named time = sabse mazboot next step.',
    'Referral to a colleague':'Naam + number abhi lo, aur poochho: “Aapka naam le sakta hoon unse baat karte waqt?”',
    'Vague, no concrete step':'Vague ko concrete banao: “Kal subah 11 ya shaam 5 — kaunsa sahi rahega?” Do option do, khula sawal mat chhodo.',
    'Next step recorded':'Jo decide hua wo dohrao, WhatsApp par ek line me confirm karo. Call ke turant baad summary note karo.',
    'Clean no':'Dhanyavaad bolo, door khula rakho: “Kabhi zaroorat ho to report bhej dunga.” Do-not-call list me mat daalo jab tak wo na kahein.',
    'Hung up or line dropped':'Number, time aur stage note karo. Ek baar dusre time par try — doosri baar bhi cut ho to drop.',
    'Do not call':'Turant respect karo. Number ko do-not-call mark karo, dobara kabhi mat lagao.',
  };
  if(byOutcome[outcome]) return { source:'rules', nextLine:byOutcome[outcome],
    listenFor:'Exact words me jawab note karo — summary nahi, unki bhasha.' };
  const mirror = words.length >= 12 ? `Unke shabd dohrao: “${words.slice(0,120)}” — phir ek sawal: “ye kab se aisa hai?”` : null;
  return { source:'rules',
    nextLine: mirror ?? stage.say,
    listenFor: stage.listenFor };
}

function buildPrompt({ call, stageId, prospectWords, outcome }){
  const stage = stageById(stageId);
  const history = (call?.stageEntries ?? [])
    .map(e=>`- ${e.stageId}: outcome=${e.outcome ?? '-'}; prospect said: "${(e.prospectWords||'').slice(0,200)}"`)
    .join('\n') || '- (call just started)';
  return [
    'You coach a cold caller in India offering a business growth report to SME owners (the report shows where growth is stuck; no product pitch before permission).',
    'Reply ONLY with JSON: {"nextLine":"...","listenFor":"..."}',
    'nextLine: ONE line the caller can say verbatim, Hinglish, respectful, under 40 words.',
    'Mirror the prospect\'s own words when available. Never invent prices, clients, or guarantees.',
    'listenFor: one short cue (under 15 words) for what to listen for in the reply.',
    `Prospect: ${call?.prospectName ?? 'unknown'} at ${call?.company ?? 'unknown'} (${call?.industry ?? 'SME'})`,
    `Current stage: ${stage ? `${stage.n}/8 ${stage.title} — goal: ${stage.goal}` : stageId}`,
    `Stage history:\n${history}`,
    `Latest outcome tapped: ${outcome || '(none)'}`,
    `Prospect just said: "${(prospectWords||'').slice(0,300)}"`,
  ].join('\n');
}

export async function suggestNextLine(input, fetchImpl = fetch){
  const apiKey = process.env.GEMINI_API_KEY;
  if(!apiKey) return ruleBasedSuggestion(input);
  try{
    const ctrl = new AbortController();
    const t = setTimeout(()=>ctrl.abort(), TIMEOUT_MS);
    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      { method:'POST', signal:ctrl.signal,
        headers:{ 'Content-Type':'application/json', 'x-goog-api-key':apiKey },
        body:JSON.stringify({ contents:[{ parts:[{ text:buildPrompt(input) }] }],
          generationConfig:{ temperature:0.4, maxOutputTokens:300, responseMimeType:'application/json' } }) });
    clearTimeout(t);
    if(!res.ok) throw new Error(`gemini ${res.status}`);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map(p=>p.text).join('') ?? '';
    const parsed = JSON.parse(text);
    if(typeof parsed.nextLine !== 'string' || !parsed.nextLine.trim()) throw new Error('empty suggestion');
    return { source:'gemini', nextLine:parsed.nextLine.trim().slice(0,500),
             listenFor:String(parsed.listenFor ?? '').trim().slice(0,200) };
  }catch{
    // Quota / network / parse failure must never break a live call.
    return { ...ruleBasedSuggestion(input), degraded:true };
  }
}

export async function summariseCall(call, fetchImpl = fetch){
  const entries = call.stageEntries ?? [];
  const fallback = entries.filter(e=>e.outcome || e.prospectWords)
    .map(e=>`${e.stageId}: ${e.outcome ?? '-'}${e.prospectWords ? ` — "${e.prospectWords}"` : ''}`)
    .join(' | ') || 'No stage data recorded.';
  const apiKey = process.env.GEMINI_API_KEY;
  if(!apiKey) return { source:'rules', summary:fallback };
  try{
    const ctrl = new AbortController();
    const t = setTimeout(()=>ctrl.abort(), TIMEOUT_MS);
    const res = await fetchImpl(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      { method:'POST', signal:ctrl.signal,
        headers:{ 'Content-Type':'application/json', 'x-goog-api-key':apiKey },
        body:JSON.stringify({ contents:[{ parts:[{ text:
          `Summarise this cold call in 3 short bullet lines for a CRM note. Use only facts given; quote prospect words where useful.\nProspect: ${call.prospectName}, ${call.company}\n${fallback}` }] }],
          generationConfig:{ temperature:0.2, maxOutputTokens:300 } }) });
    clearTimeout(t);
    if(!res.ok) throw new Error(`gemini ${res.status}`);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.map(p=>p.text).join('').trim();
    if(!text) throw new Error('empty summary');
    return { source:'gemini', summary:text.slice(0,1500) };
  }catch{
    return { source:'rules', summary:fallback, degraded:true };
  }
}
