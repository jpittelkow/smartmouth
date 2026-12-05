#!/usr/bin/env bash
# Runs ON the server (piped by scripts/deploy.sh). Creates the settings file once; never overwrites it, so keys
# added by hand (OPENROUTER_API_KEY, ADMIN_PASSWORD) survive deploys.
set -euo pipefail
APPDATA=/mnt/apps/appdata/smartmouth
mkdir -p "$APPDATA/data"
chown 1000:1000 "$APPDATA/data"
if [ ! -f "$APPDATA/.env" ]; then
  ADMIN=$(head -c 24 /dev/urandom | base64 | tr -d '/+=' | head -c 32)
  cat > "$APPDATA/.env" <<EOF
# Docker reads each line as is: no quotes around a value, and no comment after one.
PORT=8470
PUBLIC_URL=https://play.303.social
EXTRA_ORIGINS=
DATA_DIR=/data
ADMIN_PASSWORD=$ADMIN
OPENROUTER_API_KEY=
AI_VOICE_MODEL=elevenlabs/eleven-v4
EOF
  chmod 600 "$APPDATA/.env"
  echo "created $APPDATA/.env with a random ADMIN_PASSWORD (read it there; add OPENROUTER_API_KEY by hand)"
fi
