# AA MangaDex Chinese native candidate

2026-12-29 Beijing. Isolated from the working Pepper & Carrot production source. No app installation, subscription update, content download, or private reading log upload performed.

- Official non-commercial API: https://gitlab.com/mangadex-pub/mangadex-api-docs/-/blob/main/index.md
- Image network obligations: https://gitlab.com/mangadex-pub/mangadex-api-docs/-/blob/main/04-chapter/retrieving-chapter.md
- Search uses availableTranslatedLanguage[]=zh,zh-hk, hasAvailableChapters=true and safe rating. Home prioritizes Korean originals. Exclude unavailable/external or non-Chinese chapters. Stable chapter UUIDs, group credit, original image descriptors, bounded paging, no automatic retries, no private fields in diagnostics.
- Actual API: 1,003 Chinese-filtered safe titles, 22 Korean originals, with the three example Korean public feeds containing 28/8/2 Chinese chapter records. Real SDK emulator: home 22 items, one title detail with cover descriptor and 3 zh-Hant chapter records. Current API omits state on public feeds; `isUnavailable` is honored. All image descriptor tests are mocks, no content fetched.
- Three normal at-home metadata samples returned community CDN descriptors (76/81/47 pages). Official documentation requires accurate per-image success/failure reports for community CDN, so candidate refuses those URLs pending verified Suwatte image lifecycle support. Does not substitute CDN, bypass limits or claim reader/download works.
- Keep out of the production source index until image reporting, actual permitted body and offline download are verified. Original Pepper & Carrot is unchanged and phone reading/download/offline passed on Dec 29.

Build/test:
```
./node_modules/.bin/tsc --noEmit
./node_modules/.bin/esbuild src/sources/aa-mangadex-zh/index.ts --bundle --platform=node --format=cjs --external:@suwatte/toolchain/* --outfile=build/mangadex-test/sources/aa-mangadex-zh/index.js
node mangadex-test.cjs
./node_modules/.bin/suwatte build -f build/mangadex-catalog
```

## v1.01 transport follow-up
Official Suwatte HttpClient docs: https://www.suwatte.app/developers/networking/. Candidate uses a separate API client, source-owned image client, and distinct official MangaDex community CDN report client. HTTPS allowed hosts and exact image path are validated; no CDN substitution. Reports contain the documented URL, observed success, cache status, bytes and duration solely to the official MangaDex reporting endpoint. No unrelated diagnostic upload. Actual response/transport failure reporting is executed by the observed request method; iOS host dispatch to that method is still unverified. Mock tests cover 200, 403, 429, invalid MIME, network socket failure, report exact-once, no report for official CDN, no content URL in local logs. Actual official metadata via SDK v1.01: 22 Korean titles, one title 3 Chinese chapters, first chapter 5 page descriptors; no body downloaded. Companion open-licensed phone test `zh-hans.aapeppercarrot.netdiag` checks whether the app genuinely calls the observed method. Keep this candidate out of the active subscription until confirmed. Do not mistake response-only interception for complete reporting support.

Owner requested the real catalogue be available now; v1.01 is an optional live-source candidate in the existing registry, not a claim of phone acceptance. No real manga image was fetched in the validation; metadata/page-descriptor tests and mock official report tests passed. The original two sources are not replaced.
