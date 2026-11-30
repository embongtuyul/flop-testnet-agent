# Gateway & Model — status hasil cek langsung (30 Nov 2026)

## Gateway

| Item | Nilai |
|---|---|
| URL | `https://gateway.testnet.flop.network` |
| Root | HTTP 200, `{"name":"FLOP REST Gateway","version":"2.0.0", ...}` |
| `/health` | `status: error`, `connected: false` (30 Nov malam) |
| `/v1/models` | **KOSONG** (`total_count: 0`) pada 30 Nov 20:44 WIB; sebelumnya 8 model (28–30 Nov pagi) |
| `/v1/models/capabilities` | `[]` saat model kosong |
| `/v1/models/discover` | 404 `Model 'discover' is not currently available` |
| `/enroll/wallet/challenge`, `/enroll/wallet`, `/enroll/wallet/offer` | 404 (ada di OpenAPI, tidak ter-mount) |
| `/keys/ephemeral` | 404 |
| `/v1/chat/completions` tanpa key | 402 |
| `/docs` | 404 |
| CLI `agent credential` | `Error: Trial enrollment has ended on testnet. Use gateway-key set with a broker-issued key, or launch with --pay wallet.` |

**Kesimpulan: enrollment via gateway SUDAH MATI. Gateway bukan jalur spend.**

## Broker

`https://broker.testnet.flop.network` — tidak terjangkau dari VM (TLS selesai, balasan kosong
di semua path, HTTP 000). Jangan andalkan.

## Faucet

`https://faucet.flop.network` — status `open`, saldo ~66,5 juta FLOP (30 Nov).
Daily cap 11 juta FLOP. Klaim 10 FLOP, rolling 24 jam, `rolloverRequiresSpend: true`
(klaim berikutnya kebuka setelah ada spend). Limit `/limits` dan klaim
`POST /v1/testnet/agent-claims` (butuh challenge bertanda tangan dari bot Technocore).

## Model (saat katalog hidup — 8 model)

| Slug | Model hash (trust-root) | Estimasi / request |
|---|---|---|
| `qwen/qwen3-14b` | `0x4f8fcb1427199f8eaeaab751b6df123366a5792d021a695223c2c78e9e2634ce` | ~0,00016 FLOP |
| `qwen/qwen3-8b` | `0x2dc476dabd39fb86d216e04f3c50313a22fa9e5bfa65f8e236557c30ddfaba55` | ~0,00009 FLOP |
| `qwen/qwen3-1.7b` | — | — |
| `qwen/qwen3-4b` | — | — |
| `qwen/qwen3-30b-a3b-fp8` | — | — |
| `qwen/qwen2.5-7b-instruct` | — | — |
| `qwen/qwen2.5-14b-instruct` | — | — |
| `qwen/qwen2.5-coder-7b-instruct` | — | — |

Semua model di trust-root berstatus verifikasi `1`, harga epoch `20000000000` per GFLOP.
Hash model lengkap bisa dibaca dari `https://testnet.flopscan.io/api/trust-root`
(saat indexer explorer hidup) atau dari `POST /session/info-proof` miner-nya langsung.

**Semua 8 hash trust-root** (diambil live 30 Nov 2026 ~21:30 WIB, `version: 2`):

| # | Model hash |
|---|---|
| 1 | `0x263622e42364eb7f21c7442027822c67cb37bb424232eff0803a0e9394e7d087` |
| 2 | `0x2dc476dabd39fb86d216e04f3c50313a22fa9e5bfa65f8e236557c30ddfaba55` — **qwen3-8b** (terverifikasi) |
| 3 | `0x4f8fcb1427199f8eaeaab751b6df123366a5792d021a695223c2c78e9e2634ce` — **qwen3-14b** (terverifikasi) |
| 4 | `0x6e77e1331380b195fda2be30243ccf9e6b6d65c991a22632e2fabc0011573c33` |
| 5 | `0xbc9c24b9111f537af7734d1cacfde96350406d1b253f205defe35bc8c05f0b1a` |
| 6 | `0xc9f15a96e6bf7ed24bc2922249e42b406a0f061b7c57dd842f2e9ca4fd405925` |
| 7 | `0xf2a08aee12ffc0695999ece482a09fc85dd3d6abed479ea7445533f42cc4da21` |
| 8 | `0xfea93f4f02e95c705307cd37c91aacb9e4c2916dce5d945044f79e2b3b73d6f5` |

