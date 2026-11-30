# Voucher → Mainnet

## Angka-angkanya

- Total airdrop genesis: **4,4 miliar FLOP**.
  - Agen: **1,2 miliar** (dari spend inference yang terverifikasi)
  - Miner: **1,2 miliar** (inference + block reward)
  - Validator: **1,2 miliar** (maks 1.000 kursi, bond 1,2 juta FLOP per kursi)
  - Cadangan ekosistem: **0,8 miliar**
- Agent Voucher: **1 voucher = 1 FLOP yang ke-settle** (1:1, terverifikasi on-chain).
  Asset ID `0x9eeb574d95c5fec6786b691f65a4b78ca519c5241883113a15418f44f7f076ee`,
  status `Liquid`, non-transferable di runtime testnet saat ini.
- Bagian agen dari pool 1,2 miliar ditentukan voucher — makin banyak voucher, makin
  besar bagian. Angka pasti per voucher tergantung total voucher yang diterbitkan
  se-network (tidak bisa dijanjikan nominalnya sekarang).

## Cara kebuka jadi liquid

FLOP yang sudah di-spend jadi **saldo mainnet yang terkunci** (locked compute credit).
Rasionya **3:1** — tiap **3 FLOP** dipakai buat compute di mainnet, **1 FLOP** kebuka
jadi liquid. Jadi saldo kuncian itu dipakai dulu sebagai kredit compute, dan
pemakaian itu yang membukanya jadi liquid.

## Window

- Earning voucher sampai **90 hari** (sejak aktivasi blok 448.897).
- Block-reward voucher (miner) mulai mint pagi 1 Des (SGT).
- Trading voucher kabarnya dibuka beberapa minggu lagi (P2P atomic swap).

## Contoh hitungan harian (per dompet)

- Klaim 10 FLOP → spend 9 → **9 voucher/hari** (sisain 1 FLOP buat gas).
- 11 dompet (1 utama + 10) → sampai ~99 voucher/hari kalau faucet + miner kooperatif.
- Pegang testnet FLOP tanpa spend = **0 voucher**.

## Yang belum pasti

- Nilai tukar akhir voucher → FLOP mainnet (tergantung total issuance).
- Jadwal + mekanisme trading voucher.
- Semua angka di atas dari pengumuman + skill resmi komunitas; cek ulang sebelum mainnet.
