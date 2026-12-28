"use httpclient";
import {createImageClient} from "../../../suwatte-src/image-observer";
import { ContentRating, ContentStatus, ContentType, ReadingMode } from "@suwatte/toolchain/types";
import type { SourceInfo, SearchRequest, ItemListRequest, PagedItemList, Content, Chapter, ChapterPage, NetworkRequestConfig, NetworkResponse } from "@suwatte/toolchain/types";


const API="https://api.mangadex.org";
const WEB="https://mangadex.org";
const LANGS=["zh","zh-hk"];
const LIMIT=30, MAX_PAGES=20, FEED_LIMIT=500;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Obj=Record<string,unknown>;
const obj=(v:unknown):Obj=>v!==null&&typeof v==="object"&&!Array.isArray(v)?v as Obj:{};
const arr=(v:unknown):unknown[]=>Array.isArray(v)?v:[];
const str=(v:unknown):string=>typeof v==="string"?v:"";
const uuid=(v:unknown):string=>{const s=str(v);if(!UUID.test(s))throw new Failure("invalid_id");return s;};
class Failure extends Error { constructor(readonly reason:string,readonly status?:number){super(reason);} }
const rels=(v:Obj)=>arr(v.relationships).map(obj);
function titleOf(a:Obj):string {
  const title=obj(a.title);
  for(const k of ["zh","zh-hk"])if(str(title[k]))return str(title[k]);
  const alts=arr(a.altTitles).map(obj);
  for(const k of ["zh","zh-hk"])for(const alt of alts)if(str(alt[k]))return str(alt[k]);
  return Object.values(title).map(str).find(Boolean)||"";
}
function cover(m:Obj,id:string):string|undefined {
  const r=rels(m).find(x=>x.type==="cover_art");
  const f=str(obj(r?.attributes).fileName);
  return /^[a-zA-Z0-9._-]+$/.test(f)&&f!=="."&&f!==".."?
    "https://uploads.mangadex.org/covers/"+id+"/"+f+".256.jpg":undefined;
}
function manga(v:unknown):Obj|undefined {
  const m=obj(v),a=obj(m.attributes);
  if(m.type!=="manga"||!UUID.test(str(m.id))||a.contentRating!=="safe"||!titleOf(a)||m.attributes==null||!arr(a.availableTranslatedLanguages).some(l=>LANGS.includes(str(l))))return;
  return m;
}
function item(m:Obj){
  const id=uuid(m.id);
  return {id,title:titleOf(obj(m.attributes)),coverImage:cover(m,id),webUrl:WEB+"/title/"+id,rating:ContentRating.EVERYONE};
}
function chapter(v:unknown,id:string):Obj|undefined {
  const c=obj(v),a=obj(c.attributes);
  if(c.type!=="chapter"||!UUID.test(str(c.id))||!LANGS.includes(str(a.translatedLanguage))||
    (a.state!==undefined&&a.state!=="published")||a.isUnavailable===true||a.externalUrl||!Number.isInteger(a.pages)||Number(a.pages)<1||
    (a.readableAt && (!Number.isFinite(Date.parse(str(a.readableAt)))||Date.parse(str(a.readableAt))>Date.now()))||
    !rels(c).some(r=>r.type==="manga"&&r.id===id))return;
  return c;
}
function query(params:[string,string][]):string {
  return params.map(([k,v])=>encodeURIComponent(k)+"="+encodeURIComponent(v)).join("&");
}
function safeServer(v:unknown):string {
  const s=str(v);
  // Restrict delivery to HTTPS MangaDex-operated domains. Reject credentials, paths and IPs.
  const m=/^https:\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:mangadex\.network|mangadex\.org))(?::(443|8443))?\/?$/i.exec(s);
  if(!m)throw new Failure("unsafe_server");
  // Community CDN is enabled in this isolated candidate only with the source-owned image observer; report actual image outcomes to the official MangaDex endpoint.
  return s.replace(/\/$/,"");
}
function filename(v:unknown):string {
  const s=str(v);
  if(!/^[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp|gif|avif)$/i.test(s))throw new Failure("invalid_page");
  return s;
}

