const assert=require('node:assert/strict');
const {source}=require('./index');
function el(attrs={},text='',children={}) {
 return {text,getAttribute:k=>attrs[k],querySelector:s=>(children[s]||[])[0],querySelectorAll:s=>children[s]||[]};
}
const base="https://www.webmota.com";
const key="authorized_fixture";
const path="/user/page_direct?comic_id="+key+"&section_slot=0&chapter_slot=7";
const card=el({},'',{"a.comics-card__poster":[el({href:"/comic/"+key})],"h3":[el({},'測試')],"amp-img[noloading]":[el({src:"https://example.org/cover.png"})]});
const listing=el({},'',{"div.comics-card":[card,card]});
const chapter=el({href:path},"第7話");
const detail=el({},'',{"meta[name='og:novel:book_name']":[el({content:'測試'})],"span.tag":[el({},'進行中'),el({},'韓國')],"a.comics-chapters__item":[chapter,chapter,el({href:"https://evil.example/"},'bad')]});
const reader=el({},'',{"amp-img.comic-contain__item":[el({'data-src':'https://example.org/page1.jpg'}),el({'data-src':'/page2.jpg'}),el({'data-src':'javascript:evil'}),el({})]});
const requests=[];
const ctx={request:{get:async url=>{
 requests.push(url);
 const doc=url===base+'/'||url===base+'/search?q='+encodeURIComponent('測試')?listing:url===base+'/comic/'+key?detail:url===base+path?reader:null;
 return {status:doc?200:403,url:doc===reader?"https://www.twbzmg.com/chapter/fixture":url,html:()=>doc};
}}};
(async()=>{
 const a=await source.getSearchMangaList({query:'測試',page:1},ctx); assert.equal(a.entries.length,1);
 assert.equal(a.entries[0].key,key);
 const b=await source.getMangaList('home',1,ctx);assert.deepEqual(a,b);
 const before=requests.length;assert.deepEqual(await source.getSearchMangaList({query:'',page:2},ctx),{entries:[],hasNextPage:false});assert.equal(requests.length,before);
 const m=await source.getMangaUpdate(a.entries[0],true,true,ctx);
 assert.equal(m.viewer,'webtoon');assert.equal(m.chapters.length,1);assert.equal(m.chapters[0].key,'7');
 assert.deepEqual(await source.getPageList(m,m.chapters[0],ctx),[{url:'https://example.org/page1.jpg'},{url:'https://www.twbzmg.com/page2.jpg'}]);
 assert.deepEqual(await source.getPageList(m,{key:'7'},ctx),[{url:'https://example.org/page1.jpg'},{url:'https://www.twbzmg.com/page2.jpg'}]);
 const n=requests.length;await assert.rejects(source.getMangaUpdate({key:'blocked'},true,true,ctx),/403/);assert.equal(requests.length,n+1);
 console.log('PASS list/search dedup, paging, details, chapter key, normal href, redirect descriptor, URL rejection, missing href recovery, HTTP403 stop. No images fetched.');
})().catch(e=>{console.error(e);process.exit(1)});
