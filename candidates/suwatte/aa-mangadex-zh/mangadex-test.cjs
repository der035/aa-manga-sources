// Run after compiling the source with the command in the candidate README.
const assert=require("node:assert/strict");
const {default:emulate,resetEmulatorRuntime}=require("@suwatte/toolchain/emulator");
const {wrapDelegateWithValidation}=require("@suwatte/toolchain/validate");
const Target=require("./build/mangadex-test/sources/aa-mangadex-zh").default;
const id="11111111-1111-1111-1111-111111111111", cid="22222222-2222-2222-2222-222222222222";
const m={id,type:"manga",attributes:{title:{en:"English"},altTitles:[{zh:"中文名"}],contentRating:"safe",availableTranslatedLanguages:["zh"],originalLanguage:"ko"},relationships:[{type:"cover_art",attributes:{fileName:"cover.jpg"}}]};
const c={id:cid,type:"chapter",attributes:{isUnavailable:false,pages:2,translatedLanguage:"zh",chapter:"1"},relationships:[{type:"manga",id},{type:"scanlation_group",attributes:{name:"Group"}}]};
let calls=[],handler,logs=[];
class MockClient{constructor(){this.interceptors={response:{use:()=>{}},request:{use:()=>{}}}}async get(url,config){calls.push({url,config});assert(url.startsWith("https://api.mangadex.org/"));const r=handler(new URL(url));return {...r,json:async()=>JSON.parse(r.data)};}}
const ok=(data,total)=>({status:200,data:JSON.stringify({result:"ok",data,total})});
const normal=u=>u.pathname==="/manga"?ok([m],1):u.pathname==="/manga/"+id?ok(m):u.pathname.endsWith("/feed")?ok([c],1):u.pathname==="/chapter/"+cid?ok(c):
 {status:200,data:JSON.stringify({result:"ok",baseUrl:"https://uploads.mangadex.org",chapter:{hash:"a".repeat(32),data:["01.jpg","02.jpg"]}})};
const original=console.log;console.log=(s)=>logs.push(s);
(async()=>{
 handler=normal;
 const raw=emulate(Target,{globals:{HttpClient:MockClient}});
 const source=wrapDelegateWithValidation(raw,Target.info.id);
 const search=await source.getSearchResults({query:"中文"},1);
 assert.equal(search.items[0].title,"中文名");
 let u=new URL(calls.at(-1).url);
 assert.deepEqual(u.searchParams.getAll("availableTranslatedLanguage[]"),["zh","zh-hk"]);
 assert.equal(u.searchParams.get("title"),"中文");
 assert.equal(u.searchParams.get("originalLanguage[]"),null);
 await source.getItemList({},1);
 assert.equal(new URL(calls.at(-1).url).searchParams.get("originalLanguage[]"),"ko");
 assert.equal((await source.getContent(id)).title,"中文名");
 assert.equal((await source.getChapters(id))[0].number,1);
 assert.equal((await source.getChapterPages(id,cid)).length,2);assert(calls.at(-2).url.endsWith("/chapter/"+cid));
 handler=u=>u.pathname==="/chapter/"+cid?ok(c):{status:200,data:JSON.stringify({result:"ok",baseUrl:"https://node.mangadex.network",chapter:{hash:"a".repeat(32),data:["01.jpg"]}})};assert.equal((await raw.getChapterPages(id,cid)).length,1);
 handler=()=>ok([null,{...m,attributes:{...m.attributes,contentRating:"pornographic"}},{...m,attributes:{...m.attributes,availableTranslatedLanguages:["en"]}}],3);
 assert.equal((await raw.getSearchResults({},1)).items.length,0);
 handler=()=>ok([{...c,relationships:[{type:"manga",id:"wrong"}]},{...c,attributes:{...c.attributes,externalUrl:"https://example.org"}},{...c,attributes:{...c.attributes,state:"rejected"}},{...c,attributes:{...c.attributes,translatedLanguage:"en"}}],4);
 assert.equal((await raw.getChapters(id)).length,0);
 await assert.rejects(raw.getChapterPages(id,cid),/missing_chapter/);
 for(const status of [403,429]){
   calls=[];handler=()=>({status,data:"secret"});
   await assert.rejects(raw.getSearchResults({query:"private query"},1),/http/);
   assert.equal(calls.length,1);
 }
 handler=()=>{throw Error("secret token")};await assert.rejects(raw.getSearchResults({},1),/network/);
 handler=()=>({status:200,data:"invalid"});await assert.rejects(raw.getSearchResults({},1),/invalid_json/);
 handler=u=>u.pathname.endsWith("/feed")?ok([c],1):u.pathname==="/chapter/"+cid?ok(c):{status:200,data:JSON.stringify({result:"ok",baseUrl:"https://127.0.0.1",chapter:{hash:"a".repeat(32),data:["01.jpg"]}})};
 await assert.rejects(raw.getChapterPages(id,cid),/unsafe_server/);
 handler=u=>u.pathname.endsWith("/feed")?ok([c],1):u.pathname==="/chapter/"+cid?ok(c):{status:200,data:JSON.stringify({result:"ok",baseUrl:"https://uploads.mangadex.org",chapter:{hash:"a".repeat(32),data:["../secret.jpg"]}})};
 await assert.rejects(raw.getChapterPages(id,cid),/invalid_page/);
 calls=[];handler=()=>ok(Array(500).fill(null),99999);
 assert.equal((await raw.getChapters(id)).length,0);assert.equal(calls.length,20);
 calls=[];assert.equal((await raw.getSearchResults({},21)).items.length,0);assert.equal(calls.length,0);
 assert(logs.every(s=>!s.includes("secret")&&!s.includes("private query")&&!s.includes("https://")));
 assert(logs.some(s=>JSON.parse(s).status===429));
 original("PASS mocked Suwatte entry, filtering, details, chapters, pages, errors, security, pagination, privacy");
})().catch(e=>{original(e);process.exitCode=1}).finally(()=>{console.log=original;resetEmulatorRuntime()});
