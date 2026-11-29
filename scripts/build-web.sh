#!/usr/bin/env bash
# Builds the web version of GumaCart into web-build/ (what Firebase Hosting
# serves at https://gumacartfinal.web.app), plus the static files from
# hosting/: the App Links file for Android, letter avatars, the icon.
# Runs automatically before `firebase deploy --only hosting` (firebase.json).
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf web-build
npx expo export --platform web --output-dir web-build
cp -r hosting/.well-known hosting/avatars hosting/icon.png web-build/
echo "Web version built in web-build/"
