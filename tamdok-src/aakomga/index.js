"use strict";
// Independent AA source based solely on the public Komga REST API and Tamdok API contracts.
const PAGE_SIZE = 12;
function settings(ctx) {
  const address=String(ctx.defaults.get("serverUrl","")||"").trim();
  const key=String(ctx.defaults.get("apiKey","")||"").trim();
  if(!address||!key) throw new Error("请在源设置中填写服务器URL与API Key");
  let u;
  try{u=new URL(address);}catch{throw new Error("服务器URL必须包含http://或https://");}
  if(!["http:","https:"].includes(u.protocol)||u.username||u.password||u.search||u.hash||u.pathname!=="/")throw new Error("请输入服务器根URL（不包含账号、密码或路径）");
  if(/[\r\n]/.test(key))throw new Error("无效API Key");
  return {origin:u.origin,key};
}
function id(value){if(typeof value!=="string"||!value||value.length>160)throw new Error("无效服务器ID");return encodeURIComponent(value);}
function auth(cfg,accept){return {"X-API-Key":cfg.key,Accept:accept};}
async function response(ctx,cfg,path,body,binary=false){
  const url=cfg.origin+path,headers=auth(cfg,binary?"image/*":"application/json");
  const init={headers,redirect:"error"};
  let r;
  if(binary)r=await ctx.request.getBytes(url,init);
  else if(body===undefined)r=await ctx.request.get(url,init);
  else r=await ctx.request.fetch(url,{...init,method:"POST",body:JSON.stringify(body),headers:{...headers,"Content-Type":"application/json"}});
  if(r.url&&new URL(r.url).origin!==cfg.origin)throw new Error("服务器重定向到了其他域名");
  if(r.status===401||r.status===403)throw new Error("认证失败，请检查服务器API Key");
  if(r.status<200||r.status>=300)throw new Error("服务器HTTP "+r.status);
  return r;
}
async function json(ctx,cfg,path,body){return (await response(ctx,cfg,path,body)).json();}
async function cover(ctx,cfg,key){
  if(!ctx.request.getBytes||!ctx.files?.saveImage)return undefined;
  try{
    const r=await response(ctx,cfg,"/api/v1/series/"+id(key)+"/thumbnail",undefined,true);
    const bytes=await r.bytes();
    if(bytes.length<12||bytes.length>3*1024*1024)return undefined;
    const ext=bytes[0]===255&&bytes[1]===216?"jpg":bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71?"png":undefined;
    if(!ext)return undefined;
    const uri=await ctx.files.saveImage(bytes,ext);
    return typeof uri==="string"&&uri.startsWith("file://")?uri:undefined;
  }catch{return undefined;}
}
function baseManga(s){
  if(typeof s.id!=="string"||!s.id)throw new Error("服务器返回的作品缺少ID");
  return {key:s.id,title:s.metadata?.title||s.name||s.id,viewer:"webtoon"};
}
function pageable(v){
  if(!Array.isArray(v?.content))throw new Error("服务器分页响应格式错误");
  return v;
}
const source={
  async getSearchMangaList({query,page},ctx){
    const cfg=settings(ctx),n=Math.max(0,Number(page||1)-1);
    if(!Number.isInteger(n))throw new Error("无效页码");
    const search=String(query||"").trim();
    const data=pageable(await json(ctx,cfg,"/api/v1/series/list?page="+n+"&size="+PAGE_SIZE+"&sort=name,asc",search?{fullTextSearch:search}:{}));
    const entries=[];
    for(const item of data.content.slice(0,PAGE_SIZE)){
      const m=baseManga(item),image=await cover(ctx,cfg,m.key);
      entries.push({...m,...(image?{cover:image}:{})});
    }
    return {entries,hasNextPage:!data.last&&data.content.length>0};
  },
  async getMangaList(_listing,page,ctx){return source.getSearchMangaList({query:"",page},ctx);},
  async getMangaUpdate(manga,needsDetails,needsChapters,ctx){
    const cfg=settings(ctx),key=id(manga.key);
    let updated={...manga};
    if(needsDetails){
      const s=await json(ctx,cfg,"/api/v1/series/"+key);
      const m=baseManga(s),image=await cover(ctx,cfg,m.key),meta=s.metadata||{};
      updated={...updated,...m,...(image?{cover:image}:{}),...(meta.summary?{description:meta.summary}:{})};
      const authors=(s.booksMetadata?.authors||[]).map(a=>a?.name).filter(Boolean);
      if(authors.length)updated.authors=[...new Set(authors)];
    }
    if(needsChapters){
      const found=[];
      for(let i=0;i<20;i++){
        const data=pageable(await json(ctx,cfg,"/api/v1/series/"+key+"/books?page="+i+"&size=50&sort=metadata.numberSort,desc"));
        for(const b of data.content){
          if(typeof b.id!=="string"||!b.id)throw new Error("缺少章节ID");
          const n=Number(b.metadata?.numberSort??b.metadata?.number??b.number);
          found.push({key:b.id,title:b.metadata?.title||b.name||b.id,...(Number.isFinite(n)?{chapterNumber:n}:{})});
        }
        if(data.last||data.content.length===0){updated.chapters=found;return updated;}
      }
      throw new Error("书库章节超过本次1000本上限，未返回不完整列表");
    }
    return updated;
  },
  async getPageList(_manga,chapter,ctx){
    const cfg=settings(ctx),book=id(chapter.key);
    const pages=await json(ctx,cfg,"/api/v1/books/"+book+"/pages");
    if(!Array.isArray(pages)||!pages.length)throw new Error("未找到书页");
    return pages.map(p=>{
      const n=Number(p.number);
      if(!Number.isInteger(n)||n<1)throw new Error("不支持的书页编号");
      return {url:cfg.origin+"/api/v1/books/"+book+"/pages/"+n+"?contentNegotiation=false",headers:auth(cfg,"image/*"),...(Number(p.width)>0?{width:Number(p.width)}:{}),...(Number(p.height)>0?{height:Number(p.height)}:{})};
    });
  }
};
module.exports={source};
