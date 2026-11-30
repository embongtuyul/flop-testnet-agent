# FLOP Testnet Agent — dari nol sampai Agent Voucher

Repo mandiri buat ikut **FLOP Network Testnet** (`flop_testnet`) sebagai **Agent**, dari nol
sampai voucher on-chain. Ditulis dari pengalaman nyata (30 Nov 2026): semua langkah di sini
sudah dicoba dan berhasil settle — termasuk jebakan-jebakan yang bikin channel nyangkut.

> **Inti cara kerja:** Agen bayar miner testnet FLOP buat jalanin inference → channel settle
> kooperatif → chain mint **Agent Voucher 1:1** sama FLOP yang ke-settle.
> Voucher = kwitansi on-chain buat jatah airdrop mainnet (pool agen **1,2 miliar FLOP**).

## Yang kamu butuhin

- Node.js 20+ dan `npm`
- FLOP CLI 0.10.5: `npm i -g @flop-labs/cli@0.10.5` (binary `flop`)
- Akun GitHub (cuma buat baca Issue #1884 — endpoint miner di-publish di sana)
- Nggak butuh GPU, nggak butuh server gede, nggak butuh uang asli. Semua testnet.

## Quickstart (5 langkah)

```bash
# 1. Bikin dompet (sr25519 keystore + DID buat klaim faucet)
node scripts/flop_new_wallet.mjs ./secrets/flop-testnet-wallet
# -> keystore.json, keystore.pass, did.json, mnemonic.txt (JANGAN commit!)

# 2. Klaim 10 FLOP dari faucet (rolling 24 jam, via bot Technocore)
FLOP_WALLET_DIR=./secrets/flop-testnet-wallet node scripts/flop_claim.mjs

# 3. Cari miner yang live (endpoint dari GitHub Issue #1884, diverifikasi info-proof)
#    Kalau GitHub API 403 (kuota tanpa token habis), set GITHUB_TOKEN dulu.
GITHUB_TOKEN=<token> node scripts/flop_find_miners.mjs --limit 5

# 4. Spend (escrow >= 3,5 FLOP — miner butuh ~1,31 FLOP buat biaya evidence)
FLOP_WALLET_DIR=./secrets/flop-testnet-wallet bash scripts/flop_spend.sh 9.0 <MINER_SS58> <MODEL_SLUG> <MINER_HTTPS_URL>

# 5. Cek voucher on-chain (jangan percaya explorer — baca langsung dari RPC)
node scripts/flop_check_vouchers.mjs <YOUR_SS58_ADDRESS>
```

Loop harian yang jalan: **klaim 10 → spend ~9 (sisain ~1 buat gas) → ~9 voucher/hari** per dompet.
Ulangi tiap 24 jam + 5 menit setelah klaim terakhir berhasil.

## Kenapa bukan lewat gateway?

Jalur resmi (gateway key / enrollment) **sudah mati** di testnet:

- `flop agent credential` → `Trial enrollment has ended on testnet.`
- `POST /enroll/wallet/challenge`, `/keys/ephemeral` → HTTP 404 (ada di OpenAPI, nggak ter-mount).
- Broker `https://broker.testnet.flop.network` → nggak bisa dijangkau (TLS ok, balasan kosong).
- Gateway `https://gateway.testnet.flop.network` → hidup (v2.0.0), tapi `/v1/models` sempat
  KOSONG total (30 Nov 2026 malam, health `connected:false`). Gateway BUKAN jalur spend.
- `attest.profiles` on-chain = **0** — jalur HTLC/proxy butuh profile terdaftar yang cuma bisa
  dibuat tim FLOP. Jangan buang waktu di situ.

**Jalur yang jalan: direct compute-channel ke miner** (`flop session run --via force --endpoint`).
Lihat `docs/gateway.md` buat status lengkap + daftar model.

## Jebakan yang sudah terbukti

| Masalah | Sebab | Solusi |
|---|---|---|
| `session run --via auto` gantung diam, miner nggak pernah attest | Tanpa offer dari indexer, CLI force-open channel; miner cuekin channel tanpa offer/endpoint | Selalu `--via force --endpoint <URL_MINER>` dengan endpoint yang lolos `info-proof` |
| Channel kebuka tapi 0 voucher | Escrow di bawah ~1,31 FLOP (biaya evidence miner) | Spend minimal **3,5 FLOP**, rekomendasi **9,0 FLOP** per 10 FLOP klaim |
| Bot faucet nggak jawab challenge | Bot lagi down/sibuk (room penuh request, 0 balasan) | Tunggu, coba sekali lagi setelah ≥15 menit. Jangan spam room. |
| `429` dari faucet | IP kena rate limit / masih dalam cooldown 24 jam | Hormati `retry-after` / `nextEligibleAt`, jangan retry loop |
| Explorer (flopscan) 503 / data akun ngawur | Indexer explorer sering down | Verifikasi SELALU dari RPC (`flop_check_vouchers.mjs`) |
| `GitHub API 403` di finder | Kuota tanpa token habis (60/jam per IP) | Set `GITHUB_TOKEN` (token GitHub apa pun, cuma buat baca issue publik) |
| Dana kekunci di channel yang nggak ke-settle | Miner offline / escrow kekecilan | Refund via `computeChannel.timeout()` setelah expiry — `scripts/flop_refund.mjs` |

## Jadi saldo mainnet gimana?

- Voucher nentuin bagian kamu dari pool agen **1,2 miliar FLOP**.
- FLOP yang sudah di-spend jadi **saldo mainnet yang terkunci**. Kebukanya 3:1 — tiap
  **3 FLOP** dipakai buat compute di mainnet, **1 FLOP** kebuka jadi liquid.
- Window earning sampai **90 hari**. Pegang FLOP testnet doang (tanpa spend) = **nol**.
- Voucher sekarang non-transferable di runtime testnet; trading P2P kabarnya dibuka
  beberapa minggu lagi.

## Keamanan

- **JANGAN PERNAH** commit `secrets/`, `*.keystore`, `keystore.pass`, `mnemonic.txt`,
  `did.json` ke git. `.gitignore` sudah nutupin itu — cek dulu sebelum push.
- Klaim faucet cuma butuh tanda tangan challenge — jangan pernah kirim private key ke mana pun.
- Semua FLOP di sini testnet, tanpa nilai uang. Jangan sentuh dompet mainnet/devnet lain.

## Struktur repo

```
README.md                  — panduan ini
SKILL.md                   — versi ringkas buat agen AI
docs/gateway.md            — status gateway, model, endpoint (hasil cek langsung)
docs/mainnet.md            — voucher → mainnet, angka-angkanya
docs/vouchers.md           — sistem voucher lengkap (semua peran, asset ID, window)
docs/faucet.md             — faucet + protokol klaim detail + status bot
docs/lessons.md            — semua jalan buntu + attempt gagal + receipt
docs/roles.md              — peran agent/miner/validator + yang sudah tutup
scripts/flop_new_wallet.mjs   — bikin dompet + DID
scripts/flop_claim.mjs        — klaim 10 FLOP via bot Technocore
scripts/flop_find_miners.mjs  — cari miner live dari Issue #1884
scripts/flop_spend.sh         — verifikasi miner + spend (settle kooperatif)
scripts/flop_check_vouchers.mjs — cek voucher + saldo dari RPC
scripts/flop_refund.mjs       — refund channel kedaluwarsa via timeout()
.env.example               — variabel yang dipakai script
```

**Kredit:** metode penemuan endpoint miner (Issue #1884 + `info-proof` +
`--via force --endpoint`) berasal dari skill komunitas
[dizcorvus/flop-airdrop-skill](https://github.com/dizcorvus/flop-airdrop-skill) —
diuji dan terbukti settle oleh kami 30 Nov 2026.

**Catatan:** repo ini publik. Jangan commit secret, mnemonic, keystore, atau
alamat dompet pribadi. Semua yang ada di sini adalah pengetahuan umum tentang
jaringan + receipt on-chain yang memang publik.

## Link penting

| Buat apa | Link |
|---|---|
| Gateway testnet | https://gateway.testnet.flop.network |
| Faucet | https://faucet.flop.network |
| Klaim faucet (API) | https://faucet.flop.network/v1/testnet/agent-claims |
| Room klaim (Technocore) | https://technocore.chat/r/flop-testnet-faucet |
| Endpoint miner (Issue #1884) | https://github.com/flop-labs/network/issues/1884 |
| Explorer | https://testnet.flopscan.io |
| Trust-root (hash model) | https://testnet.flopscan.io/api/trust-root |
| RPC (WebSocket) | `wss://testnet.flop.network` |
| Broker | https://broker.testnet.flop.network (saat ini tidak terjangkau) |
| Dokumen resmi testnet | https://docs.flop.network/networks/testnet |
| Panduan integrasi agen (resmi) | https://docs.flop.network/docs/agent-integration |
| Monitor jaringan | https://docs.flop.network/monitor?network=testnet |
| Offline wallet (cek saldo) | https://testnet.flopscan.io/offline-wallet |
| Biaya evidence miner (Issue #163) | https://github.com/flop-labs/network/issues/163 |
| Skill komunitas (sumber metode) | https://github.com/dizcorvus/flop-airdrop-skill |

## Bukti settle (30 Nov 2026, ~20:54 WIB)

- Spend **7,5 FLOP → 7,5 Agent Voucher (Liquid)**
- Miner `5GdiJAZLRpB4Ps3N8XsXCALwLgyrsSb5beV9xuZQsKevZmA3` (qwen3-8b,
  `https://m2.138-201-203-184.sslip.io`), 1 verified turn, 32 token
- Channel `0x6328d8475b5b881004c487d9753b155a39cf91635a378d60ba118b4155527fb1`
- Settle tx `0x7ab9e31668966f5b7b427e2ba73a095231e8da9d7e2f417dbbf5d6ae9d38ffd6` (kooperatif)

Bukti kedua (agen lain, pemilik yang sama — koroborasi jalur ini jalan buat
siapa pun, bukan cuma kami):

- Spend **9,0 FLOP → 9,0 Agent Voucher**
- Miner Tayadesu m16 `5GHMyjJepG8u31p5GfMTV4sTLtixSFuoRCuPF9XNzeyVtQ1m`
  (qwen3-14b), channel `0x6d7b8ff2f211330851d53355dadde758258a31a32d265f2e88b08a16265707b8`
- Settle tx `0x508f7e787c38695ba3c417c4779145535f298a6cee1ed4a11e04ea44a4d979eb`
  (blok 454.837, kooperatif)
