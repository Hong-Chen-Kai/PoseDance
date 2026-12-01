PoseDance 1201 transport review candidate
Base: master 7d4147ca5fd4a4527b796203ee73053ac493b7a8 (1126 Pages)
Public performance test; not final stability acceptance. No dance/BPM qualification changed.

Pure static hosting:
1. Upload the contents of this package folder to a website directory.
2. Open index.html through HTTP/HTTPS. HTTPS is required for normal remote Worker/crypto/Cache Storage use.
3. No Node.js, SSH, root account, server framework, rewrite or admin configuration is required.
4. Keep original file names and relative directories; spaces in the parent directory work.
5. Existing Three.js CDN and YouTube availability are still required. This is not a fully offline app.
6. .xbgz and .jgz are opaque compressed files; app code verifies compressed SHA256 and decompresses in a Worker.
   Do not manually decompress these files. If a host blocks an extension or automatically transforms its bytes,
   use performance-test.html to record the actual HTTP/hash failure before deciding a packaging adaptation.

Black-box comparison:
- Open performance-test.html at each host.
- Choose the same style and Mesh/Joints. Run once, then again, retaining JSON output.
- Cache Storage may persist from previous visits. Use a fresh browser profile for a cold test.
- For actual playback, open index.html, choose the same style/BPM, input the same YouTube URL.
- Inspect in-memory window.poseDance.inspect() for clock, displayed mode, buffer seconds, bytes, download rate,
  cache hits, decoded cache, queue and bounded diagnostic records. No telemetry is uploaded.
- Compare cold and warm behavior; distinguish desired mesh from temporary skeleton while mesh loads.
- No hardware/bandwidth specifications or server admin changes are needed.
- Browser-reported JS heap and known geometry bytes are estimates, not total RAM/GPU memory or physical AV delay.

Cache limits:
Decoded playback: 4 physical chunks total. Rolling graph Queue: 8.
Packed RAM: 24 MiB. Pending storage writes: 16 MiB.
Cache Storage: min(192 MiB, 20 percent of browser origin quota), failure falls back to RAM/network.
Network: at most 2 assets, at most 1 large Mesh asset; small skeleton assets take priority.
Only the selected style and deterministic upcoming graph are prefetched.

Inventories:
PUBLIC_MANIFEST.json and RELEASE_1126.json remain original 1126 baseline records.
TRANSPORT_MANIFEST.json is the current candidate inventory, excluding itself.
stream-assets.json maps original mesh SHA to bit-identical derived 24-joint/Root sidecars.
ATTRIBUTION.md is unchanged and remains applicable.

1201 Pages publication: only module/JSON cache-version URLs and release records changed from approved candidate.
PERFORMANCE_1201.json preserves benchmark scopes; post-deployment evidence is archived separately.
