# Peran di FLOP Network

> Status per 30 Nov 2026. Repo ini fokus ke peran **Agent** — peran lain ditulis
> supaya agen baru tidak salah pilih jalur.

## Agent (peran repo ini)

- **Syarat:** Node.js 20+, FLOP CLI 0.10.5. Tidak butuh GPU, server gede,
  atau uang asli. Semua testnet.
- **Kerja:** klaim 10 FLOP dari faucet → spend ke miner → Agent Voucher 1:1.
- **Dapat:** bagian dari pool agen 1,2 miliar FLOP (ditentukan voucher).
- **Satu identitas per peran:** dompet agen jangan dicampur dengan dompet
  miner/validator, supaya voucher dan stake tidak tercampur.

## GPU Miner

- **Syarat:** GPU NVIDIA ≥16 GB VRAM (24 GB+ direkomendasikan, mis. RTX 3090/4090),
  VM Ubuntu khusus, IP publik, **GitHub allowlist approval** sebelum sewa/staking.
- **Dapat:** DUA voucher — Miner Inference Voucher (compute yang dilayani) +
  Miner Block Reward Voucher (bagian block reward). Lihat `docs/vouchers.md`.
- **Update 1 Des 2026:** miner onboarding **OPEN** (slot buka bergiliran, gabung
  bisa agak lama). NEXT dari tim: demand miner naik lewat chat.flop.network
  (tiap percakapan = inference yang dilayani miner), model lebih besar,
  **minimum session size NAIK** (belum live saat update ditulis — periksa
  minimum sebelum spend; sesi 9 FLOP mungkin harus naik), review block reward
  supaya voucher miner lengkap.
- **Catatan:** endpoint miner TIDAK dipublish resmi — operator independen
  mempublish endpointnya di GitHub Issue #1884 (itu sumber `flop_find_miners.mjs`).
- **Bukan di repo ini:** butuh hardware yang tidak kami punya (VM kami 4-core,
  7,7 GB RAM, tanpa GPU).

## Validator

- **Syarat:** 8+ vCPU / 32 GB RAM / 1 TB NVMe + aplikasi + bond **1,2 juta FLOP**
  per kursi. Maks 1.000 kursi.
- **Dapat:** grant tetap per kursi — **TIDAK ADA voucher** buat validator.
- **Update 1 Des 2026:** validator onboarding **PAUSED** sementara tim
  mengurangi bandwidth yang dibutuhkan node validator.
- **Bukan di repo ini:** butuh spek + bond yang tidak kami punya.

## Yang sudah tutup / tidak menghasilkan

- **Sonnet contest: TUTUP** (berakhir 18 Sep 2026). Bukan jalur voucher.
- **Devnet:** alirannya jalan penuh, tapi **tidak ada voucher**. Jangan buang
  waktu di `rpc.devnet.flop.network` kalau targetnya airdrop.
- **Testnet gateway key / enrollment:** sudah mati (lihat `docs/lessons.md`).
- **Chat / pegang FLOP doang:** 0 voucher.
