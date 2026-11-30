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
