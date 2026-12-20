#!/bin/bash
# Copy the games (HIVEFALL, RIFTWING, BULWARK, OVERCLOCK, SWELL, BLASTWAY, LOWPASS) into a checkout of dezboi/interrobang-site, ready for a pull request there.
# Usage, from this repo's root:  tools/publish.sh /path/to/interrobang-site [game ...]
# With no games named, all of them are copied.
set -e
SITE="$1"; shift || true
if [ -z "$SITE" ] || [ ! -f "$SITE/CNAME" ]; then
  echo "Give the path to a checkout of dezboi/interrobang-site." >&2; exit 1
fi
cd "$(dirname "$0")/.."
GAMES="$*"; [ -z "$GAMES" ] && GAMES="hivefall riftwing bulwark overclock swell blastway lowpass"
for g in $GAMES; do
  [ -d "$g" ] || { echo "No game folder: $g" >&2; exit 1; }
  rm -rf "$SITE/$g" && cp -r "$g" "$SITE/$g"
  echo "Copied $g"
done
