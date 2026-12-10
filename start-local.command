#!/bin/bash
cd -- "$(dirname -- "$0")" || exit 1
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 22 or newer is needed. Install Node.js, then run this again."
  read -r -p "Press Enter to close."
  exit 1
fi
node server.mjs
