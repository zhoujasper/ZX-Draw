#!/bin/sh
# Deploy to Cloudflare Pages: copy only the public files into dist/ (functions/ is picked up from here).
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir dist
cp index.html style.css app.js zx-core.js zx-sim.js zx-pyzx.js zx-worker.js zxdiagram.sty dist/
printf '/\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n' > dist/_headers
npx wrangler@4 pages deploy dist --project-name zx-draw --branch main --commit-dirty=true
