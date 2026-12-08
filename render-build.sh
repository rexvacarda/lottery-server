#!/usr/bin/env bash
set -euo pipefail

NODE_ROOT="$(dirname "$(dirname "$(command -v node)")")"

if [ ! -f "$NODE_ROOT/include/node/node.h" ]; then
  echo "ERROR: Node.js headers not found"
  exit 1
fi

npm ci --ignore-scripts

npm_config_nodedir="$NODE_ROOT" \
npm_config_build_from_source=true \
npm rebuild sqlite3 --foreground-scripts

node -e 'require("sqlite3"); console.log("PASS: SQLite loaded successfully")'