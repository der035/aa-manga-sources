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
