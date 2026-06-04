#!/usr/bin/env bash
# One command to run GAYM. Builds the frontend if needed, then starts
# the server which hosts BOTH the app and the API on http://localhost:3001
set -e
cd "$(dirname "$0")"

# Node 22.5+ is required for the built-in SQLite module.
NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
NODE_MINOR=$(node -p "process.versions.node.split('.')[1]")
if [ "$NODE_MAJOR" -lt 22 ] || { [ "$NODE_MAJOR" -eq 22 ] && [ "$NODE_MINOR" -lt 5 ]; }; then
  echo "❌ Node $(node -v) is too old. Install Node 22.5+ (https://nodejs.org) and try again."
  exit 1
fi

echo "▶ Building frontend..."
cd client
[ -d node_modules ] || npm install
npm run build
cd ..

echo "▶ Starting server on http://localhost:3001 ..."
cd server
[ -d node_modules ] || npm install
npm start
