#!/usr/bin/env bash
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NODE_BIN="$(command -v node || command -v node.exe || true)"
if [ -z "$NODE_BIN" ]; then
  echo "node is required to run the model health probe" >&2
  exit 1
fi
exec "$NODE_BIN" "$DIR/model-probe.mjs" "$@"
