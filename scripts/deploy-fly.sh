#!/usr/bin/env bash
# Deploy Agentyr to Fly.io. Safe to re-run: existing app, volume, and secret
# are reused, so data and sessions survive redeploys.
#
# Usage:
#   ./scripts/deploy-fly.sh                # prompts for app name / password
#   APP=my-agentyr ./scripts/deploy-fly.sh # app name via env
#   ADMIN_PASSWORD='...' APP=my-agentyr ./scripts/deploy-fly.sh
#
# Requires flyctl, logged in: https://fly.io/docs/flyctl/install/
set -euo pipefail
cd "$(dirname "$0")/.."

if ! command -v flyctl >/dev/null 2>&1 && ! command -v fly >/dev/null 2>&1; then
  echo "flyctl not found. Install it first: https://fly.io/docs/flyctl/install/" >&2
  exit 1
fi
FLY="$(command -v flyctl || command -v fly)"

APP="${APP:-}"
if [ -z "$APP" ]; then
  read -r -p "Fly app name (globally unique, e.g. my-agentyr): " APP
fi
REGION="${REGION:-nrt}" # keep in sync with primary_region in fly.toml
VOLUME="${VOLUME:-agentyr_data}"

# 1. Create the app if it does not exist yet.
if "$FLY" apps list 2>/dev/null | awk '{print $1}' | grep -qx "$APP"; then
  echo "App '$APP' already exists, reusing it."
else
  echo "Creating app '$APP'..."
  "$FLY" apps create "$APP"
fi

# 2. Create the persistent volume (SQLite + uploads in /data) if missing.
#    Without it, data is lost on every deploy.
if "$FLY" volumes list --app "$APP" 2>/dev/null | grep -q "$VOLUME"; then
  echo "Volume '$VOLUME' already exists, reusing it."
else
  echo "Creating 1 GB volume '$VOLUME' in $REGION..."
  "$FLY" volumes create "$VOLUME" --app "$APP" --region "$REGION" --size 1 --yes
fi

# 3. Set the ADMIN_PASSWORD secret if it is not set yet.
if "$FLY" secrets list --app "$APP" 2>/dev/null | awk '{print $1}' | grep -qx "ADMIN_PASSWORD"; then
  echo "ADMIN_PASSWORD secret already set, keeping it."
else
  if [ -z "${ADMIN_PASSWORD:-}" ]; then
    read -r -s -p "Admin password for Agentyr: " ADMIN_PASSWORD
    echo
  fi
  if [ -z "$ADMIN_PASSWORD" ]; then
    echo "ADMIN_PASSWORD must not be empty." >&2
    exit 1
  fi
  "$FLY" secrets set "ADMIN_PASSWORD=$ADMIN_PASSWORD" --app "$APP"
fi

# 4. Deploy (fly.toml declares the /data mount and always-on machine).
echo "Deploying..."
"$FLY" deploy --app "$APP"

echo
echo "Done: https://$APP.fly.dev"
echo "Log in with the admin password you set."
