"use httpclient";
import {createImageClient} from "../image-observer";
import { ContentRating, ContentStatus, ContentType } from "@suwatte/toolchain/types";
import type { SourceInfo, SearchRequest, ItemListRequest, Chapter, ChapterPage, Content, PagedItemList, NetworkRequestConfig, NetworkResponse } from "@suwatte/toolchain/types";

const BASE="https://www.peppercarrot.com";
const INDEX=BASE+"/0_sources/episodes.json";
const ID="peppercarrot", TITLE="小辣椒与萝卜头 (Pepper & Carrot)";
const FIRST={name:"ep01_Potion-of-Flight",number:1,total:4};
const pad=(n:number)=>String(n).padStart(2,"0");
type Episode={name:string,number:number,total:number};
function image(e:Episode,page?:number){return BASE+"/0_sources/"+e.name+"/low-res/cn_Pepper-and-Carrot_by-David-Revoy_E"+pad(e.number)+(page===undefined?"":"P"+pad(page))+".jpg";}
function episodes(input:unknown):Episode[]{
  if(!Array.isArray(input))throw new Error("Invalid episode index");
  const byNum=new Map<number,Episode>();
  for(const x of input){
    const m=typeof x?.name==="string"&&/^ep(\d{2,})_[A-Za-z0-9-]+$/.exec(x.name);
    if(!m||!Array.isArray(x.translated_languages)||!x.translated_languages.includes("cn")||!Number.isInteger(x.total_pages)||x.total_pages<1||x.total_pages>200)continue;
    const n=Number(m[1]);if(Number.isSafeInteger(n)&&n>0&&!byNum.has(n))byNum.set(n,{name:x.name,number:n,total:x.total_pages});
  }
  if(!byNum.size)throw new Error("No valid Chinese episodes");
  return [...byNum.values()].sort((a,b)=>b.number-a.number);
}
const catalogItem={id:ID,title:TITLE,coverImage:image(FIRST),rating:ContentRating.EVERYONE};
export default class Target {
  static info:SourceInfo={id:"zh-hans.aapeppercarrot.netdiag",name:"AA 开放漫画 · 图片诊断",version:1.0,minSupportedAppVersion:"7.2.0",website:BASE,languages:["zh-Hans"],rating:ContentRating.EVERYONE};
  private api=new HttpClient({timeout:12000,retries:0,validateStatus:()=>true});
  readonly client=createImageClient(url=>/^https:\/\/www\.peppercarrot\.com\/0_sources\/[^?#]+\.jpg$/.test(url), event=>console.log(JSON.stringify({source:Target.info.id,...event})));
  getConfiguration(){return {useClientForImageRequests:true};}
  private cached?:{until:number,episodes:Episode[]};
  private async run<T>(stage:string,fn:()=>Promise<T>|T):Promise<T>{
    const started=Date.now();
    try{
      const result=await fn();
      const count=Array.isArray(result)?result.length:typeof result==="object"&&result!==null&&"items" in result&&Array.isArray(result.items)?result.items.length:undefined;
      console.log(JSON.stringify({source:Target.info.id,stage,elapsed_ms:Date.now()-started,count,result:"ok"}));
      return result;
    }catch(e){
      // Never log query, request URLs, error text, content or user data.
      console.log(JSON.stringify({source:Target.info.id,stage,elapsed_ms:Date.now()-started,result:"error"}));
      throw new Error("AA source failure: "+stage);
    }
  }
  private async list(){
    if(this.cached&&this.cached.until>Date.now())return this.cached.episodes;
    const r=await this.api.get(INDEX);
    console.log(JSON.stringify({source:Target.info.id,stage:"index_http",status:r.status}));
    if(r.status!==200)throw new Error("Index HTTP failure");
    const result=episodes(await r.json());
    this.cached={until:Date.now()+60000,episodes:result}; return result;
  }
  async getSearchResults(request:SearchRequest,page:number):Promise<PagedItemList>{
    return this.run("search",()=>{
      const q=(request.query??"").trim().toLowerCase();
      const match=!q||[TITLE,"pepper and carrot","pepper&carrot","david revoy","小辣椒","萝卜头"].some(s=>s.toLowerCase().includes(q));
      return {items:page===1&&match?[catalogItem]:[],isLastPage:true};
    });
  }
  async getItemList(_request:ItemListRequest,page:number):Promise<PagedItemList>{
    return this.run("listing",()=>({items:page===1?[catalogItem]:[],isLastPage:true}));
  }
  async getContent(contentId:string):Promise<Content>{
    return this.run("details",()=>{
      if(contentId!==ID)throw new Error("Unknown title");
      return {title:TITLE,coverImage:image(FIRST),rating:ContentRating.EVERYONE,status:ContentStatus.ONGOING,contentType:ContentType.COMIC,summary:"David Revoy 的 CC BY 4.0 开放漫画；图像、翻译及署名来自作者官方网站。",credits:[{name:"David Revoy",role:"作者"}],webUrl:BASE+"/cn/",links:[{title:"CC BY 4.0 授权",url:"https://creativecommons.org/licenses/by/4.0/"}]};
    });
  }
  async getChapters(contentId:string):Promise<Chapter[]>{
    return this.run("chapters",async()=>{
      if(contentId!==ID)throw new Error("Unknown title");
      return (await this.list()).map((e,index)=>({id:e.name,index,number:e.number,title:"第 "+e.number+" 话",language:"zh-Hans"}));
    });
  }
  async getChapterPages(contentId:string,chapterId:string):Promise<ChapterPage[]>{
    return this.run("pages",async()=>{
      if(contentId!==ID)throw new Error("Unknown title");
      const e=(await this.list()).find(x=>x.name===chapterId);
      if(!e)throw new Error("Unknown chapter");
      // Page 00 is the cover for some episodes; official narrative pages start at 01.
      return Array.from({length:e.total},(_,i)=>({url:image(e,i+1)}));
    });
  }
}
