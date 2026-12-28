# AA Chinese manga candidate registry for Tamdok

Fixed registry: `https://raw.githubusercontent.com/der035/aa-manga-sources/main/curated/tamdok/index.min.json`.

Tamdok supports native `.tamdok` sources and best-effort Aidoku `.aix` compatibility; see [Tamdok documentation](https://github.com/Tamdok-MangaReader/Tamdok#sources). This registry is deliberately small, free-access candidates only. It normally references original source files. A documented Tamdok-only compatibility package is provided for Copy Manga. All IDs are preserved.

- **W漫畫** — original 0BlueYan0 MIT-licensed Aidoku source v2, public catalog and chapter metadata responded HTTP 200 on the user's computer. An independent ordinary-network test encountered 403, so no new native package is published and runtime stability remains unconfirmed.
- **MangaDex** — original Tamdok Community native JS v4; package ZIP, manifest ID/version, and public Chinese-language catalog metadata verified. A limited backup source for Chinese Korean titles.
- **包子漫畫** — original Aidoku Community AIX; the on-device reader returned No pages, so the active routing correction is under test.
- **拷貝漫畫** — Tamdok-only v25 compatibility repack of upstream AIX v24: explicitly initializes original `url` default `https://www.copy5000.com`. Identical WASM, existing settings and source ID; actual Tamdok settings parser accepts the added string. See `compat/copymanga/NOTICE.txt`; licensed MIT. This is not an upstream release. Upstream v25 may collide; future updates require explicit reconciliation. Native phone reading remains unverified. Other client indexes still use upstream v24.

No paid-first source, login bypass, challenge bypass, comic files, or user credentials are included. Follow site terms and read content you are authorised to access. Actual download speed, availability, and watermarks in Tamdok require on-device testing. Do not automatically replace installed source IDs or remove existing downloads.

Upstream: [Tamdok sources-community](https://github.com/Tamdok-MangaReader/sources-community), [Aidoku Community](https://github.com/Aidoku-Community/sources), [0BlueYan0](https://github.com/0BlueYan0/aidoku-new-zh-sources).

## Optional Baozi native JavaScript test (2026-12-27)

`zh.baozimanhua.tamdok` v1 is a distinct, clearly labelled experimental source; keep the original AIX installed and do not migrate or delete libraries. Source, MIT attribution and fixtures: `../../tamdok-src/baozi/`. Simulated list/search, chapter keys, normal redirects and page extraction pass; ordinary public homepage, search and title metadata returned HTTP 200 (108 cards, 10 search cards, 357 chapter links). Earlier public chapter contained 50 page descriptors; a later ordinary request returned HTTP 403 and was stopped. No anti-bot, price, login or encryption bypass or image downloads. This does not establish stable reading or download speed. Copy Manga native rewrite is currently blocked by access restrictions and encrypted chapter handling; existing URL-setting compatibility package remains available, but Tamdok reported a separate get_home layout deserialisation error.

2026-12-29: optional independent `AA 开放漫画 · 原生测试` (`zh-hans.aapeppercarrot.tamdok` v1, minimum 1.4.0). Native JS only, no AIX. Author David Revoy, CC BY 4.0. Real 39 Chinese episode descriptors, one 442250-byte JPEG verified/decoded; mocked 403/429/network tests and bounded opt-in local diagnostics passed. On-device install/read/download pending. Existing seven entries preserved.
