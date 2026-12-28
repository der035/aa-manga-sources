# Tamdok diagnostic local proof of concept

No production change. The original AA Komga source remains unmodified.

Official Tamdok source types: https://github.com/Tamdok-MangaReader/sources-community/blob/main/types/tamdok.d.ts
Runtime: https://gitlab.com/SolsticeLeaf/Tamdok/-/blob/main/parsers/tamdok/runtime/index.ts

Official context includes request/defaults/files/cookies, not an export/log API.
The verified implementation of defaults.set only writes a module-level in-memory
Map, so this buffer is volatile and external agents cannot inspect it directly.
Console is not a documented source diagnostics readback interface.

The helper is intentionally not deployed: default opt-out, 32-event ring,
strict enums and numeric fields, hostname only, no request paths or credentials,
no console/collector/upload. The synthetic Node test proves event behavior, not
iPhone transport, persistence, or remote readback. Source functions may wrap
individual known API stages with measured(), but cannot observe page loads the
host performs after handing off Page.headers/url. Existing Loon network telemetry
is the practical direct network diagnosis path; only use domain/status/latency
or bounded counts, redact any query/path/credentials/bodies.

## Mock-only private POST proof

The public API defines ctx.request.post(url, RequestInit). The actual
createRequest/performRequest implementation sets method POST and forwards body,
headers, sourceBaseUrl and other RequestInit properties to sharedFetch. POST
defaults to a single attempt. A user-configured valid HTTPS private LAN/
Tailnet destination is technically plausible; device network permission and TLS
validation have not been tested. There is no new deployment.

sendMockable() requires both explicit diagnostics and diagnosticUpload settings,
a configured private IPv4/Tailnet HTTPS /diagnostics URL (no credentials,
query/fragment, public host or redirection), and only posts the bounded sanitized
JSON event array. The mocked transport test proves no sends by default; rejects
public target; only explicit opt-in produces one post with exact fields
(source,stage,host,status,elapsed_ms,count,error). Failure retains the ring,
success clears it. Credentials are omitted and no source auth header is passed.
The actual host HTTP layer may add destination-scoped clearance cookies or other
headers; this is a reason to validate on device before any deployment, not to
claim guaranteed cookie-free transport. Do not expose a public endpoint or
schedule automatic upload until user approves the destination and real flow.

## Native source review
MangaDex v4 official package already maps zh-Hans/zh-Hant to zh/zh-hk,
filters search for available translations and pages the chapter feed at 500.
The settings default to English and showing unavailable chapters; configure
Languages to zh-Hans,zh-Hant and disable Show Unavailable Chapters.
No library IDs change. No source rewrite: upstream repository has no declared
license. Existing latest-pagination and console-path issues are noted but not
patched. Local diagnostics helper serializes its bounded ring and explicit
upload to avoid lost events on concurrent source calls; defaults-read failures
cannot break reading. This remains a non-production prototype.
