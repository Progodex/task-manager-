#!/usr/bin/env bash
# Deploy the server folder to an EC2 instance over SSH.
#
# Usage:
#   EC2_HOST=ec2-user@1.2.3.4 KEY=~/keys/mykey.pem ./deploy/deploy.sh
#
# It copies the code (excluding node_modules and .env), installs prod deps
# on the instance, and restarts the app with pm2.

set -euo pipefail

: "${EC2_HOST:?Set EC2_HOST, e.g. ec2-user@1.2.3.4}"
: "${KEY:?Set KEY to your .pem path, e.g. ~/keys/mykey.pem}"
REMOTE_DIR="${REMOTE_DIR:-/home/ec2-user/file-upload-api}"

echo "→ Syncing code to $EC2_HOST:$REMOTE_DIR"
rsync -az --delete \
  --exclude node_modules \
  --exclude .env \
  --exclude .git \
  -e "ssh -i $KEY" \
  ./ "$EC2_HOST:$REMOTE_DIR/"

echo "→ Installing deps and restarting on the instance"
ssh -i "$KEY" "$EC2_HOST" bash -s <<EOF
  set -e
  cd "$REMOTE_DIR"
  npm ci --omit=dev
  pm2 startOrReload ecosystem.config.cjs
  pm2 save
EOF

echo "✓ Deployed."
