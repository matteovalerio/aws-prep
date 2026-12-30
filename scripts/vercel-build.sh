#!/bin/sh
# Build command on Vercel (see vercel.json): migrations first, so the new code
# never runs against an old schema.
set -e

if [ -n "$DATABASE_URL" ]; then
  # Migrations need a direct connection; Neon's integration sets it in DATABASE_URL_UNPOOLED.
  DATABASE_URL="${DATABASE_URL_UNPOOLED:-$DATABASE_URL}" npm run db:migrate
else
  echo "DATABASE_URL is not set: skipping database migrations."
fi

npm run build
