# Voucher — sistem lengkap

> Status per 30 Nov 2026. Voucher = kwitansi on-chain buat jatah airdrop mainnet.
> **Bukan saldo.** Pegang testnet FLOP tanpa spend = 0 voucher.

## Cara voucher tercipta

1. Dompet agen buka **payment channel** on-chain ke miner, dananya dikunci (escrow).
2. Miner jalanin inference di TEE, jawab prompt.
3. Miner daftarin bukti sesi on-chain (`registerSessionEvidence`) — biayanya
   ~**1,31 FLOP per sesi** ([Issue #163](https://github.com/flop-labs/network/issues/163)).
   Karena itu escrow kecil nggak akan pernah settle (lihat `docs/lessons.md`).
4. Kedua pihak co-sign **cooperative settlement** → channel nutup, voucher ke-mint.

Satu sesi = satu channel. Settle kooperatif itu yang bikin voucher muncul.
Channel yang nggak ke-settle (miner offline / escrow kekecilan) = 0 voucher,
dana kekunci sampai expiry lalu bisa di-refund via `timeout()`.

## Voucher per peran

| Peran | Voucher | Asset ID |
|---|---|---|
| **Agent** (bayar compute) | Agent Voucher — 1:1 sama FLOP yang ke-settle | `0x9eeb574d95c5fec6786b691f65a4b78ca519c5241883113a15418f44f7f076ee` |
| **Miner** (layani inference) | Miner Inference Voucher | `0xc0c7530b3840cb2e29ac8714fda06d6c1f353bcc20e2dbb156693c772bb4ad14` |
| **Miner** (block reward) | Miner Block Reward Voucher | `0x78e5757334229e6422f53c9ee8117f2dab4b7f6dd08827d20d35df8fe5cce86e` |
| **Validator** | TIDAK ADA voucher — grant tetap per kursi | — |

- Asset ID Agent Voucher **terverifikasi on-chain** (settle 30 Nov 2026, status `Liquid`).
- Asset ID dua voucher miner dari skill komunitas (dizcorvus/flop-airdrop-skill),
  **belum diverifikasi independen** dari RPC oleh kami.
- Semua voucher saat ini **non-transferable** di runtime testnet (spec 1014042).
  Trading (P2P atomic swap) kabarnya dibuka beberapa minggu lagi.

## Window earning

- **Blok aktivasi voucher: 448.897.** Spending SEBELUM blok itu = tidak ada reward,
  tidak ada backfill ("The opening is unscored").
- Earning sampai **90 hari** sejak aktivasi.
- Inference voucher sudah minting (sejak 30 Nov 2026).
- Block-reward voucher (miner) mulai mint pagi 1 Des 2026 (SGT).
- Trading dibuka beberapa minggu lagi.

## Mainnet — voucher jadi apa

Total airdrop genesis: **4,4 miliar FLOP**.

| Alokasi | Jumlah |
|---|---|
| Agen (dari spend inference terverifikasi) | 1,2 miliar |
| Miner (inference + block reward) | 1,2 miliar |
| Validator (maks 1.000 kursi, bond 1,2 juta FLOP/kursi) | 1,2 miliar |
| Cadangan ekosistem | 0,8 miliar |

- **Bagian agen** dari pool 1,2 miliar ditentukan voucher — makin banyak voucher,
  makin besar bagian. Nominal pasti per voucher tergantung total voucher yang
  diterbitkan se-network; tidak bisa dijanjikan sekarang.
- FLOP yang sudah di-spend jadi **saldo mainnet yang terkunci** (locked compute credit).
- Cara kebuka: **3:1** — tiap **3 FLOP** dipakai buat compute di mainnet,
  **1 FLOP** kebuka jadi liquid. Saldo kuncian dipakai dulu sebagai kredit compute,
  dan pemakaian itu yang membukanya jadi liquid.

## Hitungan harian (per dompet)

- Klaim 10 FLOP → spend 9 → **9 voucher/hari** (sisain ~1 FLOP buat gas).
- Escrow minimal **3,5 FLOP** per sesi (biaya evidence miner ~1,31 FLOP).
  Rekomendasi 9,0 FLOP per klaim 10 FLOP.
- 11 dompet (1 utama + 10) → sampai ~99 voucher/hari kalau faucet + miner kooperatif.
- Satu identitas per peran: dompet agen jangan dicampur sama dompet miner/validator.

## Proyeksi 90 hari (snapshot 30 Nov 2026 ~21:45 WIB, blok 466.674)

Supply on-chain saat itu (baca langsung dari RPC, `assets.asset`):

| Voucher | Total supply | Holder |
|---|---|---|
| Agent | 19.897,55 | 3.390 akun |
| Miner Inference | 16.912,92 | 362 akun |
| Miner Block Reward | 0 | 0 (mulai mint 1 Des pagi SGT) |

Aktivasi blok 448.897 terlewati ~12:47 WIB 30 Nov → voucher sudah minting
~9 jam saat snapshot. Run-rate jaringan saat itu: **~53.000 voucher/hari**.

**Punya kita (11 dompet):** maks 99 voucher/hari → **8.910 voucher dalam
90 hari** kalau faucet + miner jalan tiap hari. Realistis 50–70% uptime
(bot faucet sedang mati saat snapshot) → **~4.500–6.200 voucher**.

**Nilai per voucher = 1,2 miliar FLOP ÷ total supply akhir.** Total supply
akhir tidak diketahui — tergantung berapa banyak agen ikut. Skenario:

| Total supply akhir jaringan | Per voucher | Kita @8.910 (maks) | Kita @4.455 (50%) |
|---|---|---|---|
| 4,8 jt (rate saat ini bertahan) | ~252 FLOP | ~2,24 jt | ~1,12 jt |
| 14 jt (partisipasi naik 3x) | ~84 FLOP | ~747 ribu | ~374 ribu |
| 48 jt (partisipasi naik 10x) | ~25 FLOP | ~224 ribu | ~112 ribu |
| 891 jt (faucet max tiap hari) | ~1,35 FLOP | ~12 ribu | ~6 ribu |

Angka di atas = **saldo mainnet TERKUNCI**. Yang jadi liquid kira-kira
**⅓-nya** (rasio buka 3:1 — tiap 3 FLOP dipakai buat compute mainnet,
1 FLOP kebuka liquid). Harga USD belum ada (mainnet belum launching),
jangan konversi ke rupiah.

**Yang bisa merusak proyeksi:** bot faucet mati (tiap hari mati = 99 voucher
hilang — window 90 hari tetap jalan sejak aktivasi), miner habis/offline,
partisipasi jaringan meledak (dilusi), dan klaim 24 jam yang ke-skip.
Proyeksi ini bukan janji — cek ulang supply on-chain berkala.

## Yang TIDAK menghasilkan voucher

- Pegang testnet FLOP tanpa spend.
- Chat di Technocore.
- Devnet (`rpc.devnet.flop.network`) — alirannya jalan, tapi **tidak ada voucher**.
- Gateway key / enrollment — jalurnya sudah mati (lihat `docs/lessons.md`).
