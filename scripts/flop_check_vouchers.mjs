// Cek saldo + Agent Voucher langsung dari RPC (jangan percaya flopscan).
// Usage: node scripts/flop_check_vouchers.mjs <SS58_ADDRESS>
// Butuh NODE_PATH ke node_modules CLI kalau @polkadot/* tidak ketemu.
import { createRequire } from 'node:module';
import path from 'node:path';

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

const AGENT_VOUCHER = '0x9eeb574d95c5fec6786b691f65a4b78ca519c5241883113a15418f44f7f076ee';
const MINER_BLOCK_VOUCHER = '0x78e5757334229e6422f53c9ee8117f2dab4b7f6dd08827d20d35df8fe5cce86e';

const addr = process.argv[2];
if (!addr) { console.log('usage: node scripts/flop_check_vouchers.mjs <SS58_ADDRESS>'); process.exit(2); }

const api = await ApiPromise.create({ provider: new WsProvider('wss://testnet.flop.network'), noInitWarn: true });
try {
  const header = await api.rpc.chain.getHeader();
  const genesis = api.genesisHash.toString();
  const acc = await api.query.system.account(addr);
  const free = Number(acc.data.free.toString()) / 1e18;
  const out = {
    network: 'flop_testnet',
    genesis,
    specVersion: api.runtimeVersion.specVersion.toNumber(),
    block: header.number.toNumber(),
    address: addr,
    nonce: acc.nonce.toNumber(),
    freeFlop: free,
    vouchers: [],
  };
  for (const [role, assetId] of [['Agent', AGENT_VOUCHER], ['MinerBlockReward', MINER_BLOCK_VOUCHER]]) {
    const v = await api.query.assets.account(assetId, addr);
    const j = v.toJSON();
    if (j) out.vouchers.push({ role, assetId, status: j.status ? Object.keys(j.status)[0] : 'Unknown', balanceFlop: Number(j.balance) / 1e18 });
  }
  console.log(JSON.stringify(out, null, 2));
} finally {
  await api.disconnect();
}
