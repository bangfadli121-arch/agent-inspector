# Cognizant Open Agentic Web Challenge — STATUS (update QA 13 Des 2026 pagi)

Lane: Devpost, $10.000 cash (5k/3k/2k) + kredit Otari, deadline
**11 Jan 2027 23:00 WIB** (16:00 UTC). Pemenang ~19 Jan 2027.

## Verifikasi rules (dibaca resmi 12 Des 2026)
- Gratis (no purchase necessary), solo boleh (individuals), umur mayoritas.
- Indonesia TIDAK di daftar terlarang (Brazil, Quebec, Russia, Crimea, Cuba,
  Iran, Korea Utara, sanksi OFAC).
- Deliverable: URL publik situs agentic berisi .json jaringan agen +
  runtime browser + antarmuka (+ opsional konfigurasi LLM/key), deskripsi
  teks, screenshot, video YouTube <2 menit **dengan entrant sendiri
  menjelaskan (bukan AI)**. Otari opsional (email + feedback bila dipakai).
- Rubrik: Technological Implementation, Design, Potential Impact,
  Quality of the Idea.
- Sumber: cognizant-agenticweb.devpost.com + /rules; spec MVP Profile 0.3
  di github.com/cognizant-ai-labs/agentic-web (docs/worldwide_agentic_web_mvp_spec.md).

## Yang jadi malam ini: Agent Inspector
Alat cek kepatuhan/trust untuk situs agentic lain — tempel URL, dapat grade
A–F (0–100) dari 8 cek berbobot + bukti per cek + graf agen + fix list.
Situsnya sendiri agentic: manifest + `agent_inspector.network.json`
(front `inspector_front` + spesialis `spec_coach`, HOCON source), runtime
browser resmi (Apache-2.0, disalin utuh), 3 site action read-only
(`inspect_site`, `inspect_self`, `get_inspector_state`), bridge supaya
situs agen lain bisa memanggil network ini. BYOK Otari/OpenRouter;
inspector manual jalan tanpa key.

## Bukti uji (12 Des 2026)
- build_network.mjs: OK, --check OK, tanpa warning.
- `node --test "tests/*.test.mjs"`: 4/4 pass (URL resolution, self-grade
  A/100, situs rusak dapat fix list, manifest→definition flow).
- serve_site lokal: manifest 200 + `Access-Control-Allow-Origin: *`.
- check_partner `http://127.0.0.1:8091/agent_inspector`: OK, bisa dipanggil
  situs lain; bridge membagikan 3 read ke semua caller.
- Screenshot: `screenshots/home.png`, `screenshots/report.png` (self-inspect
  grade A 100/100, runtime boot, "3 website actions connected", badge
  API key required = BYOK sesuai desain).
- Repo lokal siap push: commit awal ada, LICENSE Apache-2.0, README,
  DEVPOST-DRAFT.md (writeup + skrip video <2 menit).

## Deploy (12 Des 2026 21:42 WIB)
- Repo publik: https://github.com/bangfadli121-arch/agent-inspector
  (63 file, commit 312abdd, branch main).
- URL publik GitHub Pages: https://bangfadli121-arch.github.io/agent-inspector/
- Terverifikasi fetch: halaman utama 200 (3.810 byte),
  `agent-manifest.json` 200 (2.151 byte) CORS `*`,
  `agent_inspector.network.json` 200 (5.713 byte) CORS `*`.

## QA + polish 13 Des 2026 pagi
- Live terverifikasi ulang: halaman utama, agent-manifest.json,
  agent_inspector.network.json, inspector.js, site-actions.js semua 200;
  manifest CORS `Access-Control-Allow-Origin: *`.
- Inspect live pakai core asli: situs sendiri A/100 (8/8 cek PASS),
  example.com F/0 + 8 fix + manifestError 404 jujur.
- Bug nyata ditemukan + diperbaiki: URL base tanpa slash akhir
  (mis. bangfadli121-arch.github.io/agent-inspector) salah dibaca sebagai
  nama network -> grade F palsu; sekarang retry sekali sebagai base -> A/100.
- Fetch timeout 12 detik (situs lambat tidak menggantung UI), cek agents
  multi-network tidak lagi ketimpa network terakhir, manifest array ditolak.
- Polish: link shareable report di hasil, og/canonical meta.
- Tes 7/7 pass (3 tes regresi baru). Draf Devpost final siap paste +
  checklist form + urutan screenshot di DEVPOST-DRAFT.md.

## Belum / blocker
1. Deploy selesai (lihat di atas).
2. **Video: visual bisu 91,68 detik selesai** (video/demo-visual.mp4 +
   TIMING.md); tinggal voice note fadli sendiri (narasi AI dilarang),
   lalu rakit + tunjukkan ke fadli sebelum upload.
3. Belum register/join hackathon di Devpost, belum submit (sesuai tugas).
4. Chat agen belum diuji end-to-end dengan key asli (butuh key Otari/OpenRouter
   milik pengunjung; jangan pakai key fadli tanpa kata dia).

## Langkah berikut
1. Selesai 12 Des 2026: repo ter-push, GitHub Pages live, URL publik +
   manifest + network terverifikasi 200 + CORS `*`.
2. Fadli: rekam video <2 menit pakai skrip, upload YouTube publik.
3. Join hackathon Devpost, isi submission dari DEVPOST-DRAFT.md, submit
   sebelum 11 Jan 2027 23:00 WIB (minta kata fadli dulu).
4. Opsional penguat: directory mode, badge embed, daftar ke Agentic
   Websites list di repo spec (PR).

## Peluang jujur
Sedang-rendah: hanya 3 pemenang cash. Kekuatan: alat komunitas yang
langsung berguna untuk kriteria Potential Impact + implementasi spec
penuh (manifest, network, runtime, actions, bridge, BYOK) dan bisa
dipanggil situs lain. Kelemahan: belum ada user/traction, video menunggu voice fadli.
