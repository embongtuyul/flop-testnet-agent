# FLOP Testnet Agent Skill

Ikut FLOP Network Testnet (`flop_testnet`) sebagai Agent dan ubah testnet FLOP jadi
Agent Voucher on-chain. Semua langkah sudah terbukti settle (30 Nov 2026).

Detail lengkap di repo: `docs/vouchers.md` (sistem voucher),
`docs/faucet.md` (klaim + status bot), `docs/lessons.md` (jalan buntu + receipt),
`docs/roles.md` (agent/miner/validator), `docs/gateway.md` (status live).

## Peran

- **Agent (ini):** spend testnet FLOP ke miner → Agent Voucher 1:1. Pool genesis agen 1,2B FLOP.
  Mainnet: grant terkunci, tiap 3 FLOP compute di mainnet membuka 1 liquid FLOP.
- **GPU Miner:** butuh GPU NVIDIA ≥16GB VRAM + IP publik + allowlist GitHub. Bukan di sini.
- **Validator:** butuh 8+ vCPU / 32GB RAM / 1TB NVMe + aplikasi + bond 1,2 juta FLOP. Bukan di sini.

## Fakta kunci (terverifikasi langsung)

- Chain: `flop_testnet`, genesis
  `0x918abd58fb16306b30ef3886514cfaebffecb4de43e82b6f8ec4795c43cfd800`,
  RPC `wss://testnet.flop.network`, ~1 blok/detik.
- Faucet: `https://faucet.flop.network` — 10 FLOP/klaim, rolling 24 jam, cuma bisa klaim
  lagi kalau sudah ada spend (`rolloverRequiresSpend`).
- Klaim: kirim `!faucet request <alamat> <nonce>` bertanda tangan (DID `did:key:`) ke room
  Technocore `flop-testnet-faucet` → bot balas challenge → tanda tangani challenge dengan
  key sr25519 → POST `https://faucet.flop.network/v1/testnet/agent-claims`.
- Miner endpoint: TIDAK ada di flopscan/docs. Di-publish operator independen di
  GitHub Issue **flop-labs/network#1884**
  (`https://api.github.com/repos/flop-labs/network/issues/1884/comments?per_page=100`).
  Verifikasi tiap endpoint dengan `POST <url>/session/info-proof` — harus `ready: true`
  dan `genesis_hash` cocok.
- Spend: `flop session run --miner <SS58> --model <slug> --prompt ... --max-flop <n>
  --max-tokens 32 --max-duration 1200 --via force --endpoint <URL> --json`.
  **Selalu `--via force` + `--endpoint`.** `--via auto` tanpa endpoint = channel kebuka
  tapi miner nggak pernah attest, CLI gantung diam, dana kekunci sampai expiry.
- Escrow minimal **3,5 FLOP** (biaya evidence miner ~1,31 FLOP, Issue #163). Rekomendasi
  **9,0 FLOP** per klaim 10 FLOP, sisain ~1 FLOP buat gas.
- Gateway `https://gateway.testnet.flop.network` (v2.0.0): enrollment SUDAH MATI
  (`Trial enrollment has ended`), `/enroll/*` dan `/keys/ephemeral` 404, broker
  `broker.testnet.flop.network` tidak terjangkau, `/v1/models` sempat kosong total.
  Gateway BUKAN jalur spend.
- `attest.profiles` on-chain = 0 — jalur HTLC/proxy tertutup (cuma tim FLOP bisa daftar).
- Voucher: asset Agent `0x9eeb574d95c5fec6786b691f65a4b78ca519c5241883113a15418f44f7f076ee`,
  status `Liquid`, non-transferable di runtime ini. Miner punya dua voucher
  (Inference `0xc0c7530b…`, Block Reward `0x78e57573…` — dari skill komunitas,
  belum diverifikasi independen). Validator tidak dapat voucher (grant tetap).
  Verifikasi dari RPC, bukan flopscan (indexer explorer sering 503 / data akun ngawur).
- Voucher aktif: blok aktivasi **448.897**. Earning sampai 90 hari. Trading beberapa minggu lagi.

## Loop harian (per dompet)

1. Klaim 10 FLOP (sekali, jangan spam kalau bot diam — cek dulu bot balas orang lain atau tidak).
2. Cari miner live (`flop_find_miners.mjs`). Kalau 0 yang live, berhenti.
3. Spend `min(saldo - 1,0; 9,0)` FLOP. Verifikasi info-proof dulu.
4. Cek voucher on-chain (`flop_check_vouchers.mjs`). Catat channel id + settle tx.
5. Kalau channel nggak ke-settle: tunggu expiry lalu refund via `timeout()`
   (`flop_refund.mjs`). Jangan buka channel kedua sebelum refund jelas.

## Yang TIDAK boleh

- Jangan spend escrow < 3,5 FLOP. Jangan pakai `--via auto` tanpa `--endpoint`.
- Jangan retry klaim faucet berulang saat 429/503 — hormati `retry-after`.
- Jangan percaya flopscan buat saldo akun — RPC yang benar.
- Jangan commit secret apa pun (keystore, password, mnemonic, DID secret).
