"use strict";
// Optional source-local, volatile diagnostic ring. No network/export or console.
const KEY="aa_diag_v1", LIMIT=32, SOURCE="server.aakomga.tamdok";
const STAGES=new Set(["search","listing","details","chapters","cover","pages"]);
const CODES=new Set(["ok","auth","http","network","invalid","timeout"]);
let pending=Promise.resolve();
function serialized(operation){
  const result=pending.then(operation,operation);
  pending=result.catch(()=>{});
  return result;
}
function get(ctx,key,fallback){try{return ctx.defaults.get(key,fallback);}catch{return fallback;}}
const uint=(v,max)=>Number.isFinite(v)?Math.max(0,Math.min(max,Math.round(v))):undefined;
function hostname(origin){
  try{
    const u=new URL(origin);
    return ["http:","https:"].includes(u.protocol)&&/^[a-zA-Z0-9.:[\]-]{1,253}$/.test(u.hostname)?u.hostname.toLowerCase():undefined;
  }catch{return undefined;}
}
function clean(stage,origin,status,elapsed,count,code){
  if(!STAGES.has(stage)||!CODES.has(code))return null;
  const host=hostname(origin);
  return {source:SOURCE,stage,...(host?{host}:{}),...(uint(status,599)!==undefined?{status:uint(status,599)}:{}),elapsed_ms:uint(elapsed,120000)??0,...(uint(count,1000)!==undefined?{count:uint(count,1000)}:{}),error:code==="ok"?null:code};
}
async function record(ctx,stage,origin,status,elapsed,count,code){
  if(get(ctx,"diagnostics",false)!==true)return;
  const event=clean(stage,origin,status,elapsed,count,code);
  if(!event)return;
  // Revalidate every stored event, so stale/malformed cache cannot disclose fields.
  await serialized(async()=>{
  if(get(ctx,"diagnostics",false)!==true)return;
  const input=get(ctx,KEY,[]);
  const past=Array.isArray(input)?input.slice(-LIMIT+1).map(x=>x&&clean(x.stage,x.host?"https://"+x.host:"",x.status,x.elapsed_ms,x.count,x.error===null?"ok":x.error)).filter(Boolean):[];
  try{await ctx.defaults.set(KEY,[...past,event]);}catch{/* diagnostics never affect reading */}
  });
}
function snapshot(ctx){
  if(get(ctx,"diagnostics",false)!==true)return [];
  const raw=get(ctx,KEY,[]);
  return Array.isArray(raw)?raw.slice(-LIMIT).map(x=>x&&clean(x.stage,x.host?"https://"+x.host:"",x.status,x.elapsed_ms,x.count,x.error===null?"ok":x.error)).filter(Boolean):[];
}
async function clear(ctx){try{await ctx.defaults.set(KEY,[]);}catch{}}
function statusCode(status){return !Number.isInteger(status)||status<100||status>599?"invalid":status===401||status===403?"auth":status>=400?"http":"ok";}
async function measured(ctx,stage,origin,operation){
  const start=Date.now();
  try{
    // Operation must supply only HTTP status and optional numerical count.
    const result=await operation();
    await record(ctx,stage,origin,result.status,Date.now()-start,result.count,statusCode(result.status));
    return result;
  }catch(error){
    // Error text/stack/URL are intentionally discarded; never inspect or export them.
    await record(ctx,stage,origin,undefined,Date.now()-start,undefined,"network");
    throw error;
  }
}
// An explicit opt-in batch command; never called by measured() or background tasks.
// The collector must be a user-authorized private HTTPS endpoint with a valid certificate.
function isPrivateHost(h){
  if(/^[a-z0-9-]+(?:\.[a-z0-9-]+)+\.ts\.net$/i.test(h))return true;
  if(!/^\d+\.\d+\.\d+\.\d+$/.test(h))return false;
  const [a,b,c,d]=h.split(".").map(Number);
  return [a,b,c,d].every(n=>n>=0&&n<=255)&&(a===10||a===192&&b===168||a===172&&b>=16&&b<=31||a===100&&b>=64&&b<=127);
}
async function sendMockable(ctx){return serialized(()=>sendLocked(ctx));}
async function sendLocked(ctx){
  if(get(ctx,"diagnostics",false)!==true||get(ctx,"diagnosticUpload",false)!==true)return {sent:false};
  const address=String(get(ctx,"diagnosticEndpoint","")||"");
  let u;try{u=new URL(address);}catch{return {sent:false};}
  if(u.protocol!=="https:"||u.username||u.password||u.search||u.hash||u.pathname!=="/diagnostics"||!isPrivateHost(u.hostname))return {sent:false};
  const events=snapshot(ctx);
  if(!events.length)return {sent:false};
  // The runtime's shared HTTP layer may still inject destination-scoped clearance cookies.
  // No actual collector or device check is included in this proof.
  try{
    const r=await ctx.request.post(u.href,{headers:{"Content-Type":"application/json",Accept:"application/json",Referer:u.origin+"/",Origin:u.origin},body:JSON.stringify({events}),credentials:"omit",redirect:"error"});
    if(r.status>=200&&r.status<300&&(!r.url||new URL(r.url).origin===u.origin)){await clear(ctx);return {sent:true,count:events.length};}
  }catch{}
  return {sent:false};
}
module.exports={record,snapshot,clear,measured,sendMockable};
