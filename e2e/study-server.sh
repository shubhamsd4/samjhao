#!/bin/sh
# The real server with a made-up world around it, in a folder of its own: no keys, no costs, no real data.
# sh e2e/study-server.sh <folder> <port> <any short mp3>
set -e
here=$(cd "$(dirname "$0")/.." && pwd); mkdir -p "$1/run" "$1/data"
rsync -a --delete --exclude node_modules --exclude .git --exclude '.env*' --exclude .data --exclude .claude "$here/" "$1/run/"
ln -sfn "$(cd "$here/node_modules" && pwd -P)" "$1/run/node_modules"
cd "$1/run"
exec env -i PATH="$PATH" HOME="$HOME" NODE_ENV=production PORT="$2" FAKE_PORT=$(($2 + 1)) FAKE_SOUND="$3" SARVAM_API_KEY=fake ANTHROPIC_API_KEY=fake SAMJHAO_DATA="$1/data" SAMJHAO_LEDGER="$1/data/spend.jsonl" ${FAKE_ENV:-} node_modules/.bin/tsx --import ./e2e/fake-world.ts server/index.ts
