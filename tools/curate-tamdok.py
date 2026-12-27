"""Build the fixed Tamdok registry from original packages; no comic content hosted."""
import argparse, json, pathlib, urllib.parse, urllib.request
ROOT=pathlib.Path(__file__).resolve().parent.parent
COMMUNITY='https://tamdok-mangareader.github.io/sources-community/index.min.json'
AIX=ROOT/'curated/aidoku/index.min.json'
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
    for id in ('zh.baozimanhua','zh.copymanga'):add(aidoku[id])
    out=ROOT/'curated/tamdok';out.mkdir(parents=True,exist_ok=True)
    content=json.dumps({'name':'AA 中文漫画 · Tamdok','sources':rows},ensure_ascii=False,separators=(',',':'))+'\n'
    (out/'index.min.json').write_text(content);(out/'index.json').write_text(content)
    print([(x['name'],x['id'],x['version']) for x in rows])
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--community-file');a=p.parse_args();build(load(a.community_file))
