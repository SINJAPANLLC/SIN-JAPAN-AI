#!/bin/bash
set -e

echo "=== Building SIN JAPAN AI for production ==="

echo "1. Building frontend..."
pnpm --filter @workspace/ai-hub run build

echo "2. Copying frontend to API server..."
mkdir -p artifacts/api-server/dist/public
cp -r artifacts/ai-hub/dist/public/. artifacts/api-server/dist/public/

echo "3. Building API server..."
pnpm --filter @workspace/api-server run build

echo "=== Build complete ==="
