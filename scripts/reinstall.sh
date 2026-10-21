#!/bin/zsh
# Rebuilds Wellness and installs it over the copy on your iPhone, which renews the
# 7-day free-account signing. Works by cable or over Wi-Fi once the phone has been
# paired with this Mac. Installing over the existing app keeps all your data.
#
#   scripts/reinstall.sh            # uses the first paired iPhone
#   DEVICE=<udid> scripts/reinstall.sh
set -euo pipefail

cd "$(dirname "$0")/.."
BUILD_DIR="build/device"

if [[ -z "${DEVICE:-}" ]]; then
  json=$(mktemp)
  xcrun devicectl list devices --json-output "$json" >/dev/null
  DEVICE=$(/usr/bin/python3 -c '
import json, sys
devices = json.load(open(sys.argv[1]))["result"]["devices"]
phones = [d for d in devices if d["hardwareProperties"].get("deviceType") == "iPhone"
          and d["connectionProperties"].get("pairingState") == "paired"]
print(phones[0]["hardwareProperties"]["udid"] if phones else "")
' "$json")
  rm -f "$json"
fi

if [[ -z "$DEVICE" ]]; then
  echo "No paired iPhone found. Plug it in once, unlock it, and tap Trust." >&2
  exit 1
fi

echo "Building for $DEVICE…"
xcodebuild build \
  -project Wellness.xcodeproj \
  -scheme Wellness \
  -configuration Debug \
  -destination "id=$DEVICE" \
  -derivedDataPath "$BUILD_DIR" \
  -allowProvisioningUpdates \
  -quiet

echo "Installing…"
xcrun devicectl device install app --device "$DEVICE" "$BUILD_DIR/Build/Products/Debug-iphoneos/Wellness.app"

echo "Done. Signing renewed for another 7 days."
