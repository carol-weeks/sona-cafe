#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Builds the Linux download for a release: dist/SonaCafe-Linux.tar.gz
# and dist/SonaCafe-Linux-Installer.sh.
#   bash scripts/make-linux-download.sh [TAG]     (default: the newest tag)
# The download holds the app's code from TAG, with the Linux installer
# scripts from the current branch. The starter "sona-cafe" at the top runs it.
set -euo pipefail
cd "$(dirname "$0")/.."
TAG=${1:-$(git describe --tags --abbrev=0)}
OUT=dist; mkdir -p "$OUT"
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT
git archive --prefix=SonaCafe/ "$TAG" | tar x -C "$W"
mkdir -p "$W/SonaCafe/scripts"
cp scripts/build-linux.sh scripts/linux-installer.sh scripts/make-linux-download.sh "$W/SonaCafe/scripts/"
cp sona-cafe "$W/SonaCafe/sona-cafe"
# Only the starter and the .sh scripts may be marked as programs.
find "$W/SonaCafe" -type f ! -name '*.sh' -exec chmod a-x {} +
chmod +x "$W/SonaCafe/sona-cafe" "$W/SonaCafe"/scripts/*.sh
tar czf "$OUT/SonaCafe-Linux.tar.gz" --owner=0 --group=0 --sort=name -C "$W" SonaCafe
cp scripts/linux-installer.sh "$OUT/SonaCafe-Linux-Installer.sh"
echo "Made $OUT/SonaCafe-Linux.tar.gz and $OUT/SonaCafe-Linux-Installer.sh from $TAG."
