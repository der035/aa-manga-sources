Independent AA private Komga native Tamdok source, not derived from the unlicensed upstream official extension. API contract references:
- https://komga.org/docs/openapi/komga-api/
- https://komga.org/docs/openapi/get-series/
- https://komga.org/docs/openapi/get-series-thumbnail/
- https://komga.org/docs/openapi/get-book-pages/
- https://komga.org/docs/openapi/get-book-page-by-number/
- https://github.com/Tamdok-MangaReader/sources-community/blob/main/types/tamdok.d.ts
User supplies their own server root URL and existing authorized API key. No built-in endpoints or credentials. Read-only catalogue API and direct original image page URL; no sync, collection modification, remote downloads or network configuration. API key only in per-request headers. Cover cache via native binary API. Test candidate until verified on iPhone.
