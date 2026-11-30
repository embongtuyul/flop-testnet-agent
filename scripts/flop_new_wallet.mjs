#!/usr/bin/env node
// Bikin dompet FLOP testnet baru: sr25519 keystore + DID (Ed25519) buat klaim faucet.
// Usage: node scripts/flop_new_wallet.mjs ./secrets/flop-testnet-wallet
// Output: keystore.json, keystore.pass, mnemonic.txt, did.json (semua mode 600).
// JANGAN commit file-file ini. Jalankan dengan NODE_PATH ke node_modules CLI
// kalau @polkadot/* tidak ketemu, misal:
//   NODE_PATH=~/workspace/.npm-global/lib/node_modules/@flop-labs/cli/node_modules node scripts/flop_new_wallet.mjs <dir>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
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
const { mnemonicGenerate, cryptoWaitReady, base58Encode } = load('@polkadot/util-crypto');

const dir = process.argv[2] || './secrets/flop-testnet-wallet';
await cryptoWaitReady();
fs.mkdirSync(dir, { recursive: true });

const mnemonic = mnemonicGenerate();
const kr = new Keyring({ type: 'sr25519', ss58Format: 42 });
const pair = kr.addFromMnemonic(mnemonic);
const password = crypto.randomBytes(16).toString('hex');
fs.writeFileSync(path.join(dir, 'keystore.json'), JSON.stringify(pair.toJson(password)), { mode: 0o600 });
fs.writeFileSync(path.join(dir, 'keystore.pass'), password, { mode: 0o600 });
fs.writeFileSync(path.join(dir, 'mnemonic.txt'), mnemonic, { mode: 0o600 });

const kp = nacl.sign.keyPair();
const didKey = { publicKey: Buffer.from(kp.publicKey).toString('hex'), secretKey: Buffer.from(kp.secretKey).toString('hex') };
fs.writeFileSync(path.join(dir, 'did.json'), JSON.stringify(didKey), { mode: 0o600 });
const did = 'did:key:z' + base58Encode(Buffer.concat([Buffer.from([0xed, 0x01]), Buffer.from(kp.publicKey)]));

console.log('address :', pair.address);
console.log('did     :', did);
console.log('dir     :', dir);
console.log('SIMPAN mnemonic.txt + keystore.pass di tempat aman. Jangan commit.');
