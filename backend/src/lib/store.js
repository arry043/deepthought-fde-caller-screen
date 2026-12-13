import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';

// Persistence: Supabase when SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set
// (server-only key, never shipped to the browser); otherwise an in-memory store
// so the app runs end-to-end locally / in tests with zero accounts.
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
export const usingSupabase = Boolean(url && key);
const supabase = usingSupabase ? createClient(url, key, { auth:{ persistSession:false } }) : null;

const mem = { calls:new Map() };

function rowToCall(r){
  return { id:r.id, prospectName:r.prospect_name, company:r.company, phone:r.phone,
    industry:r.industry, callerName:r.caller_name, status:r.status,
    stageEntries:r.stage_entries ?? [], finalOutcome:r.final_outcome,
    summary:r.summary, createdAt:r.created_at, updatedAt:r.updated_at };
}
function callToRow(c){
  return { id:c.id, prospect_name:c.prospectName, company:c.company, phone:c.phone,
    industry:c.industry, caller_name:c.callerName, status:c.status,
    stage_entries:c.stageEntries, final_outcome:c.finalOutcome, summary:c.summary,
    created_at:c.createdAt, updated_at:c.updatedAt };
}

export async function createCall(input){
  const now = new Date().toISOString();
  const call = { id:randomUUID(), status:'in_progress', stageEntries:[],
    finalOutcome:null, summary:null, createdAt:now, updatedAt:now, ...input };
  if(supabase){
    const { data, error } = await supabase.from('calls').insert(callToRow(call)).select().single();
    if(error) throw new Error(`supabase insert: ${error.message}`);
    return rowToCall(data);
  }
  mem.calls.set(call.id, structuredClone(call));
  return structuredClone(call);
}

export async function getCall(id){
  if(supabase){
    const { data, error } = await supabase.from('calls').select('*').eq('id',id).maybeSingle();
    if(error) throw new Error(`supabase select: ${error.message}`);
    return data ? rowToCall(data) : null;
  }
  const c = mem.calls.get(id); return c ? structuredClone(c) : null;
}

export async function updateCall(id, patch){
  const existing = await getCall(id);
  if(!existing) return null;
  const next = { ...existing, ...patch, id, updatedAt:new Date().toISOString() };
  if(supabase){
    const { data, error } = await supabase.from('calls').update(callToRow(next)).eq('id',id).select().single();
    if(error) throw new Error(`supabase update: ${error.message}`);
    return rowToCall(data);
  }
  mem.calls.set(id, structuredClone(next));
  return structuredClone(next);
}

export async function listCalls({ limit=50, status }={}){
  const capped = Math.min(Math.max(1, limit|0 || 50), 200);
  if(supabase){
    let q = supabase.from('calls').select('*').order('created_at',{ascending:false}).limit(capped);
    if(status) q = q.eq('status',status);
    const { data, error } = await q;
    if(error) throw new Error(`supabase list: ${error.message}`);
    return data.map(rowToCall);
  }
  return [...mem.calls.values()]
    .filter(c=>!status || c.status===status)
    .sort((a,b)=>b.createdAt.localeCompare(a.createdAt))
    .slice(0,capped).map(c=>structuredClone(c));
}

/** Test helper: wipe in-memory state. No-op against Supabase. */
export function _resetMemory(){ mem.calls.clear(); }
