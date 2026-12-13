import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { STAGES, STAGE_IDS, ALL_OUTCOMES, callProgress, furthestStage } from './lib/stages.js';
import * as store from './lib/store.js';
import { suggestNextLine, summariseCall } from './lib/llm.js';

export function createApp(){
  const app = express();
  app.disable('x-powered-by');
  // Behind Render's proxy, rate limiting must see the real client IP.
  if(process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
  app.use(helmet());
  const origins = (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',').map(s=>s.trim()).filter(Boolean);
  app.use(cors({ origin:(o,cb)=>cb(null, !o || origins.includes(o)) }));
  app.use(express.json({ limit:'64kb' }));
  app.use('/api/', rateLimit({ windowMs:60_000, max:300, standardHeaders:true, legacyHeaders:false }));

  const wrap = fn => (req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const validId = (req,res)=>{ if(UUID_RE.test(req.params.id)) return true;
    res.status(404).json({ error:'call not found' }); return false; };
  const bad = (res,msg)=>res.status(400).json({ error:msg });

  app.get('/health', (_req,res)=>res.json({ ok:true, service:'deepthought-fde-backend',
    storage: store.usingSupabase ? 'supabase' : 'memory',
    llm: process.env.GEMINI_API_KEY ? 'gemini' : 'rules-fallback',
    time:new Date().toISOString() }));

  app.get('/api/stages', (_req,res)=>res.json({ stages:STAGES }));

  const createSchema = z.object({
    prospectName:z.string().trim().min(1).max(120),
    company:z.string().trim().min(1).max(160),
    phone:z.string().trim().max(20).optional().default(''),
    industry:z.string().trim().max(80).optional().default(''),
    callerName:z.string().trim().max(80).optional().default(''),
  });
  app.post('/api/calls', wrap(async(req,res)=>{
    const parsed = createSchema.safeParse(req.body);
    if(!parsed.success) return bad(res, parsed.error.issues[0].message);
    const call = await store.createCall(parsed.data);
    res.status(201).json({ call:present(call) });
  }));

  app.get('/api/calls', wrap(async(req,res)=>{
    const status = ['in_progress','completed'].includes(req.query.status) ? req.query.status : undefined;
    const calls = await store.listCalls({ limit:Number(req.query.limit)||50, status });
    res.json({ calls:calls.map(present) });
  }));

  app.get('/api/calls/:id', wrap(async(req,res)=>{
    if(!validId(req,res)) return;
    const call = await store.getCall(req.params.id);
    if(!call) return res.status(404).json({ error:'call not found' });
    res.json({ call:present(call) });
  }));

  const entrySchema = z.object({
    stageId:z.enum(STAGE_IDS),
    outcome:z.string().trim().max(80).optional().default(''),
    prospectWords:z.string().trim().max(1000).optional().default(''),
  });
  // Upsert one stage entry: tapping again corrects the tap, words append-merge by replace.
  app.put('/api/calls/:id/stages', wrap(async(req,res)=>{
    if(!validId(req,res)) return;
    const parsed = entrySchema.safeParse(req.body);
    if(!parsed.success) return bad(res, parsed.error.issues[0].message);
    const { stageId, outcome, prospectWords } = parsed.data;
    if(outcome && !ALL_OUTCOMES[stageId].includes(outcome))
      return bad(res, `outcome "${outcome}" is not valid for stage ${stageId}`);
    const call = await store.getCall(req.params.id);
    if(!call) return res.status(404).json({ error:'call not found' });
    if(call.status==='completed') return res.status(409).json({ error:'call already completed' });
    const entries = call.stageEntries.filter(e=>e.stageId!==stageId);
    entries.push({ stageId, outcome, prospectWords, at:new Date().toISOString() });
    entries.sort((a,b)=>STAGE_IDS.indexOf(a.stageId)-STAGE_IDS.indexOf(b.stageId));
    const updated = await store.updateCall(call.id, { stageEntries:entries });
    res.json({ call:present(updated) });
  }));

  const suggestSchema = z.object({
    stageId:z.enum(STAGE_IDS),
    outcome:z.string().trim().max(80).optional().default(''),
    prospectWords:z.string().trim().max(1000).optional().default(''),
  });
  app.post('/api/calls/:id/suggest', wrap(async(req,res)=>{
    if(!validId(req,res)) return;
    const parsed = suggestSchema.safeParse(req.body);
    if(!parsed.success) return bad(res, parsed.error.issues[0].message);
    const call = await store.getCall(req.params.id);
    if(!call) return res.status(404).json({ error:'call not found' });
    if(call.status==='completed') return res.status(409).json({ error:'call already completed' });
    const suggestion = await suggestNextLine({ call, ...parsed.data });
    res.json({ suggestion });
  }));

  const completeSchema = z.object({
    finalOutcome:z.enum(['Meeting booked','Callback scheduled','Send info first','Closed — no',
      'Not interested','Wrong number','No answer',
      ...ALL_OUTCOMES['close']]).optional(),
  });
  app.post('/api/calls/:id/complete', wrap(async(req,res)=>{
    if(!validId(req,res)) return;
    const parsed = completeSchema.safeParse(req.body ?? {});
    if(!parsed.success) return bad(res, parsed.error.issues[0].message);
    const call = await store.getCall(req.params.id);
    if(!call) return res.status(404).json({ error:'call not found' });
    if(call.status==='completed') return res.status(409).json({ error:'call already completed' });
    const closeEntry = call.stageEntries.find(e=>e.stageId==='close');
    const finalOutcome = parsed.data.finalOutcome || closeEntry?.outcome || 'Closed — no';
    const { summary, source } = await summariseCall(call);
    const updated = await store.updateCall(call.id,
      { status:'completed', finalOutcome, summary });
    res.json({ call:present(updated), summarySource:source });
  }));

  app.use((_req,res)=>res.status(404).json({ error:'not found' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err,_req,res,_next)=>{
    if(err?.type === 'entity.too.large') return res.status(413).json({ error:'request body too large' });
    if(err instanceof SyntaxError) return res.status(400).json({ error:'malformed JSON body' });
    console.error(err); res.status(500).json({ error:'internal error' }); });
  return app;
}

function present(call){
  return { ...call, progress:callProgress(call.stageEntries),
           furthestStage:furthestStage(call.stageEntries) };
}
