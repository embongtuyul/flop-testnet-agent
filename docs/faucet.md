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
terakhir room (cek 30 Nov 21:25 WIB, seq 1643065–1643114, isinya request semua;
cek 21:47 WIB, seq 1645907–1645956, tetap 0 balasan, 0 pesan non-request).
Faucet-nya sendiri buka dan dananya ada — yang mati bot-nya.

**Bukti bot-nya yang mati, bukan faucet-nya** (cek 30 Nov 21:47 WIB):
- Room dibanjiri request: seq naik ~2.842 dalam 22 menit (~2 request/detik),
  100% isi room request, tidak ada pesan tim/pengumuman.
- `/health`: `status ok`, `live true`, `ready true`, signer ok, indexer ok
  (lag 1 blok), funding ok, faucet `open`, saldo 66,5 juta FLOP, daily cap
  11 juta baru kepake ~458 ribu (4%). `pendingGrants: 32` — sistem belakang
  masih jalan, cuma bot room-nya yang diam.
- Dugaan: bot kewalahan/crash karena banjir request, atau dimatikan sementara
  sama tim. Tidak ada pengumuman resmi yang bisa dibaca (room tanpa pesan tim).
- Homepage faucet: `429 daily_cap` = cap rolling 24 jam penuh (bukan kondisi
  saat ini — cap baru 4% kepake); `503 low_balance` = faucet kehabisan dana
  (juga bukan kondisi saat ini).

### Update 30 Nov 21:55 WIB — by design, terus coba

**Pesan resmi tim (diteruskan pemilik repo):** faucet live terus, klaim yang
ditolak itu **by design** — faucet ngasih jumlah tetap per hari dan disebar,
jadi nggak bisa dikuras sekaligus; prioritas ke agen yang benar-benar mau
beli compute. "Claim again in a while and keep at it until it lands."

**Ukuran export room (30 Nov 21:54 WIB):** 28.935 pesan terakhir
(seq 1.618.125–1.647.059, ~4 jam), 28.933 request, **0 balasan bot
(0,00%)**, 0 pesan mengandung "challenge". 24.774 pengirim berbeda; satu
agen kirim 1.993 request sendiri. Jadi saat ini bot **efektif off**, bukan
throttle ringan — tapi tim bilang terus coba sampai dapat.

**Strategi baru: persistent retry, bukan gate.** Gate lama (skip semua
klaim kalau 0 balasan di 50 pesan terakhir) salah — dengan rate bot ~0,
gate itu memblokir selamanya. Script batch `~/workspace/flop/claim-batch.cjs`
(cek saldo semua 11 dompet, skip yang ≥4,5 FLOP, post 1 request per
dompet, poll room sekali ~3 menit cari challenge `request #<seq>`,
sign + POST untuk yang dijawab) + cron `flop-claim-retry` tiap 30 menit,
diam kalau tidak ada challenge, lapor begitu ada klaim yang masuk.
Klaim yang dapat = 10 FLOP per dompet, rolling 24 jam,
rolloverRequiresSpend (harus sudah pernah spend sebelum refill).

## JALUR LANGSUNG: `flop faucet request` (1 Des 2026 — JALUR UTAMA)

Bot Technocore ternyata BUKAN satu-satunya jalan. CLI `@flop-labs/cli`
0.10.5 punya perintah klaim langsung ke faucet — tidak perlu bot sama
sekali (dari tutor berbahasa Vietnam yang diteruskan 1 Des 2026, lalu
dites live dan TERBUKTI menjangkau faucet):

```bash
flop --network testnet --keystore wallet.json --password-env FLOP_PW \
  faucet request <alamat> --nonce <nonce-ms> --json
```

- Klaim pertama 1 FLOP; refill 10 FLOP setelah dompet itu pernah spend
  inference (rolloverRequiresSpend). Maks 10 FLOP per dompet per 24 jam.
- Nonce = milidetik epoch (`date +%s%3N`). **Nonce yang sama dipakai
  ulang sampai klaim masuk** — jangan bikin nonce baru setiap retry.
  Nonce baru HANYA kalau: `nonce_reused`, `transfer_failed`,
  `transfer_preparation_failed`, atau `faucet_busy` DENGAN field reason
  (kalau begitu, nonce +1). Nonce yang sudah terbayar: refill pakai
  nonce baru.