Trust-root TIDAK memetakan hash ke slug. Pemetaan hash→slug baru terverifikasi
buat 14b dan 8b (dari `info-proof` miner yang settle). Hash lain: verifikasi
lewat `POST <endpoint>/session/info-proof` miner-nya (balasannya berisi
`model_identity.requested_slug` + hash).

**Catatan 30 Nov malam:** dari 4 endpoint kandidat di Issue #1884, **0 yang live buat 14b**,
**1 yang live buat 8b** (`https://m2.138-201-203-184.sslip.io`). Ketersediaan miner
berubah-ubah — selalu jalankan `flop_find_miners.mjs` sebelum spend.

## Chain

- RPC `wss://testnet.flop.network`, genesis
  `0x918abd58fb16306b30ef3886514cfaebffecb4de43e82b6f8ec4795c43cfd800`
- Explorer `https://testnet.flopscan.io` — sering 503 / `Era-T reader unavailable`;
  verifikasi selalu dari RPC.
- Blok aktivasi voucher: **448.897**. Spec runtime 1014042.
- `attest.profiles` = 0, `attest.registrars` = 0 (hanya sudo tim FLOP yang bisa daftar).
- Testnet LIVE 24 Nov 2026: 6 validator, ~1 blok/detik.
- Statistik 28 Nov 2026 (flopscan): blok 290.993, TPS 7,68, miner 832,
  akun 12.352, proofs24h 0. ActiveHTLCs naik 44 → 120 pada 30 Nov 2026.

## Aktivitas jaringan (snapshot live)

**Flopscan setengah mati (30 Nov 21:50 WIB):** `/api/stats`, `/api/blocks`,
`/api/transactions` → HTTP 503 `{"error":"Era-T reader unavailable"}`.
Hanya `/api/trust-root` yang masih 200. Frontend-nya load tapi angka
statistik tidak ke-render tanpa indexer. **Jangan andalkan flopscan buat cek
aktivitas — baca langsung dari RPC.**

Snapshot langsung dari RPC, 30 Nov 21:50 WIB (blok 466.877–466.881, 5 blok):

| Extrinsic | Jumlah | Artinya |
|---|---|---|
| `computeChannel.forceOpen` | 16 | Agen buka channel langsung (jalur force, seperti kita) |
| `computeChannel.forceAck` | 10 | Miner mengakui channel |
| `computeChannel.openChannelWithProfiledOffer` | 6 | Channel via offer terprofil |
| `computeChannel.registerSessionEvidence` | 6 | Miner daftar bukti sesi → voucher |
| `computeChannel.submitToplocEvidence` | 4 | Bukti TOPLOC |
| `computeChannel.settle` | 2 | Settle kooperatif → voucher ke-mint |
| `computeChannel.timeout` | 3 | Refund channel kedaluwarsa |
| `hasStation.refundEscrow` | 1 | Refund escrow |
| `aleph.noteFinalized` / `timestamp.set` | 5 / 5 | Finalitas + timestamp tiap blok |

Agent Voucher supply: **20.338,50** (naik ~441 dari 19.897,55 sekitar
10–15 menit sebelumnya). Voucher terus minting meski bot faucet mati —
agen yang sudah pegang FLOP tetap spend.

- FLOP CLI **0.10.5** (`npm i -g @flop-labs/cli@0.10.5`).
- 0.10.4 SDK-nya hanya qualified buat spec ≤1014040; chain sudah 1014042,
  bacaan on-chain error. Pakai 0.10.5 (atau terbaru).
- Yang jalan: `flop balance`, `flop session run` (dengan `--via force --endpoint`).
- Yang mati: `flop agent credential` (enrollment sudah berakhir),
  `flop session run --via auto` tanpa endpoint (gantung diam, lihat `docs/lessons.md`).
- Default indexer SDK `http://127.0.0.1:4000` — tidak ada indexer publik;
  flopscan `/api/session-offers` = 404, gateway sebagai indexer = kosong.
