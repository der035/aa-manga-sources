const {source}=require("./Payload/index.js"), assert=require("node:assert/strict"), fs=require("node:fs");
const store=new Map(), fixture=JSON.parse(fs.readFileSync("../cache/episodes.json","utf8"));
let fail=0, calls=0;
const ctx={defaults:{get:(k,d)=>store.has(k)?store.get(k):d,set:async(k,v)=>store.set(k,v)},request:{get:async url=>{
  calls++;assert.equal(url,"https://www.peppercarrot.com/0_sources/episodes.json");
  if(fail===-1)throw Error("private token SECRET/path");
  return {status:fail||200,url,json:async()=>fail===999?{}:fixture};
}}};
const logs=()=>source.getMangaList({id:"diagnostics"},1,ctx);
(async()=>{
 let res=await source.getSearchMangaList({query:"小辣椒"},ctx);assert.equal(res.entries.length,1);
 assert.equal((await source.getSearchMangaList({query:"nonmatch"},ctx)).entries.length,0);
 assert.equal((await source.getSearchMangaList({query:"小辣椒",page:2},ctx)).entries.length,0);
 assert.equal((await logs()).entries.length,0);
 assert.equal((await source.getHome(ctx)).components.length,1);
 store.set("diagnostics",true);
 for(const status of [403,429,-1,999]){
  fail=status; await assert.rejects(source.getMangaUpdate(res.entries[0],false,true,ctx));
 }
 const text=JSON.stringify(await logs());
 assert.match(text,/auth/);assert.match(text,/rate_limit/);assert.match(text,/network/);assert.doesNotMatch(text,/SECRET|private token|小辣椒|peppercarrot-ep/);
 // 200 with malformed response is invalid and does not poison cache.
 ctx.request.get=async()=>({status:200,json:async()=>({secret:"SECRET"})});
 await assert.rejects(source.getMangaUpdate(res.entries[0],false,true,ctx));assert.match(JSON.stringify(await logs()),/invalid/);
 ctx.request.get=async url=>({status:200,url,json:async()=>fixture});
 const out=await source.getMangaUpdate(res.entries[0],true,true,ctx);
 const ep=out.chapters.find(x=>x.chapterNumber===1);assert(ep);assert.equal(out.chapters.length,new Set(out.chapters.map(x=>x.key)).size);
 const pages=await source.getPageList(out,ep,ctx);assert.equal(pages.length,4);assert.equal(pages[0].url,"https://www.peppercarrot.com/0_sources/ep01_Potion-of-Flight/low-res/cn_Pepper-and-Carrot_by-David-Revoy_E01P01.jpg");
 console.log("PASS search/home/details/chapters/pages with",out.chapters.length,"Chinese chapters and",pages.length,"EP1 pages; 403/429/network/invalid; no sensitive fields");
 for(let i=0;i<40;i++)await source.getSearchMangaList({query:"test"},ctx);
 assert.equal((await logs()).entries.length,32);
 store.set("diagnostics",false);assert.equal((await logs()).entries.length,0);
 console.log("PASS bounded diagnostics opt-in");
})().catch(e=>{console.error(e);process.exit(1)});
