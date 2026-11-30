#!/usr/bin/env bash
# Spend testnet FLOP ke miner dan settle kooperatif jadi Agent Voucher.
# Usage:
#   FLOP_WALLET_DIR=./secrets/flop-testnet-wallet \
#   bash scripts/flop_spend.sh <amount_flop> <miner_ss58> <model_slug> <endpoint_url> [prompt]
# Contoh:
#   bash scripts/flop_spend.sh 9.0 5GdiJAZLRpB4Ps3N8XsXCALwLgyrsSb5beV9xuZQsKevZmA3 qwen/qwen3-8b https://m2.138-201-203-184.sslip.io
# - Verifikasi miner dulu via POST /session/info-proof (ready + genesis + model cocok).
# - Escrow >= 3,5 FLOP (miner butuh ~1,31 FLOP buat biaya evidence). Rekomendasi 9,0.
# - Pakai --via force --endpoint. JANGAN --via auto tanpa endpoint (miner tidak attest).
# - Butuh binary `flop` (CLI 0.10.5) di PATH dan keystore di FLOP_WALLET_DIR.
set -euo pipefail

AMOUNT="${1:?Usage: flop_spend.sh <amount_flop> <miner_ss58> <model_slug> <endpoint_url> [prompt]}"
MINER="${2:?Missing miner SS58 address}"
MODEL="${3:?Missing model slug (e.g. qwen/qwen3-8b)}"
ENDPOINT="${4:?Missing miner HTTPS endpoint URL}"
PROMPT="${5:-Reply with one word: pong}"

WALLET_DIR="${FLOP_WALLET_DIR:-./secrets/flop-testnet-wallet}"
KS="$WALLET_DIR/keystore.json"
PASS_FILE="$WALLET_DIR/keystore.pass"
EXPECTED_GENESIS="918abd58fb16306b30ef3886514cfaebffecb4de43e82b6f8ec4795c43cfd800"

[[ -f "$KS" && -f "$PASS_FILE" ]] || { echo "ERROR: keystore.json / keystore.pass tidak ada di $WALLET_DIR" >&2; exit 1; }
command -v flop >/dev/null || { echo "ERROR: binary 'flop' tidak ada di PATH (npm i -g @flop-labs/cli@0.10.5)" >&2; exit 1; }

# Langkah 1: verifikasi miner siap + genesis cocok + model cocok
python3 - "$ENDPOINT" "$EXPECTED_GENESIS" "$MODEL" <<'PY'
import json, secrets, subprocess, sys
endpoint, expected_genesis, expected_model = sys.argv[1].rstrip('/'), sys.argv[2], sys.argv[3]
challenge = secrets.token_hex(32)
proc = subprocess.run(
    ["curl", "-fsS", "-m", "10", "-X", "POST", f"{endpoint}/session/info-proof",
     "-H", "Content-Type: application/json",
     "-d", json.dumps({"challenge": challenge})],
    capture_output=True, text=True)
if proc.returncode != 0:
    sys.stderr.write(f"ERROR: info-proof gagal untuk {endpoint}: {proc.stderr.strip()}\n"); sys.exit(2)
data = json.loads(proc.stdout)
if data.get("ready") is not True:
    sys.stderr.write(f"ERROR: miner di {endpoint} ready={data.get('ready')}\n"); sys.exit(2)
if data.get("genesis_hash") != expected_genesis:
    sys.stderr.write(f"ERROR: genesis tidak cocok di {endpoint}: {data.get('genesis_hash')}\n"); sys.exit(2)
served = (data.get("model_identity") or {}).get("requested_slug")
if served and served.lower() != expected_model.lower():
    sys.stderr.write(f"ERROR: model tidak cocok di {endpoint}: {served} vs {expected_model}\n"); sys.exit(2)
print(f"miner OK: {endpoint} model {served or expected_model} ready=true")
PY

# Langkah 2: session direct (escrow >= 3,5 FLOP)
export FLOP_KEY_PASSWORD="$(cat "$PASS_FILE")"
flop \
  --network testnet \
  --keystore "$KS" \
  --password-env FLOP_KEY_PASSWORD \
  session run \
  --miner "$MINER" \
  --model "$MODEL" \
  --prompt "$PROMPT" \
  --max-flop "$AMOUNT" \
  --max-tokens 32 \
  --max-duration 1200 \
  --via force \
  --endpoint "$ENDPOINT" \
  --json
