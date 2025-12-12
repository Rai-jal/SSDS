#!/bin/bash

# Script to fix ChunkLoadError in Next.js
echo "🔧 Fixing ChunkLoadError..."

# Navigate to the project directory
cd "$(dirname "$0")/.." || exit

echo "1. Clearing Next.js cache..."
rm -rf .next

echo "2. Clearing node_modules cache..."
rm -rf node_modules/.cache

echo "3. Clearing browser cache instructions:"
echo "   - Chrome/Edge: Press Ctrl+Shift+Delete (Cmd+Shift+Delete on Mac)"
echo "   - Firefox: Press Ctrl+Shift+Delete (Cmd+Shift+Delete on Mac)"
echo "   - Safari: Press Cmd+Option+E"

echo "4. Restarting dev server..."
echo "   Run: npm run dev"

echo "✅ Cache cleared! Please restart your dev server with 'npm run dev'"
