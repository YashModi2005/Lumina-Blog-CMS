#!/usr/bin/env bash
# Build step on Render (see render.yaml): website, backend, and the small demo database.
set -euo pipefail
cd "$(dirname "$0")"

WEBSITE=blog-cms/blog-cms/blog-cms
BACKEND=blog-cms-backend/blog-cms-backend/blog-cms-backend

npm ci --include=dev --prefix "$WEBSITE"
npm run build --prefix "$WEBSITE"
npm ci --omit=dev --prefix "$BACKEND"

# FerretDB speaks the MongoDB language and needs no account or installation.
# The checksum makes sure we run exactly the file that was tested.
if [ "${DEMO_MODE:-}" = "true" ]; then
  mkdir -p "$BACKEND/.demo-db"
  curl -fsSL --retry 3 -o "$BACKEND/.demo-db/ferretdb" \
    https://github.com/FerretDB/FerretDB/releases/download/v1.24.0/ferretdb-linux-amd64
  echo "f54cabf3609326657a1291f54b72d7700433033383c0e45176e2329335cf810e  $BACKEND/.demo-db/ferretdb" | sha256sum -c -
  chmod +x "$BACKEND/.demo-db/ferretdb"
fi
