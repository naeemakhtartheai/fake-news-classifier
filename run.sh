#!/usr/bin/env bash
# One-command launch of the NewsLens web app (needs Node.js 18+)
set -e
cd "$(dirname "$0")/frontendd"
command -v npm >/dev/null || { echo "Node.js is needed: https://nodejs.org"; exit 1; }
[ -d node_modules ] || npm ci
npm start
