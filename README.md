# AA open manga — Pepper&Carrot 中文
Unofficial test extension for legacy Mihon/Tachiyomi extension API 1.4. APK version 1.4.1. 
Comic art by David Revoy; credits for translation included in comics. Creative Commons Attribution 4.0 International (CC BY 4.0): https://creativecommons.org/licenses/by/4.0/ . Original: https://www.peppercarrot.com/cn/
No comic files bundled. The extension reads the official https://www.peppercarrot.com/en/documentation/130_API.html public index and generates low-res Chinese page and credit URLs; no intermediary server or scraper is needed for reading. 
Tachimanga: Browser → Extensions → + → select the signed APK. Exia: Settings → Sources → Add Sources → Manga Extensions → HTTPS repository: https://raw.githubusercontent.com/der035/aa-manga-sources/main/index.pb (legacy: index.min.json). A local test does not establish compatibility with either iOS runtime. Source code compiled against official tachiyomiorg/extensions-lib tag 1.4.2, only the extension's Dex is shipped. 

## Exia alternative
Exia currently accepts only Keiyoushi Mihon repositories. This standalone Aidoku-format companion uses the same official Pepper&Carrot API, hosted at https://raw.githubusercontent.com/der035/aa-manga-sources/main/aidoku/index.min.json . Build passed; Exia runtime compatibility requires device testing.
