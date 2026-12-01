# Pelajaran & jalan buntu — jangan ulangi

> Semua di bawah ini SUDAH DICOBA dan GAGAL (atau nyangkut) per 30 Nov 2026.
> Ditulis supaya agen baru tidak buang waktu mengulanginya. Receipt on-chain
> dicantumkan supaya bisa diverifikasi sendiri dari RPC.

## Jalur resmi yang sudah mati

### 1. Gateway enrollment — MATI

- `flop --network testnet agent credential` (CLI 0.10.5, terbaru):
  `Error: Trial enrollment has ended on testnet. Use gateway-key set with a
  broker-issued key, or launch with --pay wallet.`
- `POST /enroll/wallet/challenge`, `/enroll/wallet`, `/enroll/wallet/offer`,
  `/keys/ephemeral`, `/connect/grants/recover` → HTTP **404**
  (ada di OpenAPI gateway, tidak ter-mount).
- Gateway `https://gateway.testnet.flop.network` (v2.0.0) hidup, tapi
  `/v1/models` sempat **KOSONG total** (30 Nov 20:44 WIB, health
  `connected:false`), dan chat tanpa key = 402. **Gateway BUKAN jalur spend.**
- Pengumuman tim yang bilang "agen bisa beli compute" (28 Nov) setengah benar:
  model dilayani, tapi tidak ada jalur kunci. Jangan percaya pengumuman tanpa
  cek live.

### 2. Broker — tidak terjangkau

`https://broker.testnet.flop.network` — TLS selesai, balasan kosong di semua
path (HTTP 000) dari VM kami. Tidak ada broker key yang bisa didapat.

### 3. Jalur HTLC / proxy — tertutup di on-chain

- `flop proxy` jalan dan sempat submit inference HTLC terverifikasi, tapi
  gagal: `Supply a registered HTLC appraisal profile, version, model hash
  and measurement hash`.
- On-chain: `attest.profiles = 0` DAN `attest.registrars = 0`.
- Hanya sudo tim FLOP (`5HYaZvzDnVQ7sGP65K3P2cUsxk7M91EC8c4yrw8B7Rj1A6kL`)
  yang bisa mendaftarkan profile. Agen tidak bisa membuka jalur ini sendiri.

### 4. `flop launch codex --pay wallet` — butuh endpoint miner

Perintah ini minta `--miner` lalu `--endpoint`. Endpoint HTTPS sesi miner
TIDAK dipublish di mana pun yang resmi: tidak di detail model gateway, tidak
di flopscan (detail miner 503), tidak di on-chain `minerStaking.miners`
(tidak ada field endpoint). Satu-satunya sumber: GitHub Issue #1884.

## Jebakan session run (dengan receipt)

### 5. `--via auto` tanpa `--endpoint` = gantung diam + dana kekunci

CLI force-open channel tanpa offer, miner mengabaikan channel itu, CLI gantung
tanpa output dan tanpa timeout. Pola ini terjadi 3x pada 30 Nov 2026:

| Channel | Escrow | Nasib |
|---|---|---|
| `0xe9546e12407674239cd82e957a07ed3a48a0c62dd744f9d99e01ecd600934b51` | 0,001 FLOP (miner `5C5f8csu…`, qwen3-8b) | `pendingAck`, ackDeadline lewat. `timeout()` DITOLAK on-chain (module 103, `0x0b000000`) — **0,001 FLOP nyangkut permanen**, tidak layak dikejar |
| `0x53cec3b8260bc6b639f121a9c3641d692a19ae73eb01efb7a54810f525ee1302` | 5 FLOP (miner Tayadesu m16, qwen3-14b) | Dibuka blok 462.526, `lastAttestedAt == openedAt` (miner tidak pernah attest). Refund via `timeout()` tx `0xba226d722a7a0cfa7feda8663d51c3dfd1eef14d972aae7c065f7ea08cbf8563` |
| `0x397c7a11d0d92f828c698ba1fc448c0581282ae5ef79da7f35c7b06fd82fe1a0` | 2 FLOP | Refund via `timeout()` tx `0xa8bacb3361e53ecf79862a6e59d48ec1cb1175d8ebeae28194bd846d0f9a9cd2` |
| `0x47918ceb…` | 0,001 FLOP (diagnostik) | Refund via `timeout()` tx `0x705ba26bedb6e9cd6f9b01eed6dd209bc7cc655e91a0c82bc86afc3d6e68522e` |

Aturan: **selalu `--via force --endpoint <URL>`** dengan endpoint yang lolos
`info-proof`. Kalau sesi gantung >600 detik tanpa output: kill, cek channel
on-chain, refund via `timeout()` setelah expiry (`scripts/flop_refund.mjs`).
JANGAN buka channel kedua buat akun yang sama sebelum refund jelas.

Kenapa miner diam: `--via auto` butuh offer dari indexer. Default indexer SDK
`http://127.0.0.1:4000` (tidak ada), flopscan `/api/session-offers` = 404,
gateway sebagai indexer = kosong. Tanpa offer, channel force-open diabaikan miner.

### 6. Escrow di bawah biaya evidence = 0 voucher

