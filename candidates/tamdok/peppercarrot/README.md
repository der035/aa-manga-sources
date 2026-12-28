# AA Pepper & Carrot native Tamdok candidate (not published)
Unique ID zh-hans.aapeppercarrot.tamdok, v1, native JS, no AIX.
Independent code using the author's public JSON index and official page path,
reusing our own Suwatte implementation and local diagnostic helper. No existing
ID, repository, or subscription changes; no diagnostic receiver/upload.
Author David Revoy, CC BY 4.0 (https://www.peppercarrot.com/en/about/index.html),
original translator credits remain in unaltered artwork.
 
Test: Node source exports exercised (home/search/details/chapter/page/listing).
Existing official cached metadata yields 39 Chinese episodes, EP1 four pages.
Synthetic HTTP 403/429/network/invalid format rejected; default diagnostics off,
32 records maximum, no title/query/path/token/body logged. No remote retries.
Live ordinary author-site HTTP 200 application/json 39 Chinese episodes.
One licensed EP1 low-resolution image returned HTTP 200 image/jpeg, 442250 bytes,
1200×1660; Pillow verify and full decode in memory, not saved.
Real Tamdok iOS runtime, install, rendering, download and diagnostics listing
still require actual on-device acceptance. This is an actual free Chinese
open comic test, not claimed evidence of Korean webtoon catalogue availability.
