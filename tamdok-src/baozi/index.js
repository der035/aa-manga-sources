"use strict";
// Adapted from MIT Aidoku-Community/sources zh.baozimanhua HTML selectors.
// Native Tamdok only: visible links and publicly exposed page descriptors.
const BASE = "https://www.webmota.com";
const clean = s => String(s || "").replace(/\s+/g, " ").trim();
const attr = (el, name) => el && el.getAttribute(name);
const txt = el => clean(el && el.text);
const one = (el, selector) => el && el.querySelector(selector);
const all = (el, selector) => el ? el.querySelectorAll(selector) : [];
function resolve(v, base=BASE) {
  if (!v || /^\s|\s$/.test(v)) return null;
  if (v.startsWith("https://") && /^https:\/\/[^/@\s?#]+(?:[/?#]|$)/.test(v)) return v;
  if (v.startsWith("//")) return resolve("https:"+v);
  if (v.startsWith("/") && !v.startsWith("//")) return base.match(/^https:\/\/[^/]+/)[0]+v;
  return null;
}
function keyFor(url) {
  const m = (url || "").match(/^https:\/\/www\.webmota\.com\/comic\/([^/?#]+)\/?(?:[?#].*)?$/);
  return m && m[1];
}
function mangaUrl(key) {
  if (typeof key !== "string" || !/^[\w-]+$/.test(key)) throw new Error("無效漫畫識別碼");
  return BASE+"/comic/"+key;
}
async function html(ctx,url) {
  const response = await ctx.request.get(url);
  if (response.status < 200 || response.status >= 300) throw new Error("包子漫畫 HTTP "+response.status);
  return {doc:await response.html(), url:response.url || url};
}
function list(doc) {
  const found = new Map();
  for (const card of all(doc,"div.comics-card")) {
    const url = resolve(attr(one(card,"a.comics-card__poster"),"href"));
    const key = keyFor(url), title = txt(one(card,"h3"));
    if (!key || !title || found.has(key)) continue;
    const cover = resolve(attr(one(card,"amp-img[noloading]"),"src"));
    found.set(key,{key,title,url,...(cover?{cover}:{})});
  }
  return {entries:[...found.values()],hasNextPage:false};
}
function meta(doc,key) {
  return clean(attr(one(doc,"meta[name='"+key+"']") || one(doc,"meta[property='"+key+"']"),"content"));
}
function chapterRef(href, mangaKey) {
  const url=resolve(href);
  if (!url || !url.startsWith(BASE+"/user/page_direct?")) return null;
  const params={};
  for (const pair of url.split("?")[1].split("&")) {
    const [k,v] = pair.split("="); params[k]=v;
  }
  if (params.comic_id !== mangaKey || !/^\d+$/.test(params.section_slot || "") || !/^\d+$/.test(params.chapter_slot || "")) return null;
  return {url,key:params.section_slot==="0"?params.chapter_slot:params.section_slot+":"+params.chapter_slot};
}
function chapterNumber(name,i) {
  for (const re of [/第\s*\d+(?:\.\d+)?\s*[话話章回卷册冊]\s*(\d+(?:\.\d+)?)/,/第\s*(\d+(?:\.\d+)?)\s*[话話章回卷册冊]/,/^(\d+(?:\.\d+)?)/]) {
    const m=name.match(re); if (m) return Number(m[1]);
  }
  return i;
}
function chapters(doc,key) {
  const header=all(doc,".section-title").find(el=>/章[节節]目[录錄]/.test(txt(el)));
  const preferred=header && header.parentNode ? all(header.parentNode,"div.pure-g[id] a.comics-chapters__item") : [];
  const selected=preferred.length?preferred:all(doc,"a.comics-chapters__item");
  const found=new Map();
  selected.forEach((item,i)=>{
    const ref=chapterRef(attr(item,"href"),key), title=txt(item);
    if (!ref || !title || found.has(ref.key)) return;
    const n=chapterNumber(title,i+1);
    found.set(ref.key,{...ref,title,...(title.endsWith("卷")?{volumeNumber:n}:{chapterNumber:n})});
  });
  if (!found.size) throw new Error("未找到公开章节");
  const result=[...found.values()];
  return preferred.length?result.reverse():result;
}
const source = {
  async getSearchMangaList({query,page},ctx) {
    if(page>1) return {entries:[],hasNextPage:false};
    const q=clean(query), {doc}=await html(ctx,q?BASE+"/search?q="+encodeURIComponent(q):BASE+"/");
    return list(doc);
  },
  async getMangaList(listing,page,ctx) {
    return source.getSearchMangaList({query:"",page},ctx);
  },
  async getMangaUpdate(manga,needsDetails,needsChapters,ctx) {
    if(!needsDetails&&!needsChapters) return manga;
    const url=mangaUrl(manga.key), {doc}=await html(ctx,url);
    if (needsDetails) {
      const title=meta(doc,"og:novel:book_name");
      if(!title) throw new Error("未找到漫画资料");
      const state=meta(doc,"og:novel:status");
      const tags=all(doc,"span.tag").map(txt).filter(Boolean).slice(1);
      const cover=resolve(meta(doc,"og:image") || attr(one(doc,"amp-img.comic-cover"),"src"));
      manga={...manga,title,url,description:meta(doc,"og:description"),authors:[...new Set(meta(doc,"og:novel:author").split(",").map(clean).filter(Boolean))],tags,
        status:/已完[结結]/.test(state)?"completed":/[连連][载載]中/.test(state)?"ongoing":"unknown",
        viewer:tags.some(t=>/日本/.test(t))?"rtl":"webtoon",...(cover?{cover}:{})};
    }
    if(needsChapters) manga={...manga,chapters:chapters(doc,manga.key)};
    return manga;
  },
  async getPageList(manga,chapter,ctx) {
    let ref=chapterRef(chapter.url,manga.key);
    if(!ref || ref.key!==chapter.key) {
      const {doc}=await html(ctx,mangaUrl(manga.key));
      ref=chapters(doc,manga.key).find(c=>c.key===chapter.key);
    }
    if(!ref) throw new Error("未找到公开章节链接");
    const {doc,url}=await html(ctx,ref.url);
    const pages=all(doc,"amp-img.comic-contain__item").map(el=>resolve(attr(el,"data-src"),url)).filter(Boolean).map(url=>({url}));
    if(!pages.length) throw new Error("未找到公开页面");
    return pages;
  }
};
module.exports={source};
