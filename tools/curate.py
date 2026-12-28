"""Build small candidate indexes from official upstream indexes, preserving identifiers and signatures.
No comic content is downloaded. Only extension metadata is indexed, and original package URLs are kept.
"""
import argparse, gzip, json, pathlib, urllib.parse, urllib.request
ROOT=pathlib.Path(__file__).resolve().parent.parent
M_URL='https://raw.githubusercontent.com/keiyoushi/extensions/repo/index.json'
A_URL='https://aidoku-community.github.io/sources/index.min.json'
N_URL='https://0blueyan0.github.io/aidoku-new-zh-sources/index.min.json'
M_IDS={'eu.kanade.tachiyomi.extension.zh.baozimanhua','eu.kanade.tachiyomi.extension.zh.guazimanhua','eu.kanade.tachiyomi.extension.zh.bilimanga','eu.kanade.tachiyomi.extension.zh.baozimhorg','eu.kanade.tachiyomi.extension.zh.dongmanmanhua','eu.kanade.tachiyomi.extension.all.komga','eu.kanade.tachiyomi.extension.all.webtoons','eu.kanade.tachiyomi.extension.zh.mangabz','eu.kanade.tachiyomi.extension.zh.wmanhua','eu.kanade.tachiyomi.extension.all.mangadex','eu.kanade.tachiyomi.extension.zh.mh160'}
A_IDS={'multi.webtoon','zh.baozimanhua','zh.copymanga','zh.mangabz','multi.mangadex'}
N_IDS={'zh.wmanhua'}
# Only source packages whose public homepage was reachable on 2026-12-27.
# Quality, speed and device compatibility remain candidate-stage until confirmed.
def varint(n):
    out=bytearray()
    while n>127: out.append((n&127)|128); n>>=7
    return bytes(out+bytes([n]))
def i(f,n):return varint(f<<3)+varint(int(n))
def b(f,v):
    if isinstance(v,str):v=v.encode()
    return varint(f<<3|2)+varint(len(v))+v
def pick(rows,field,ids):
    selected=[r for r in rows if r[field] in ids]
    if {r[field] for r in selected}!=ids:raise ValueError('upstream omitted a selected source; keep last published index')
    return selected
def write(path,obj):path.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'))+'\n')
def load(url,file):
    if file:return json.loads(pathlib.Path(file).read_text())
    with urllib.request.urlopen(url,timeout=20) as r:return json.load(r)
def run(m,a=None,n=None,mihon_only=False):
    md=ROOT/'curated/mihon'; ad=ROOT/'curated/aidoku'; md.mkdir(parents=True,exist_ok=True); ad.mkdir(parents=True,exist_ok=True)
    ms=pick(m['extensionList']['extensions'],'packageName',M_IDS)
    fingerprint=m['signingKey']; assert len(fingerprint)==64
    ms_data=b''; warnings={'CONTENT_WARNING_UNSPECIFIED':0,'CONTENT_WARNING_SAFE':1,'CONTENT_WARNING_MIXED':2,'CONTENT_WARNING_NSFW':3}
    for e in ms:
        r=e['resources']; assert r['apkUrl'].startswith('https://') and r['jarUrl'].startswith('https://')
        rs=b(1,r['apkUrl'])+b(2,r['iconUrl'])+b(501,r['jarUrl'])
        # Keep original source IDs even for multilingual packages, to preserve reader identity.
        ss=b''
        for s in e['sources']:
            sb=i(1,s['id'])+b(2,s['name'])+b(3,s['language'])+b(4,s['homeUrl'])+b''.join(b(5,u) for u in s.get('mirrorUrls',[]))
            if s.get('message'):sb+=b(7,s['message'])
            ss+=b(8,sb)
        eb=b(1,e['name'])+b(2,e['packageName'])+b(3,rs)+b(4,e['extensionLib'])+i(5,e['versionCode'])+b(6,e['versionName'])+i(7,warnings[e['contentWarning']])+ss
        ms_data+=b(1,eb)
    site='https://github.com/der035/aa-manga-sources'; url='https://raw.githubusercontent.com/der035/aa-manga-sources/main/curated/mihon/index.pb'
    name='AA 中文漫画候选 · Mihon'; (md/'index.pb').write_bytes(gzip.compress(b(1,name)+b(2,'AA')+b(3,fingerprint)+b(4,b(1,site))+b(101,ms_data),mtime=0))
    write(md/'repo.json',{'index_v2':url,'meta':{'name':name,'shortName':'AA','website':site,'signingKeyFingerprint':fingerprint}})
    write(md/'index.json',{'name':name,'badgeLabel':'AA','signingKey':fingerprint,'contact':{'website':site},'extensionList':{'extensions':ms}})
    if mihon_only:
        print('Mihon:',[(e['name'],e['versionName']) for e in ms]);return
    aa=[]
    for index,base,ids in ((a,A_URL,A_IDS),(n,N_URL,N_IDS)):
        for original in pick(index['sources'],'id',ids):
            row=dict(original)
            for f in ('iconURL','downloadURL'):
                row[f]=urllib.parse.urljoin(base,row[f]); assert row[f].startswith(base.rsplit('/',1)[0]+'/')
            aa.append(row)
    assert len({row['id'] for row in aa})==len(aa)
    ai={'name':'AA 中文漫画候选 · Aidoku','sources':aa}; write(ad/'index.min.json',ai); write(ad/'index.json',ai)
    print('Mihon:',[(e['name'],e['versionName']) for e in ms]); print('Aidoku:',[(e['name'],e['version']) for e in aa])
if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('--mihon-file'); p.add_argument('--aidoku-file'); p.add_argument('--newzh-file'); p.add_argument('--mihon-only',action='store_true'); args=p.parse_args(); run(load(M_URL,args.mihon_file),None if args.mihon_only else load(A_URL,args.aidoku_file),None if args.mihon_only else load(N_URL,args.newzh_file),args.mihon_only)