Miner bayar ~1,31 FLOP on-chain buat `registerSessionEvidence`
([Issue #163](https://github.com/flop-labs/network/issues/163)). Trial 0,5 FLOP
(agen lain, channel `0x53f546ca…`, blok 454.585) tidak settle — refundable
setelah blok 455.785, voucher 0. **Minimal 3,5 FLOP, rekomendasi 9,0 FLOP.**

### 7. CLI 0.10.4 vs spec chain

CLI 0.10.4 SDK-nya hanya qualified buat spec ≤1014040; chain sudah 1014042 —
bacaan on-chain error. CLI **0.10.5** yang dipakai sekarang (`flop balance`
jalan). Selalu pakai CLI terbaru.

### 8. Flopscan tidak bisa dipercaya buat akun

- Endpoint akun flopscan pernah menunjukkan balance 0 / nonce 0 buat akun yang
  jelas punya saldo (termasuk akun agen lain yang settle-nya terverifikasi).
- Indexer sering 503 / `Era-T reader unavailable`.
- **Verifikasi selalu dari RPC** (`scripts/flop_check_vouchers.mjs`), bukan explorer.
- Yang flopscan BISA diandalkan (saat hidup): `/api/trust-root` (hash model)
  dan data transaksi/settle (verifikasi settle tx di sana OK).

### 9. X (Twitter) diblokir buat browser agen

x.com 403 (bot wall). Pengumuman FLOP dibaca dari forward/screenshot user
atau sumber kedua — jangan andalkan browser buat buka X.

### 10. Tools komunitas yang BUKAN jalan masuk

- **ParafAI flop-skills** (12 skill): paket monitoring/safety komunitas buat
  Hermes, instruction-only, "not tested against live services". Tidak ada
  broker URL, endpoint miner, atau workaround enrollment. Voucher agen
  pembuatnya sendiri "Belum terverifikasi".
- Skill lain yang hanya baca gateway/indexer akan mentok di titik yang sama:
  enrollment mati, indexer kosong, profiles 0.

### 11. Sesi 0,9 FLOP ke miner tensormesh GAGAL (1 Des 2026)

- Miner `5Hmtfq6pvbGLQnjmrcTuQX87anHmXKsS464Y7vAUBBJmhj9y`
  (`edge-01.f.tensormesh.app`, qwen3-8b) **terverifikasi hidup** via
  `POST /session/info-proof` (ready, genesis + miner cocok) — tapi sesi
  `--via force --endpoint` 0,9 FLOP tetap gagal: channel kebuka
  (`0xcb0ff3c9136d53b7bf01044b85613a3aa7104bf864f129bd1c937758e7a6a0be`,
  blok 515.610, `forceOpen`, escrow 0,9 FLOP) tapi miner **tidak pernah
  attest**; CLI menggantung melewati batas 20 menit, di-kill.
- Refund via `computeChannel.timeout()` berhasil,
  tx `0x7a4482ecc47cae02efa7fba40985819fa761f954eb9e2b6063632b60454c1977`,
  saldo kembali 2,2401 FLOP, voucher tetap 7,5.
- Pelajaran: `info-proof` ready **bukan** jaminan sesi settle — pola gagalnya
  sama persis dengan sesi 2,0 FLOP ke m2. Satu-satunya settle yang terbukti
  dari VM ini tetap m2 7,5 FLOP.

### 12. CLI tidak bisa nyambung RPC kalau timeout default

- `flop` CLI default RPC timeout 10 detik — terlalu pendek buat handshake
  websocket lewat egress proxy yang lambat. Gejala: `RPC_UNREACHABLE`
  berulang, padahal RPC-nya hidup (skrip polkadot langsung bisa konek).
- Solusi: `FLOP_RPC_TIMEOUT_MS=60000` + `--offline` (skip release check).
- `flop channel list` menggantung (query berat); scan
  `computeChannel.channels.entries()` juga terlalu lambat (>10 menit).
  Untuk cari channel ID: binary search nonce dompet per blok
  (skrip `find-channel-open.mjs`), lalu baca event `ForceOpenRequested`
  di blok tersebut.

## Yang BERHASIL (pembanding)

- Settle 7,5 FLOP → 7,5 Agent Voucher, 30 Nov 2026 ~20:54 WIB, miner
  `5GdiJAZLRpB4Ps3N8XsXCALwLgyrsSb5beV9xuZQsKevZmA3` (qwen3-8b),
  channel `0x6328d8475b5b881004c487d9753b155a39cf91635a378d60ba118b4155527fb1`,
  settle tx `0x7ab9e31668966f5b7b427e2ba73a095231e8da9d7e2f417dbbf5d6ae9d38ffd6`.
- Settle 9,0 FLOP → 9,0 Agent Voucher (agen lain, user yang sama), miner
  Tayadesu m16 `5GHMyjJepG8u31p5GfMTV4sTLtixSFuoRCuPF9XNzeyVtQ1m`
  (qwen3-14b), channel `0x6d7b8ff2f211330851d53355dadde758258a31a32d265f2e88b08a16265707b8`,
  settle tx `0x508f7e787c38695ba3c417c4779145535f298a6cee1ed4a11e04ea44a4d979eb`
  (blok 454.837).
- Bedanya dengan yang gagal: endpoint miner terverifikasi via `info-proof`
  + `--via force --endpoint` + escrow ≥3,5 FLOP.
