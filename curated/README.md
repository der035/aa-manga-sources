# AA Chinese manga candidate index
This is an independently curated metadata index, not a new mirror of comic content. No comics or copyrighted recordings are hosted. All extension IDs, versions, upstream package URLs and Mihon signing fingerprint are preserved. Use only sources and content that you are authorized to access. No anti-bot, login, watermark or paywall bypass is implemented.

- Mihon/Tachimanga: `curated/mihon/index.pb` (original Keiyoushi packages, original signing key).
- Exia/Aidoku: `curated/aidoku/index.min.json` (original Aidoku Community packages, original IDs).
- Selection: public homepages reachable on 2026-12-27. This is candidate-stage, not a guarantee of chapter access, download speed, resolution or absence of watermarks. Exia's published Nov 26 compatibility results are an additional screening signal only. We do not automatically disable or delete a source on one failed probe.
- Rejected for initial curation: the tested Baozi Mihon homepage returned 403, Komiic returned a challenge page; no alternate bypass was attempted. Aidoku Baozi uses a different publicly accessible home URL in the original official community index.
- Upstream code and package ownership: [Keiyoushi](https://github.com/keiyoushi/extensions-source), [Aidoku Community](https://github.com/Aidoku-Community/sources). No upstream code or binaries are repackaged here; the indexes refer to the original distribution URLs.

## 2026-12-27, second pass: free-access candidates

- Added W Manhua from the original Keiyoushi package and the separately maintained [0BlueYan0 Aidoku source](https://github.com/0BlueYan0/aidoku-new-zh-sources). Its Korean catalogue and three individual public chapter pages responded HTTP 200 without an account; the login prompt in those samples was for comments, not reading. W Manga is a third-party source; use only authorised content. Native iOS reader and offline download are not yet verified. The Aidoku source declares minimum app version 0.8.3; Exia runtime support remains unconfirmed.
- Added MangaDex from the original packages as a limited free-access fallback; public metadata API returned 17 Simplified Chinese and 7 Traditional Chinese Korean-language titles under the tested safe/suggestive filters, not necessarily unique across languages. Original source IDs and versions retained.
- Excluded fee-first platforms, sign-in/verification-dependent probes, adult-focused catalogs and redundant package variants. Previous sources remain available to protect libraries and downloads. No content, keys, or paywall/anti-bot bypass included.
- This pass validated publicly accessible catalog and reader metadata, and HTTP 200 for all six new APK/JAR/AIX package URLs. It did not measure a full chapter download or verify image quality or watermark status in either app.

## 2026-12-27 wide discovery pass, active Tachimanga catalog only

Added the original Keiyoushi Manhua160 1.6.4 as an optional candidate: ordinary website responses HTTP 200 for the public title pages of Omniscient Reader and Murim Login and a public reader page; no login or payment markers in those samples. Original APK/JAR both returned HTTP 200. The site can have incomplete/outdated catalogs (Omniscient Reader listing duplicates another candidate and appeared stale), so this is not an assertion of fast or complete offline reading. Avoid adding duplicate same-catalog mirrors. Exia is frozen and retained for existing libraries; `--mihon-only` updates Tachimanga without modifying its old Aidoku list.

## 2026-12-28 focused Baozi / Kala / Copy review

Added original Keiyoushi GoDa / Baozi.org v1.6.40, stable source ID 774030471139699415: ordinary public homepage and popular catalog responded HTTP 200 with 18 title cards; upstream APK/JAR downloads returned HTTP 200 and valid ZIP containers, original signing fingerprint unchanged. This is catalog/package validation, not a claim of full chapter reading or offline download. Keep existing sources/data, and use only authorized content.

Not promoted to the active index: Baozi standard v1.6.35 returned HTTP 403 at its default homepage; Kala MangaDock v1.4.2 returned a Cloudflare access restriction at its declared site; Copy Manga Keiyoushi v1.6.3 homepage reachable but its declared public catalog API returned zero popular, latest and search results. Recent third-party CopyManga v1.6.90 and Baozi+ v1.6.9 publish APK only, with no verified Tachimanga JAR and different repository identity; not merged. Existing Tamdok Baozi and Copy compatibility IDs are preserved; no new verified native replacement.

## 2026-12-28 BiliManga candidate

Added original Keiyoushi BiliManga 1.6.20 (source ID 7289707411592168382), distinct from the legacy 1.4.6 APK. The user confirmed that no legacy Bili library or downloads need preserving. The normal public catalog returned HTTP 200 from two network environments, with 93 chapter elements; the upstream parser matches the catalog structure. JAR signature and all 163 file digests verified; original signer matches the repository. Device reading and downloads are not yet verified. Existing eight packages and all other source IDs remain unchanged.

## 2026-12-28 sequential candidate testing

Added original Keiyoushi Guazimanhua 1.6.8 (source ID 9103931521355991619) as a device-test candidate. Normal public popular/latest directories returned HTTP 200 with 36 cards each; public searches matched both user representative titles. JAR CMS signature and 102 file digests passed with the unchanged upstream signer. This is metadata/package verification only; actual chapters, reading and offline download are not claimed verified. All nine existing sources remain unchanged.

## 2026-12-28 Baozi variant testing

Added original Keiyoushi Baozi Manhua 1.6.35, source ID 5724751873601868259, as a separate candidate alongside GoDa 1.6.40. JAR CMS and 141 file digests verified. Default mirror returned 403; other declared public mirror front pages were reachable, but actual reading/CDN remains unverified. Five independent legacy AIX packages were appended to Tamdok for user-requested comparative testing. Each original archive passed ZIP, source ID/version and WASM header validation; no claim of runtime compatibility or reading. Existing IDs unchanged. Same-ID different signer/version packages (including G站 v4/v9) are kept in the audit rather than overwritten. Exia unchanged.

**Tamdok rollback, 2026-12-28 22:48:** User reported the app would not open after the five AIX candidates were listed. Restored the previous seven-entry registry byte-for-byte, preserving all existing source IDs and leaving the candidate manifest outside the live registry. Tachimanga remains unchanged. Device crash recovery is not yet confirmed.
