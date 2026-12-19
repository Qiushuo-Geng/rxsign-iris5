#!/usr/bin/env bash
# Start the RxSign dev server.
# Usage: ./scripts/start.sh            # mock mode, http://127.0.0.1:3199
#        RX_SPEAK_MODE=live SIGN_SPEAK_API_KEY=s8k_sk_... ./scripts/start.sh
set -euo pipefail
cd "$(dirname "$0")/.."
exec node scripts/dev-server.mjs
