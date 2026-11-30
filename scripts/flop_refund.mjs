// Refund channel compute yang sudah kedaluwarsa via computeChannel.timeout().
// Usage:
//   FLOP_WALLET_DIR=./secrets/flop-testnet-wallet node scripts/flop_refund.mjs
//   node scripts/flop_refund.mjs ./secrets/flop-testnet-wallet
// Memindai semua channel milik dompet, submit timeout() buat yang sudah expired,
// dan mencetak saldo sebelum/sesudah. Channel yang belum expired dibiarkan.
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

const { ApiPromise, WsProvider } = load('@polkadot/api');
const { Keyring } = load('@polkadot/keyring');
const { cryptoWaitReady } = load('@polkadot/util-crypto');

const dir = process.argv[2] || process.env.FLOP_WALLET_DIR || './secrets/flop-testnet-wallet';
await cryptoWaitReady();
const kjson = JSON.parse(fs.readFileSync(path.join(dir, 'keystore.json'), 'utf8'));
const pw = fs.readFileSync(path.join(dir, 'keystore.pass'), 'utf8').trim();
const kr = new Keyring({ type: 'sr25519', ss58Format: 42 });
const pair = kr.addFromJson(kjson);
pair.decodePkcs8(pw);
const ME = pair.address;

const api = await ApiPromise.create({ provider: new WsProvider('wss://testnet.flop.network'), noInitWarn: true });
try {
  const headN = (await api.rpc.chain.getHeader()).number.toNumber();
  const bal0 = await api.query.system.account(ME);
  console.log('head:', headN, '| balance before:', Number(bal0.data.free.toString()) / 1e18, 'FLOP');
  const entries = await api.query.computeChannel.channels.entries();
  for (const [key, v] of entries) {
    const j = v.toJSON();
    if (!j || j.agent !== ME) continue;
    const id = '0x' + Buffer.from(key.args[0].toU8a()).toString('hex');
    const state = Object.keys(j.state)[0];
    const expiry = j.openedAt + (j.sla?.maxDuration || 0);
    const ackDeadline = j.state.pendingAck?.ackDeadline;
    const expired = state === 'open' ? headN > expiry : (ackDeadline ? headN > ackDeadline : false);
    console.log(id.slice(0, 14), 'state:', state, 'escrow:', Number(j.escrow) / 1e18, 'expired:', expired);
    if (!expired) continue;
    try {
      const tx = api.tx.computeChannel.timeout(id);
      const hash = await tx.signAndSend(pair, { nonce: -1 });
      console.log('  -> timeout tx:', hash.toString());
    } catch (e) {
      console.log('  -> timeout GAGAL:', String(e?.message || e).slice(0, 200));
    }
  }
  const bal1 = await api.query.system.account(ME);
  console.log('balance after:', Number(bal1.data.free.toString()) / 1e18, 'FLOP');
} finally {
  await api.disconnect();
}
