#!/bin/sh
# Manual deploy to Cloudflare Workers (zx-draw.6pin.work). A git push to main also deploys (Workers Builds).
set -e
cd "$(dirname "$0")"
sh build.sh
npx wrangler@4 deploy
