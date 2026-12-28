"""Build the fixed Tamdok registry from original packages; no comic content hosted."""
import argparse, json, pathlib, urllib.parse, urllib.request, zipfile
ROOT=pathlib.Path(__file__).resolve().parent.parent
COMMUNITY='https://tamdok-mangareader.github.io/sources-community/index.min.json'
AIX=ROOT/'curated/aidoku/index.min.json'
BASE='https://raw.githubusercontent.com/der035/aa-manga-sources/main/curated/tamdok/'
COPY_FIXED='zh.copymanga-v25-tamdok-compat.aix'
BAOZI_NATIVE='zh.baozimanhua.tamdok-v1.tamdok'
BAOZI_METADATA_FIXED='zh.baozimanhua-v8-tamdok-metadata.aix'
AA_KOMGA_NATIVE='server.aakomga.tamdok-v1.tamdok'
def load(file):
    if file:return json.loads(pathlib.Path(file).read_text())
    with urllib.request.urlopen(COMMUNITY,timeout=15) as r:return json.load(r)
def build(community):
    rows=[]
    def add(s, base=None):
        s=dict(s)
        if base:
            for f in ('iconURL','downloadURL'):
                if s.get(f):s[f]=urllib.parse.urljoin(base,s[f])
        assert s['downloadURL'].startswith('https://')
        assert not any(x['id']==s['id'] for x in rows)
        rows.append(s)
    aidoku={s['id']:s for s in json.loads(AIX.read_text())['sources']}
    # Keep the original W AIX id; never silently replace it with a new native id.
    add(aidoku['zh.wmanhua'])
    add(next(s for s in community['sources'] if s['id']=='en.mangadex.tamdok'),COMMUNITY)
    # Original native Taiwan WEBTOON catalog; keep its upstream ID and package URLs.
    webtoon=next(s for s in community['sources'] if s['id']=='multi.webtoon.tamdok')
    assert 'zh-Hant' in webtoon['languages'] and webtoon['contentRating']==0
    add(webtoon,COMMUNITY)
    # Keep original AIX for existing libraries; add a clearly named optional native test with distinct source ID.
    with zipfile.ZipFile(ROOT/'curated/tamdok/sources'/BAOZI_NATIVE) as z:
        info=json.loads(z.read('Payload/source.json'))['info'];assert info['id']=='zh.baozimanhua.tamdok'
    add({'id':info['id'],'name':info['name'],'version':info['version'],'downloadURL':BASE+'sources/'+BAOZI_NATIVE,'languages':info['languages'],'contentRating':info['contentRating'],'baseURL':info['url'],'minAppVersion':info['minAppVersion']})
    # Tamdok compatibility fork of original v7 only; preserve source/chapter keys.
    # Original Aidoku registry and original v7 URL remain unchanged.
    baozi=dict(aidoku['zh.baozimanhua']);assert baozi['version']==7
    with zipfile.ZipFile(ROOT/'curated/tamdok/sources'/BAOZI_METADATA_FIXED) as z:
        info=json.loads(z.read('Payload/source.json'))['info']
        assert info['id']==baozi['id'] and info['version']==8
    baozi.update(version=8,downloadURL=BASE+'sources/'+BAOZI_METADATA_FIXED)
    add(baozi)
    # Compatibility fork: only the original v24 payload, with a url default.
    # Stop on upstream changes, rather than silently overwrite the fork.
    copy=dict(aidoku['zh.copymanga']);assert copy['version']==24
    with zipfile.ZipFile(ROOT/'curated/tamdok/sources'/COPY_FIXED) as z:
        info=json.loads(z.read('Payload/source.json'))['info']
        assert info['id']==copy['id'] and info['version']==25
    copy.update(version=25,downloadURL=BASE+'sources/'+COPY_FIXED,iconURL=BASE+'icons/zh.copymanga-v25.png')
    add(copy)
    # Independent native authenticated reader for user-configured private Komga.
    # No address or credential is embedded in its manifest.
    with zipfile.ZipFile(ROOT/'curated/tamdok/sources'/AA_KOMGA_NATIVE) as z:
        manifest=json.loads(z.read('Payload/source.json'));info=manifest['info']
        assert info['id']=='server.aakomga.tamdok' and info['version']==1
        assert all(item.get('default')=='' for group in manifest['settings'] for item in group['items'])
    add({'id':info['id'],'name':info['name'],'version':info['version'],'iconURL':BASE+'icons/server.aakomga.tamdok-v1.png','downloadURL':BASE+'sources/'+AA_KOMGA_NATIVE,'languages':info['languages'],'contentRating':info['contentRating'],'baseURL':info['url'],'minAppVersion':info['minAppVersion']})
    # Independent Baozi AIX candidates; same-ID variants remain outside the live registry.
    for candidate in json.loads((ROOT/'curated/tamdok/baozi-test-candidates.json').read_text()):
        add(candidate)
    out=ROOT/'curated/tamdok';out.mkdir(parents=True,exist_ok=True)
    content=json.dumps({'name':'AA 中文漫画 · Tamdok','sources':rows},ensure_ascii=False,separators=(',',':'))+'\n'
    (out/'index.min.json').write_text(content);(out/'index.json').write_text(content)
    print([(x['name'],x['id'],x['version']) for x in rows])
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--community-file');a=p.parse_args();build(load(a.community_file))