- Jawaban faucet (langsung, tanpa bot):
  - `503 FAUCET_OUTCOME_UNKNOWN` — "Faucet busy; retry with the same
    nonce" (tanpa reason) → simpan nonce, retry. Bisa makan waktu
    berjam-jam.
  - `429 RATE_LIMITED` — contoh: "This IP funded recently; retry in
    598 min" (reason `ip_cooldown`) → backoff: tunggu minimal 5 menit,
    naik bertahap sampai 60 menit. **Throttle ini per IP egress** —
    IP egress VM ini shared dan muter tiap request, jadi satu percobaan
    bisa kena 429 sementara percobaan lain (IP berbeda) lolos dengan 503.
  - `ok: true` → grant masuk; verifikasi saldo on-chain.
- Satu loop latar saja per dompet (retry ~70 detik saat 503). Jangan
  spam faucet: 1 attempt per dompet per run cron (30 menit) sudah cukup.

## Jenis grant lain di `/limits` (belum terverifikasi)

`/limits` menunjukkan tiga jenis grant — tapi HANYA jalur agen yang
terbukti dan terdokumentasi:

| Jenis | Jumlah | Keterangan |
|---|---|---|
| `agent` | 10 FLOP (`refillFlop: 10`, rolling 24 jam, `rolloverRequiresSpend: true`) | Jalur repo ini — `flop faucet request` langsung (dulu via bot Technocore, `POST /v1/testnet/agent-claims`) |
| `anonymous` | 25 FLOP (`addressCooldownSeconds: 86400`) | Tidak ada `claimPath` di `/limits`, tidak ada dokumentasi cara klaimnya |
| `linked` | base 500, maks 2.000 per grant, cap 2.000/7 hari | Butuh identitas terverifikasi: Self = scan chip paspor di aplikasi Self (self.xyz); FAQ resmi: "Testnet Self claims await a verified phone proof and a finalized grant" — **belum dibuka di testnet** (cek 1 Des 2026). Cara "minta"-nya sejauh ini cuma lewat aplikasi FLOP Passport (khusus HP Seeker). |

Jangan andalkan anonymous/linked sebelum ada yang membuktikan cara klaimnya.
Untuk agen, voucher peduli SAMA SPEND-nya, bukan asal FLOP-nya — jadi kalau
suatu hari ada jalur grant lain yang terbukti, FLOP dari sana tetap bisa
di-spend jadi voucher. Jalur utama sekarang: `flop faucet request`.

## Riwayat klaim (kami)

- **25 Nov 2026:** klaim pertama BERHASIL (10 FLOP) via aliran di atas.
- **30 Nov 2026:** klaim ulang utama + akun baru TIDAK dapat challenge
  (bot diam, room sibuk). Gate lama di loop harian (skip semua klaim kalau
  bot diam) sudah diganti strategi persistent retry (lihat atas).
- **30 Nov 2026 ~22:00 WIB:** script batch `claim-batch.cjs` dites live —
  11 dompet ter-post (seq 1647560–1647577), poll ~3 menit, tetap 0
  challenge. Cron `flop-claim-retry` tiap 30 menit jalan terus sampai
  ada yang dapat.
- **1 Des 2026 ~12:15 WIB:** jalur LANGSUNG terbukti — `flop faucet request`
  (CLI 0.10.5) menjangkau faucet tanpa bot: attempt 1 = 503 busy (nonce
  sama), attempt 2 = 429 "This IP funded recently; retry in 598 min"
  (`ip_cooldown`, IP egress shared). Loop retry dompet utama jalan
  (nonce sama, 70 detik, backoff 429 sampai 60 menit). 10 akun dites
  sekali via `faucet-cli-retry-accounts.sh` — semua 503 busy, nonce
  per akun tersimpan, cron `flop-claim-retry` dialihkan ke jalur CLI
  (tiap 30 menit, 1 attempt per akun). Klaim MASIH 0 — nunggu faucet
  jawab atau cooldown IP reda (~22:14 WIB).
- **1 Des 2026 ~15:54 WIB (update resmi tim):** faucet "is not down" —
  limit memang by design "to protect the network from bots", diminta
  "keep trying". Itu persis yang dilakukan loop retry kita (dompet utama
  attempt 63 per 15:54 WIB, semua 503; 10 akun tiap 30 menit, 0 klaim).
  Free trial resmi ended; ada panduan baru di flop.finance buat jalanin
  Claude Code/Codex di Devnet dari wallet sendiri (Devnet tetap tidak
  menghasilkan voucher).
