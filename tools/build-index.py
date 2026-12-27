"""Generate the legacy repository descriptor and gzip-compressed Mihon v2 protobuf.
Schema: https://github.com/mihonapp/tachiyomix/blob/e4d546c/index/index.proto
JAR URL is field 501 per Keiyoushi's published index.proto.
"""
import gzip,json,pathlib,sys
root=pathlib.Path(__file__).resolve().parent.parent
base='https://raw.githubusercontent.com/der035/aa-manga-sources/main/'
site='https://github.com/der035/aa-manga-sources'
fp=sys.argv[1]; assert len(fp)==64 and all(c in '0123456789abcdef' for c in fp)
rows=json.loads((root/'index.min.json').read_text())
for e in rows:
    for s in e['sources']: s['versionId']=1
(root/'index.min.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':'))+'\n')
(root/'index.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
(root/'repo.json').write_text(json.dumps({'index_v2':base+'index.pb','meta':{'name':'AA 开放漫画','shortName':'AA','website':site,'signingKeyFingerprint':fp}},ensure_ascii=False,indent=2)+'\n')
def varint(n):
    assert n>=0
    out=bytearray()
    while n>127:
        out.append((n&127)|128); n>>=7
    return bytes(out+bytes([n]))
def integer(field,value): return varint(field<<3)+varint(value)
def blob(field,value):
    if isinstance(value,str): value=value.encode('utf-8')
    return varint((field<<3)|2)+varint(len(value))+value
extensions=b''
for e in rows:
    apk=e['apk']; j=apk.removesuffix('.apk')+'.jar'; icon=e['pkg']+'.png'
    for path in ['apk/'+apk,'jar/'+j,'icon/'+icon]: assert (root/path).is_file(),path
    resources=blob(1,base+'apk/'+apk)+blob(2,base+'icon/'+icon)+blob(501,base+'jar/'+j)
    sources=b''.join(blob(8,integer(1,int(s['id']))+blob(2,s['name'])+blob(3,s['lang'])+blob(4,s['baseUrl'])) for s in e['sources'])
    extension=blob(1,e['name'].removeprefix('Tachiyomi: '))+blob(2,e['pkg'])+blob(3,resources)+blob(4,'1.4')+integer(5,e['code'])+blob(6,e['version'])+integer(7,1)+sources
    extensions+=blob(1,extension)
index=blob(1,'AA 开放漫画')+blob(2,'AA')+blob(3,fp)+blob(4,blob(1,site))+blob(101,extensions)
(root/'index.pb').write_bytes(gzip.compress(index,mtime=0))
print('Legacy and v2 indexes generated.')
