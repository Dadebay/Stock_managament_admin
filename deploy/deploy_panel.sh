#!/usr/bin/env bash
#
# Build the Vue panel (panel/) and ship it to the server.
#
# Files of earlier builds stay on the server, so a panel that is still open in
# a browser keeps working. index.html goes last: it switches to the new build.
#
# With a VPN on, the server is reached through the real network card:
#   STOCK_SSH="ssh -B en13" ./deploy/deploy_panel.sh
#
set -euo pipefail

SSH_TARGET="${STOCK_SSH_TARGET:-ubuntu@216.250.11.255}"
REMOTE_DIR="${STOCK_REMOTE_DIR:-/home/ubuntu/web}"

cd "$(dirname "$0")/../panel"
npm ci
npm test
npm run build
# nginx serves these with gzip_static.
find dist -type f \( -name '*.js' -o -name '*.css' -o -name '*.html' -o -name '*.svg' \) -exec gzip -9 -k -f {} +

rsync -az --exclude 'index.html*' -e "${STOCK_SSH:-ssh}" dist/ "$SSH_TARGET:$REMOTE_DIR/"
rsync -az --include 'index.html*' --exclude '*' -e "${STOCK_SSH:-ssh}" dist/ "$SSH_TARGET:$REMOTE_DIR/"
echo "Done: http://216.250.11.255/"
