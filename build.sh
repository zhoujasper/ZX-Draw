#!/bin/sh
# Copy only the public files into dist/ (used by deploy.sh and by Cloudflare's Git builds).
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir dist
cp index.html style.css app.js zx-core.js zx-sim.js zx-pyzx.js zx-worker.js zxdiagram.sty dist/
printf '/\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n' > dist/_headers
