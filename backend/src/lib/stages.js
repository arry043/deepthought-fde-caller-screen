// Single source of truth for the 8-stage cold-call flow.
// Design notes (from aggregate call-pattern research, see docs/INSIGHTS.md):
// - One screen, one stage at a time: a caller mid-conversation cannot read paragraphs.
// - Every stage has <=4 tap outcomes (thumb-reachable, no typing required to advance).
// - "Prospect words" are captured verbatim per stage; their own phrasing is what
//   later stages (pitch, objection, close) should mirror back.
export const STAGES = [
  { id:'opening', n:1, title:'Opening', goal:'Confirm who picked up and earn the first ten seconds.', say:'Namaste, main {caller} DeepThought se bol raha hoon. Kya main sahi person se baat kar raha hoon?', listenFor:'Right person, switchboard, busy, or left company.', maySay:['What is it about?','He is in a meeting','He left last year'], outcomes:['Right person','Switchboard or assistant','Busy, driving or in meeting','Wrong person or left company'] },
  { id:'purpose', n:2, title:'Purpose', goal:'Say in one or two repeatable sentences why you called: the growth report and the work behind it.', say:'Hum business owners ke liye ek growth report banate hain jo dikhata hai growth kahan atki hai. Isi par do minute baat karni thi.', listenFor:'Expect the regarding-what interruption here; answer it plainly.', maySay:['Regarding what?','What do you do?','Where did you get my number?'], outcomes:['Asked what we do','Asked regarding what','Asked where we got the number','Let me go on'] },
  { id:'permission', n:3, title:'Permission', goal:'Get a clear yes for now, a named callback time, or a clear no. Talking without answering is not a yes.', say:'Kya abhi do minute baat kar sakte hain, ya main kisi named time par dobara call karun?', listenFor:'Clear yes, named time, WhatsApp first, or clear no.', maySay:['Send it on WhatsApp first','Call me later','Not interested'], outcomes:['Clear yes now','Callback at a named time','Send on WhatsApp first','Clear no'] },
  { id:'their-business', n:4, title:'Their business', goal:'Let them describe their business in their words before any pitch.', say:'Aap apne business ke baare me ek line me batayenge — kya karte hain aur growth kahan se aati hai?', listenFor:'Their description, corrections, or waiting for the pitch.', maySay:['We are into manufacturing','You tell me first','Everything is running fine'], outcomes:['Described their business','Corrected us','Asked about us first','One line, waiting for pitch'] },
  { id:'their-need', n:5, title:'Their need, in their words', goal:'Capture the goal or struggle verbatim. This box is the hero of the call.', say:'Agar ek cheez badal sakte, to growth ke liye sabse pehle kya badalte?', listenFor:'Exact words, not your summary. Carry them into Close.', maySay:['Sab mere upar hi atka hai','Sales team follow-up nahi karti','Everything is fine'], outcomes:['Named a goal or struggle','Everything is fine','Turned it back to us','No need stated'] },
  { id:'objection', n:6, title:'Objection', goal:'Name the real objection and shrink the next step; do not argue.', say:'Samajh sakta hoon. Isiliye pehle sirf report dekh lijiye, koi commitment nahi.', listenFor:'Existing team, wrong person, send in writing, or no need.', maySay:['We already have a consultant','Send something in writing','Not the right person'], outcomes:['Already have team, agency or consultant','Not the right person','Send something in writing','Not interested or no need'] },
  { id:'next-step', n:7, title:'Next step', goal:'One concrete step: document sent, time named by them, or referral.', say:'Main report WhatsApp par bhej deta hoon. Aap kab dekh payenge — kal subah chalega?', listenFor:'Concrete channel and time versus vague later.', maySay:['WhatsApp par bhej do','Tuesday morning call karo','Mere colleague se baat karo'], outcomes:['Document on WhatsApp or email','Time named by them','Referral to a colleague','Vague, no concrete step'] },
  { id:'close', n:8, title:'Close', goal:'Record outcome, next step, and stage-5 words. Most calls end early; log honestly.', say:'Dhanyavaad. Main wahi bhej raha hoon jo humne decide kiya, aur named time par hi follow up karunga.', listenFor:'Recorded step, clean no, hung up, or do not call.', maySay:['Theek hai, bhej do','Do not call again','Line dropped'], outcomes:['Next step recorded','Clean no','Hung up or line dropped','Do not call'] },
];
export const STAGE_IDS = STAGES.map(s=>s.id);
export const ALL_OUTCOMES = Object.fromEntries(STAGES.map(s=>[s.id,s.outcomes]));
export function stageById(id){ return STAGES.find(s=>s.id===id) ?? null; }
/** Progress = stages with a tapped outcome / 8. Pure, O(n). */
export function callProgress(stageEntries=[]){
  const done = new Set(stageEntries.filter(e=>e?.outcome).map(e=>e.stageId));
  return { completed: STAGE_IDS.filter(id=>done.has(id)).length, total: STAGES.length,
           percent: Math.round(100*STAGE_IDS.filter(id=>done.has(id)).length/STAGES.length) };
}
/** Furthest stage reached (1-based), 0 if none. */
export function furthestStage(stageEntries=[]){
  let max=0; for(const e of stageEntries){ const s=stageById(e?.stageId); if(s&&e.outcome) max=Math.max(max,s.n); } return max;
}
