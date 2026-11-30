#!/usr/bin/env node
// Cari miner FLOP testnet yang live & ready.
// Endpoint miner TIDAK ada di flopscan/docs — operator independen mem-publish URL
// mereka di GitHub Issue flop-labs/network#1884. Script ini mengambil komentar issue,
// mengekstrak URL HTTPS, lalu memverifikasi tiap endpoint via POST /session/info-proof
// (harus ready:true + genesis_hash flop_testnet).
//
// Usage:
//   node scripts/flop_find_miners.mjs [--model qwen/qwen3-14b] [--limit 5] [--json]
// Butuh NODE_PATH ke node_modules CLI kalau @polkadot/* tidak ketemu.
import crypto from 'node:crypto';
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

const { encodeAddress } = load('@polkadot/util-crypto');

const EXPECTED_GENESIS = '918abd58fb16306b30ef3886514cfaebffecb4de43e82b6f8ec4795c43cfd800';
const args = process.argv.slice(2);
const modelFilter = (args[args.indexOf('--model') + 1] || '').toLowerCase();
const limit = parseInt(args[args.indexOf('--limit') + 1] || '5', 10);
const asJson = args.includes('--json');

const headers = { 'User-Agent': 'flop-testnet-agent', Accept: 'application/vnd.github+json' };
const ghToken = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
if (ghToken) headers.Authorization = `Bearer ${ghToken}`;
let res;
for (let attempt = 0; attempt < 2; attempt++) {
  res = await fetch('https://api.github.com/repos/flop-labs/network/issues/1884/comments?per_page=100', {
    headers,
    signal: AbortSignal.timeout(20000),
  });
  if (res.ok || res.status !== 403) break;
  await new Promise((r) => setTimeout(r, 5000));
}
if (!res.ok) {
  console.error('GitHub API gagal:', res.status, res.status === 403 ? '(rate limit tanpa token — set GITHUB_TOKEN)' : '');
  process.exit(1);
}
const comments = await res.json();
const urls = new Set();
for (const c of comments) {
  for (const m of String(c.body || '').matchAll(/https?:\/\/[A-Za-z0-9.\-:]+(?:\/[A-Za-z0-9._~:/?#@!$&'()*+,;=-]*)?/g)) {
    const u = m[0].replace(/[).,]+$/, '');
    if (u.includes('github.com') || u.includes('flop.network') || u.includes('flopscan')) continue;
    urls.add(u.replace(/\/$/, ''));
  }
}

const ready = [];
await Promise.all([...urls].map(async (url) => {
  try {
    const challenge = crypto.randomBytes(32).toString('hex');
    const r = await fetch(`${url}/session/info-proof`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challenge }),
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) return;
    const d = await r.json();
    if (d.ready !== true || d.genesis_hash !== EXPECTED_GENESIS) return;
    const slug = d.model_identity?.requested_slug || '';
    if (modelFilter && slug.toLowerCase() !== modelFilter) return;
    const accountId = (d.account_id || '').replace(/^0x/, '');
    const miner = accountId ? encodeAddress('0x' + accountId, 42) : '(tidak diketahui)';
    ready.push({ url, miner, model: slug, version: d.version || d.image?.version || '' });
  } catch {}
}));

ready.sort((a, b) => a.url.localeCompare(b.url));
const picked = ready.slice(0, limit);
if (asJson) {
  console.log(JSON.stringify({ scanned: urls.size, ready: picked }, null, 2));
} else {
  console.log(`Scanned ${urls.size} candidate endpoints from Issue #1884 -> ${ready.length} live & ready on flop_testnet.`);
  if (!picked.length) {
    console.log('\nNo matching ready miners found right now. Try again without --model or check https://github.com/flop-labs/network/issues/1884');
  }
  for (const m of picked) {
    console.log(`\n- ${m.url}${m.version ? ` (${m.version})` : ''}`);
    console.log(`  Miner SS58 : ${m.miner}`);
    console.log(`  Model Slug : ${m.model}`);
  }
  if (picked.length) {
    const m = picked[0];
    console.log('\nReady-to-run spend command (fastest ready miner):');
    console.log(`FLOP_WALLET_DIR=./secrets/flop-testnet-wallet bash scripts/flop_spend.sh 9.0 ${m.miner} ${m.model} ${m.url} "Reply with one word: pong"`);
  }
}
