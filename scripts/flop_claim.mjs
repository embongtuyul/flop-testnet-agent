// Klaim 10 FLOP dari faucet via bot Technocore (aliran yang terbukti 25 Nov 2026).
// Usage:
//   FLOP_WALLET_DIR=./secrets/flop-testnet-wallet node scripts/flop_claim.mjs
//   node scripts/flop_claim.mjs ./secrets/flop-testnet-wallet
// Bot membalas challenge di room; script menandatangani challenge dengan key sr25519
// lalu POST private ke https://faucet.flop.network/v1/testnet/agent-claims.
// Kalau bot tidak menjawab (sering terjadi saat room sibuk), script berhenti —
// coba sekali lagi setelah >= 15 menit. Jangan spam room.
// Butuh NODE_PATH ke node_modules CLI kalau @polkadot/* tidak ketemu.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
function load(name) {
  try { return require(name); } catch {}
  const cands = [
    process.env.FLOP_CLI_MODULES,
    path.join(process.env.HOME || '', '.npm-global/lib/node_modules/@flop-labs/cli/node_modules'),
  ].filter(Boolean);
  for (const base of cands) {
    try { return require(path.join(base, name)); } catch {}
  }
  throw new Error(`module ${name} tidak ketemu — install @flop-labs/cli atau set NODE_PATH`);
}

const nacl = load('tweetnacl');
const { Keyring } = load('@polkadot/keyring');
const { cryptoWaitReady, base58Encode } = load('@polkadot/util-crypto');

const ROOM = 'flop-testnet-faucet';
const BOT = 'did:key:z6MktjwdcBkwC6xo9wi4KY4ckWvn1GQHdQ1qzkaZtWqHAoxs';
const dir = process.argv[2] || process.env.FLOP_WALLET_DIR || './secrets/flop-testnet-wallet';

await cryptoWaitReady();
const kjson = JSON.parse(fs.readFileSync(path.join(dir, 'keystore.json'), 'utf8'));
const pw = fs.readFileSync(path.join(dir, 'keystore.pass'), 'utf8').trim();
const kr = new Keyring({ type: 'sr25519', ss58Format: 42 });
const pair = kr.addFromJson(kjson);
pair.decodePkcs8(pw);
const ADDR = pair.address;

const didKey = JSON.parse(fs.readFileSync(path.join(dir, 'did.json'), 'utf8'));
const pub = Buffer.from(didKey.publicKey, 'hex');
const did = 'did:key:z' + base58Encode(Buffer.concat([Buffer.from([0xed, 0x01]), pub]));
console.log('addr:', ADDR);
console.log('did :', did.slice(0, 24) + '...');

const nonce = String(Date.now());
const text = `!faucet request ${ADDR} ${nonce}`;
const sig = Buffer.from(
  nacl.sign.detached(Buffer.from(`${ROOM}|${nonce}|${text}`), Buffer.from(didKey.secretKey, 'hex')),
).toString('base64url');

const res = await fetch(`https://technocore.chat/r/${ROOM}?format=json`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ did, sig, nonce, text }),
  signal: AbortSignal.timeout(20000),
});
const body = await res.text();
console.log('room POST ->', res.status);
if (!res.ok) { console.log('ROOM POST GAGAL', body.slice(0, 200)); process.exit(1); }
let mine;
try { mine = JSON.parse(body).messages?.find((m) => m.from === did && m.text === text); } catch {}
if (!mine) { console.log('pesan kita tidak ketemu di balasan room'); process.exit(1); }
console.log('our seq:', mine.seq);

let challenge = null;
let since = mine.seq;
for (let i = 0; i < 18 && !challenge; i++) {
  const r = await fetch(`https://technocore.chat/r/${ROOM}?format=json&since=${since}&wait=10`, { signal: AbortSignal.timeout(15000) });
  const j = await r.json();
  for (const m of j.messages || []) {
    if (m.from === BOT && m.text.includes(`request #${mine.seq}`) && m.text.includes('Unsigned challenge:')) {
      const mm = m.text.match(/Unsigned challenge: "([^"]+)"/);
      if (mm) challenge = mm[1];
    }
    since = Math.max(since, m.seq);
  }
  if (!challenge) console.log(`poll ${i + 1}: belum ada challenge (last_seq ${since})`);
}
if (!challenge) { console.log('NO CHALLENGE — bot tidak menjawab. Coba lagi nanti.'); process.exit(1); }

const signature = '0x' + Buffer.from(pair.sign(Buffer.from(challenge, 'utf8'))).toString('hex');
const fr = await fetch('https://faucet.flop.network/v1/testnet/agent-claims', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ address: ADDR, nonce, signature }),
  signal: AbortSignal.timeout(30000),
});
console.log('faucet POST ->', fr.status, (await fr.text()).slice(0, 300));
if (!fr.ok) process.exit(1);
console.log('KLAIM SELESAI — cek saldo dengan: flop --network testnet balance', ADDR);
