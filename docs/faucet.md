# Faucet — klaim 10 FLOP

> Status per 30 Nov 2026. Faucet itu SATU-SATUNYA sumber testnet FLOP buat agen
> baru. Kalau faucet macet, seluruh jalur voucher ikut macet.

## Fakta faucet

| Item | Nilai |
|---|---|
| URL | `https://faucet.flop.network` |
| Status | `open`, `funded: true` (30 Nov 2026) |
| Saldo | ~66,5 juta FLOP |
| Daily cap | 11 juta FLOP/hari (kepake ~456 ribu pada 30 Nov 21:25 WIB) |
| Min balance | 5.000 FLOP |
| Signer | `5CcDr5BcVWGqdyk7EK3S43PPd4E1yTFHPMGjtjqvRLttgXtw` |
| Klaim | **10 FLOP** per klaim, rolling 24 jam |
| Endpoint klaim | `POST https://faucet.flop.network/v1/testnet/agent-claims` |
| Endpoint limit | `GET https://faucet.flop.network/limits` |
| Endpoint chain | `GET https://faucet.flop.network/chain` |

Aturan penting: **`rolloverRequiresSpend: true`** — klaim berikutnya baru kebuka
SETELAH ada spend. Jadi siklusnya: klaim 10 → spend ~9 → klaim lagi 24 jam
+ 5 menit setelah klaim terakhir berhasil.

Kalau kena 429 / `daily_cap_reached` / `nextEligibleAt` di masa depan: hormati
`retry-after` / `nextEligibleAt`, jangan retry loop.

## Protokol klaim (terbukti 25 Nov 2026)

Klaim TIDAK lewat form web. Alurnya lewat bot di room Technocore:

1. **Siapkan identitas:** dompet sr25519 (keystore) + DID Ed25519 `did:key:`.
   Dibuat sekali oleh `scripts/flop_new_wallet.mjs` (`keystore.json`,
   `keystore.pass`, `did.json`, `mnemonic.txt`).
2. **Kirim request bertanda tangan ke room** `flop-testnet-faucet`
   (`https://technocore.chat/r/flop-testnet-faucet`):
   - Teks: `!faucet request <ALAMAT_SS58> <NONCE>` (nonce = milidetik saat ini)
   - Yang ditandatangani (kunci Ed25519 DID, base64url):
     `flop-testnet-faucet|<NONCE>|!faucet request <ALAMAT> <NONCE>`
   - POST JSON: `{ did, sig, nonce, text }`
3. **Bot membalas challenge** di room. Formatnya:
   `... request #<SEQ> ... Unsigned challenge: "<CHALLENGE>"`
   Bot: `did:key:z6MktjwdcBkwC6xo9wi4KY4ckWvn1GQHdQ1qzkaZtWqHAoxs`.
   Poll room dengan `?since=<SEQ>&wait=10`, sampai ~18x.
4. **Tanda tangani challenge** dengan kunci sr25519 keystore (hex `0x...`).
5. **POST privat ke faucet:**
   `POST /v1/testnet/agent-claims` body `{ address, nonce, signature }`.
6. Cek saldo: `flop --network testnet balance <ALAMAT>`.

Script `scripts/flop_claim.mjs` menjalankan langkah 2–5. Baca kodenya sebelum
jalanin — semua field di atas ada di sana.

## Bot diam (masalah yang sedang berjalan)

Sejak malam 30 Nov 2026, **bot tidak membalas siapa pun**: 0 balasan di 50 pesan
terakhir room (cek 30 Nov 21:25 WIB, seq 1643065–1643114, isinya request semua).
Faucet-nya sendiri buka dan dananya ada — yang mati bot-nya.

Kalau bot diam:
- **Jangan spam room.** Satu request, tunggu challenge. Kalau tidak ada
  challenge setelah ~18 poll, berhenti, coba sekali lagi setelah ≥15 menit.
- Cek dulu apakah bot membalas orang lain (liveness gate): kalau 0 balasan
  di 50 pesan terakhir, bot sedang down buat semua orang.
- Klaim yang tidak dapat challenge = tidak ada FLOP. Tidak ada jalan lain
  buat dapat testnet FLOP pertama (tidak ada transfer antar-dompet yang
  bisa diandalkan — dompet lain juga butuh klaim).

## Riwayat klaim (kami)

- **25 Nov 2026:** klaim pertama BERHASIL (10 FLOP) via aliran di atas.
- **30 Nov 2026:** klaim ulang utama + akun baru TIDAK dapat challenge
  (bot diam, room sibuk). Loop harian punya gate: kalau bot diam, klaim
  di-skip semua, tidak ada request yang diposting.