export default class Target {
  static info:SourceInfo={id:"zh-hans.aamangadex",name:"AA MangaDex 中文（韩漫优先）",version:1.01,minSupportedAppVersion:"7.2.0",website:WEB,languages:["zh-Hans","zh-Hant"],rating:ContentRating.EVERYONE};
  private api=new HttpClient({timeout:12000,retries:0,rateLimit:{permits:2,period:1},validateStatus:()=>true});
  private reporter=new HttpClient({timeout:3500,retries:0,maxRedirects:0,validateStatus:()=>true});
  readonly client=createImageClient(url=>/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:mangadex\.org|mangadex\.network)(?::(?:443|8443))?\/data\/[a-f0-9]{32,64}\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp|gif|avif)$/i.test(url),
    event=>console.log(JSON.stringify({source:Target.info.id,...event})),async(url,event)=>{
      // Ordinary first-party network reliability reporting per API contract; no reading-history log upload.
      if(!/^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.mangadex\.network(?::(?:443|8443))?\//i.test(url))return;
      try{const r=await this.reporter.post("https://api.mangadex.network/report", JSON.stringify({url,success:event.result==="ok",cached:event.result==="ok"&&!!event.cached,bytes:event.result==="ok"?(event.count??0):0,duration:event.elapsed_ms??0}),{headers:{"Content-Type":"application/json"}});console.log(JSON.stringify({source:Target.info.id,stage:"cdn_report",status:r.status,result:r.ok?"ok":"error"}));}
      catch{console.log(JSON.stringify({source:Target.info.id,stage:"cdn_report",result:"error",reason:"network"}));}
    });
  getConfiguration(){return {useClientForImageRequests:true};}
  private async stage<T>(stage:string,fn:()=>Promise<T>):Promise<T>{
    const start=Date.now();
    try {
      const result=await fn();
      const count=Array.isArray(result)?result.length:result&&typeof result==="object"&&"items" in result?arr(result.items).length:undefined;
      console.log(JSON.stringify({source:Target.info.id,stage,result:"ok",count,elapsed_ms:Date.now()-start}));
      return result;
    }catch(e){
      const f=e instanceof Failure?e:new Failure("invalid_response");
      console.log(JSON.stringify({source:Target.info.id,stage,result:"error",status:f.status,reason:f.reason,elapsed_ms:Date.now()-start}));
      throw new Error("MangaDex "+stage+": "+f.reason);
    }
  }
  private async get(path:string,params:[string,string][]=[]):Promise<Obj>{
    let r:import("@suwatte/toolchain/types").HttpResponse;
    try {
      r=await this.api.get(API+path+(params.length?"?"+query(params):""));
    }catch{throw new Failure("network");}
    if(r.status!==200)throw new Failure("http",r.status);
    let body:Obj;
    try{body=obj(await r.json());}catch{throw new Failure("invalid_json",r.status);}
    if(body.result!=="ok")throw new Failure("invalid_response",r.status);
    return body;
  }
  private async list(page:number,queryText:string,listing:boolean):Promise<PagedItemList>{
    if(!Number.isInteger(page)||page<1||page>MAX_PAGES)return {items:[],isLastPage:true};
    const p:[string,string][]=[["limit",String(LIMIT)],["offset",String((page-1)*LIMIT)],
      ["availableTranslatedLanguage[]","zh"],["availableTranslatedLanguage[]","zh-hk"],["hasAvailableChapters","true"],["contentRating[]","safe"],
      ["includes[]","cover_art"],[listing?"order[latestUploadedChapter]":"order[relevance]","desc"]];
    if(listing)p.push(["originalLanguage[]","ko"]);
    if(queryText)p.push(["title",queryText]);
    else if(!listing)p[p.length-1]=["order[latestUploadedChapter]","desc"];
    const b=await this.get("/manga",p);
    if(!Array.isArray(b.data))throw new Failure("invalid_data");
    const items=b.data.map(manga).filter((m):m is Obj=>!!m).map(item);
    const total=typeof b.total==="number"&&Number.isSafeInteger(b.total)&&b.total>=0?b.total:undefined;
    return {items,total,isLastPage:page===MAX_PAGES||b.data.length<LIMIT||(total!==undefined&&page*LIMIT>=total)};
  }
  async getSearchResults(r:SearchRequest,page:number):Promise<PagedItemList>{
    return this.stage("search",()=>this.list(page,(r.query??"").trim().slice(0,200),false));
  }
  async getItemList(_r:ItemListRequest,page:number):Promise<PagedItemList>{
    return this.stage("listing",()=>this.list(page,"",true));
  }
  async getContent(contentId:string):Promise<Content>{
    return this.stage("details",async()=>{
      const id=uuid(contentId);
      const b=await this.get("/manga/"+id,[["includes[]","cover_art"],["includes[]","author"],["includes[]","artist"]]);
      const m=manga(b.data);
      if(!m||m.id!==id)throw new Failure("missing_manga");
      const a=obj(m.attributes);
      if(!cover(m,id))throw new Failure("missing_cover");
      const credits=[{name:"MangaDex",role:"来源"}];
      for(const r of rels(m))if(r.type==="author"||r.type==="artist"){
        const name=str(obj(r.attributes).name);
        if(name)credits.push({name,role:r.type==="author"?"作者":"画师"});
      }
      return {title:titleOf(a),coverImage:cover(m,id)||"",rating:ContentRating.EVERYONE,
        contentType:a.originalLanguage==="ko"?ContentType.MANHWA:ContentType.COMIC,
        readingMode:a.originalLanguage==="ko"?ReadingMode.VERTICAL:ReadingMode.PAGED_COMIC,
        status:({ongoing:ContentStatus.ONGOING,completed:ContentStatus.COMPLETED,hiatus:ContentStatus.HIATUS,cancelled:ContentStatus.CANCELLED} as Record<string,ContentStatus>)[str(a.status)]??ContentStatus.UNKNOWN,
        summary:str(obj(a.description).zh)||str(obj(a.description)["zh-hk"])||str(obj(a.description).en),
        additionalTitles:arr(a.altTitles).flatMap(x=>LANGS.map(l=>str(obj(x)[l])).filter(Boolean)),
        credits,webUrl:WEB+"/title/"+id,links:[{title:"MangaDex",url:WEB+"/title/"+id}]};
    });
  }
  private async feed(id:string):Promise<Obj[]>{
    uuid(id);
    const found=new Map<string,Obj>();
    for(let i=0;i<MAX_PAGES;i++){
      const b=await this.get("/manga/"+id+"/feed",[["limit",String(FEED_LIMIT)],["offset",String(i*FEED_LIMIT)],
        ["translatedLanguage[]","zh"],["translatedLanguage[]","zh-hk"],["includes[]","scanlation_group"],["contentRating[]","safe"],["includeExternalUrl","0"],["order[chapter]","asc"]]);
      if(!Array.isArray(b.data))throw new Failure("invalid_data");
      for(const x of b.data){const c=chapter(x,id);if(c)found.set(str(c.id),c);}
      if(b.data.length<FEED_LIMIT||(typeof b.total==="number"&&(i+1)*FEED_LIMIT>=b.total))break;
    }
    return [...found.values()];
  }
  async getChapters(contentId:string):Promise<Chapter[]>{
    return this.stage("chapters",async()=>{
      const id=uuid(contentId);
      return (await this.feed(id)).map((c,index)=>{
        const a=obj(c.attributes),n=str(a.chapter),v=str(a.volume);
        const number=n&&/^\d+(?:\.\d+)?$/.test(n)?Number(n):-1;
        return {id:str(c.id),index,number,volume:/^\d+$/.test(v)?Number(v):undefined,
          title:[str(a.title),...rels(c).filter(r=>r.type==="scanlation_group").map(r=>str(obj(r.attributes).name))].filter(Boolean).join(" · ")||undefined,language:a.translatedLanguage==="zh"?"zh-Hans":"zh-Hant",
          webUrl:WEB+"/chapter/"+str(c.id)};
      });
    });
  }
  async getChapterPages(contentId:string,chapterId:string):Promise<ChapterPage[]>{
    return this.stage("pages",async()=>{
      const id=uuid(contentId),cid=uuid(chapterId);
      // Recheck current availability and parent/language before requesting any images.
      const meta=await this.get("/chapter/"+cid);
      const c0=chapter(meta.data,id);
      if(!c0||c0.id!==cid)throw new Failure("missing_chapter");
      const b=await this.get("/at-home/server/"+cid);
      const base=safeServer(b.baseUrl),c=obj(b.chapter),hash=str(c.hash);
      if(!/^[a-f0-9]{32,64}$/i.test(hash)||!Array.isArray(c.data)||!c.data.length||c.data.length>1000)throw new Failure("invalid_descriptor");
      return c.data.map(f=>({url:base+"/data/"+hash+"/"+filename(f)}));
    });
  }
}
