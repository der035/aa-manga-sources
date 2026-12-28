"use strict";
// Optional source-local, volatile diagnostic ring. No network/export or console.
const KEY="aa_diag_v1", LIMIT=32, SOURCE="zh-hans.aapeppercarrot.tamdok";
const STAGES=new Set(["search","listing","details","chapters","cover","pages"]);
const CODES=new Set(["ok","auth","http","network","invalid","timeout","rate_limit"]);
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
// Independent implementation using the author-published index and known official page layout.
const BASE="https://www.peppercarrot.com", INDEX=BASE+"/0_sources/episodes.json";
const ID="peppercarrot", TITLE="小辣椒与萝卜头 (Pepper & Carrot)";
const FIRST={name:"ep01_Potion-of-Flight",number:1,total:4};
const pad=n=>String(n).padStart(2,"0");
function image(e,p){return BASE+"/0_sources/"+e.name+"/low-res/cn_Pepper-and-Carrot_by-David-Revoy_E"+pad(e.number)+(p===undefined?"":"P"+pad(p))+".jpg"}
function parseEpisodes(input){
  if(!Array.isArray(input))throw new Error("Invalid episode index");
  const byNum=new Map();
  for(const x of input){
    const m=typeof x?.name==="string"&&/^ep(\d{2,})_[A-Za-z0-9-]+$/.exec(x.name);
    if(!m||!Array.isArray(x.translated_languages)||!x.translated_languages.includes("cn")||!Number.isInteger(x.total_pages)||x.total_pages<1||x.total_pages>200)continue;
    const n=Number(m[1]);if(Number.isSafeInteger(n)&&n>0&&!byNum.has(n))byNum.set(n,{name:x.name,number:n,total:x.total_pages});
  }
  if(!byNum.size)throw new Error("No Chinese episodes");
  return [...byNum.values()].sort((a,b)=>b.number-a.number);
}
let cache;
async function index(ctx,stage){
  const start=Date.now();
  if(cache&&cache.until>start){await record(ctx,stage,BASE,undefined,0,cache.data.length,"ok");return cache.data}
  let r;
  try{r=await ctx.request.get(INDEX,{headers:{Accept:"application/json"},redirect:"error",credentials:"omit"});}
  catch{await record(ctx,stage,BASE,undefined,Date.now()-start,undefined,"network");throw Error("官方目录网络错误")}
  const status=r.status;
  let sameOrigin=true;try{sameOrigin=!r.url||new URL(r.url).origin===BASE}catch{sameOrigin=false}
  if(status!==200||!sameOrigin){
    const code=status===429?"rate_limit":status===403||status===401?"auth":status>=400?"http":"invalid";
    await record(ctx,stage,BASE,status,Date.now()-start,undefined,code);
    throw Error("官方目录请求失败: "+(Number.isInteger(status)?status:"invalid"));
  }
  let data;
  try{data=parseEpisodes(await r.json());}catch{await record(ctx,stage,BASE,status,Date.now()-start,undefined,"invalid");throw Error("官方目录格式无效")}
  cache={data,until:Date.now()+60000};await record(ctx,stage,BASE,status,Date.now()-start,data.length,"ok");return data;
}
const entry={key:ID,title:TITLE,cover:image(FIRST),url:BASE+"/cn/",viewer:"webtoon"};
const desc="David Revoy 创作，简体中文译本来自作者官网。CC BY 4.0；保留原图中的作者与译者署名。https://creativecommons.org/licenses/by/4.0/";
function check(m){if(m?.key!==ID)throw Error("未知漫画")}
const source={
  async getHome(ctx){await record(ctx,"listing",BASE,undefined,0,1,"ok");return {components:[{kind:"scroller",title:"开放漫画",entries:[entry]}]};},
  async getMangaList(listing,page,ctx){
    const id=typeof listing==="string"?listing:listing?.id;
    if(id==="diagnostics"){
      if(get(ctx,"diagnostics",false)!==true)await clear(ctx);
      return {entries:page===1?snapshot(ctx).reverse().map((e,i)=>({key:"diag-"+i,title:[e.stage,e.host,e.status??"—",e.elapsed_ms+"ms",e.count===undefined?"":e.count+"项",e.error??"OK"].filter(Boolean).join(" · "),viewer:"webtoon"})):[],hasNextPage:false};
    }
    await record(ctx,"listing",BASE,undefined,0,page===1?1:0,"ok");return {entries:page===1?[entry]:[],hasNextPage:false};
  },
  async getSearchMangaList({query,page=1},ctx){
    const q=String(query??"").trim().toLowerCase();
    const entries=page===1&&(!q||[TITLE,"pepper and carrot","pepper&carrot","david revoy","小辣椒","萝卜头"].some(s=>s.toLowerCase().includes(q)))?[entry]:[];
    await record(ctx,"search",BASE,undefined,0,entries.length,"ok");return {entries,hasNextPage:false};
  },
  async getMangaUpdate(manga,needsDetails,needsChapters,ctx){
    check(manga);
    const out={...manga};
    if(needsDetails){Object.assign(out,entry,{authors:["David Revoy"],description:desc,status:"ongoing",contentRating:"safe"});await record(ctx,"details",BASE,undefined,0,1,"ok");}
    if(needsChapters)out.chapters=(await index(ctx,"chapters")).map(e=>({key:e.name,title:"第 "+e.number+" 话",chapterNumber:e.number,language:"zh-Hans",url:BASE+"/cn/webcomic/"+e.name+"__hd.html"}));
    return out;
  },
  async getPageList(manga,chapter,ctx){
    check(manga);const e=(await index(ctx,"pages")).find(x=>x.name===chapter?.key);
    if(!e)throw Error("未知章节");
    return Array.from({length:e.total},(_,i)=>({url:image(e,i+1)}));
  }
};
if(typeof module!=="undefined")module.exports={source};
