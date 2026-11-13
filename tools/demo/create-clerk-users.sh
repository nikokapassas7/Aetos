#!/usr/bin/env bash
# Creates the four shared demo logins in the Clerk demo application.
# You type the shared password once; it is never written to disk or shown.
# Run from a scratch folder (NOT the Aetos repo, so it can't touch the repo's
# Clerk keys), after:  npx -y clerk@latest auth login
set -euo pipefail

APP_ID="${1:?Usage: create-clerk-users.sh <clerk_application_id>}"

read -r -s -p "Shared demo password (at least 12 characters): " PASSWORD
echo
[ "${#PASSWORD}" -ge 12 ] || { echo "Too short."; exit 1; }

npx -y clerk@latest link --app "$APP_ID"

create() { # role first last
  echo "Creating demo-$1@example.test"
  npx -y clerk@latest users create --email "demo-$1@example.test" \
    --first-name "$2" --last-name "$3" --password "$PASSWORD" --yes
}
create enterprise Alex Morgan
create segmentlead Jordan Lee
create leadengineer Priya Shah
create engineer Sam Okafor
echo "Done. Next, copy each user's id from the Clerk dashboard (Users)."
