import pathlib, json, zipfile, hashlib, copy
p=pathlib.Path('.')
original=p/'original.aix'
fixed=p/'zh.copymanga-v25-tamdok-compat.aix'
with zipfile.ZipFile(original) as z:
    files={name:z.read(name) for name in z.namelist()}
assert set(files)=={'Payload/source.json','Payload/settings.json','Payload/main.wasm','Payload/filters.json','Payload/icon.png'}
manifest=json.loads(files['Payload/source.json'])
settings=json.loads(files['Payload/settings.json'])
assert manifest['info']['id']=='zh.copymanga' and manifest['info']['version']==24
url='https://www.copy5000.com'
assert manifest['info']['urls'][0]==url and manifest['config']['allowsBaseUrlSelect'] is True
assert not any(item.get('key',item.get('id'))=='url' for group in settings for item in group.get('items',[]))
new_manifest=copy.deepcopy(manifest)
new_manifest['info']['version']=25
new_settings=copy.deepcopy(settings)
new_settings.insert(0,{'type':'group','title':'站點網址','footer':'Tamdok 相容設定；使用原始套件的第一個網址。','items':[{'type':'select','key':'url','title':'站點網址','titles':['原始網址（copy5000.com）'],'values':[url],'default':url}]})
updated=dict(files)
updated['Payload/source.json']=(json.dumps(new_manifest,ensure_ascii=False,indent=2)+'\n').encode()
updated['Payload/settings.json']=(json.dumps(new_settings,ensure_ascii=False,indent=2)+'\n').encode()
updated['LICENSE-MIT']=(p/'LICENSE-MIT').read_bytes()
notice='''Copy Manga (zh.copymanga) — Tamdok compatibility repack.
Original source copyright 2025 Aidoku community source contributors.
Original source: https://github.com/Aidoku-Community/sources/tree/main/sources/zh.copymanga
Original distributed package: https://aidoku-community.github.io/sources/sources/zh.copymanga-v24.aix
Licensed here under MIT (included).
Changes: packages original WASM unmodified; exposes the original first manifest URL as an explicit string default in settings and changes source manifest version 24 to 25.
For Tamdok-specific use only. This is not an upstream release; matching upstream releases may share version 25. Keep source identity unchanged; never add a second Copy Manga entry, change endpoints, or use this compatibility repack in Aidoku/Exia.
No claim of tested reading, downloads, availability, or access to any particular comic. Respect source access controls and authorizations.
'''
(p/'NOTICE.txt').write_text(notice)
updated['NOTICE.txt']=notice.encode()
with zipfile.ZipFile(fixed,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for name,data in updated.items():z.writestr(name,data)
with zipfile.ZipFile(fixed) as z:
    assert z.testzip() is None
    assert len(z.namelist())==len(set(z.namelist()))
    m=json.loads(z.read('Payload/source.json'))
    s=json.loads(z.read('Payload/settings.json'))
    expected=copy.deepcopy(manifest); expected['info']['version']=25
    assert m==expected
    assert s[1:]==settings
    assert len(s[0]['items'])==1
    item=s[0]['items'][0]
    assert item['type']=='select' and item['key']=='url' and item['default']==url and item['values']==[url] and len(item['titles'])==1
    for n in ('Payload/main.wasm','Payload/filters.json','Payload/icon.png'):
        assert z.read(n)==files[n]
    assert z.read('LICENSE-MIT')==(p/'LICENSE-MIT').read_bytes()
print('original_sha256:',hashlib.sha256(original.read_bytes()).hexdigest())
print('patched_sha256:',hashlib.sha256(fixed.read_bytes()).hexdigest())
print('wasm_sha256 both:',hashlib.sha256(files['Payload/main.wasm']).hexdigest())
print('patched_bytes:',fixed.stat().st_size)
(p/'manifest.json').write_text(json.dumps(new_manifest,ensure_ascii=False,indent=2)+'\n')
(p/'settings.json').write_text(json.dumps(new_settings,ensure_ascii=False,indent=2)+'\n')
(p/'icon.png').write_bytes(files['Payload/icon.png'])
