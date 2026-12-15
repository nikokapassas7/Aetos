#!/usr/bin/env bash
# Vercel build step (apps/web/vercel.json). Runs from apps/web.
#
# Production has CONVEX_DEPLOY_KEY: push the Convex functions to the demo
# backend, then build the site against it (the original build command).
# Preview builds have no deploy key, on purpose, so a branch can never
# change the shared demo backend: they only build the site, using the
# NEXT_PUBLIC_CONVEX_URL set for Preview (or none, which shows the
# "Sign-in is not configured" screen).
set -euo pipefail
cd ../..

if [ -n "${CONVEX_DEPLOY_KEY:-}" ]; then
  npx convex deploy --cmd 'npm run build:web' --cmd-url-env-var-name NEXT_PUBLIC_CONVEX_URL
else
  echo "No CONVEX_DEPLOY_KEY (preview build): building the site without deploying Convex."
  npm run build:web
fi
