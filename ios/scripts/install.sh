#!/bin/bash
# Builds the OpenSky iPhone app and installs it on a connected, paired phone.
#
#   ios/scripts/install.sh            # build, sign, install, launch
#   ios/scripts/install.sh compile    # unsigned build only (checks the code compiles)
#
# Needs xcodegen and an Xcode signed in to the development team in project.yml.
#   OPENSKY_DEVICE   devicectl identifier of the phone (default: the first paired iPhone)
set -euo pipefail

MODE="${1:-install}"
HERE="$(cd "$(dirname "$0")/.." && pwd)"
BUILD_NO="$(git -C "$HERE" rev-list --count HEAD)"
DD="$HERE/build"

cd "$HERE"
xcodegen generate --quiet

SIGNING='-allowProvisioningUpdates'
[ "$MODE" = compile ] && SIGNING='CODE_SIGNING_ALLOWED=NO'

echo "==> building"
set -o pipefail
xcodebuild -project OpenSky.xcodeproj -scheme OpenSky -configuration Release \
  -destination 'generic/platform=iOS' -derivedDataPath "$DD" $SIGNING \
  CURRENT_PROJECT_VERSION="$BUILD_NO" build 2>&1 |
  grep -E 'error:|warning: .*OpenSky/|BUILD (SUCCEEDED|FAILED)|requires a provisioning|No profiles' || true
APP="$DD/Build/Products/Release-iphoneos/OpenSky.app"
[ -d "$APP" ] || { echo "error: build produced no app" >&2; exit 1; }
[ "$MODE" = compile ] && exit 0

DEVICE="${OPENSKY_DEVICE:-$(xcrun devicectl list devices 2>/dev/null | awk '/iPhone/ && /physical/ {for (i = 1; i <= NF; i++) if ($i ~ /^[0-9A-F]{8}-[0-9A-F]{16}$/) {print $i; exit}}')}"
[ -n "$DEVICE" ] || { echo "error: no paired iPhone found; plug it in and unlock it" >&2; exit 1; }

echo "==> installing on $DEVICE"
xcrun devicectl device install app --device "$DEVICE" "$APP"
xcrun devicectl device process launch --device "$DEVICE" com.whiteman.opensky
