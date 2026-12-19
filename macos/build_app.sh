#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
DIST_DIR="$SCRIPT_DIR/dist"
APP_BUNDLE="$DIST_DIR/Excalideck.app"
WEB_BUILD="$REPO_ROOT/excalidraw-app/build"

if [[ "${1:-}" != "--skip-web" ]]; then
  echo "1. Building production Excalideck web bundle..."
  export PATH="/Users/lukehorn/.local/node/bin:$PATH"
  (cd "$REPO_ROOT/excalidraw-app" && VITE_APP_DISABLE_SENTRY=true ../node_modules/.bin/vite build)
fi

echo "2. Assembling Excalideck.app bundle..."
rm -rf "$APP_BUNDLE"
mkdir -p "$APP_BUNDLE/Contents/MacOS" "$APP_BUNDLE/Contents/Resources/web"

cp "$SCRIPT_DIR/Info.plist" "$APP_BUNDLE/Contents/Info.plist"
cp -R "$WEB_BUILD/." "$APP_BUNDLE/Contents/Resources/web/"

echo "3. Generating multi-resolution macOS AppIcon.icns..."
ICONSET_DIR="$DIST_DIR/AppIcon.iconset"
rm -rf "$ICONSET_DIR"
mkdir -p "$ICONSET_DIR"
BASE_PNG="$DIST_DIR/icon_1024.png"
swift "$SCRIPT_DIR/generate_icon.swift" "$BASE_PNG"

sips -z 16 16     "$BASE_PNG" --out "$ICONSET_DIR/icon_16x16.png" >/dev/null
sips -z 32 32     "$BASE_PNG" --out "$ICONSET_DIR/icon_16x16@2x.png" >/dev/null
sips -z 32 32     "$BASE_PNG" --out "$ICONSET_DIR/icon_32x32.png" >/dev/null
sips -z 64 64     "$BASE_PNG" --out "$ICONSET_DIR/icon_32x32@2x.png" >/dev/null
sips -z 128 128   "$BASE_PNG" --out "$ICONSET_DIR/icon_128x128.png" >/dev/null
sips -z 256 256   "$BASE_PNG" --out "$ICONSET_DIR/icon_128x128@2x.png" >/dev/null
sips -z 256 256   "$BASE_PNG" --out "$ICONSET_DIR/icon_256x256.png" >/dev/null
sips -z 512 512   "$BASE_PNG" --out "$ICONSET_DIR/icon_256x256@2x.png" >/dev/null
sips -z 512 512   "$BASE_PNG" --out "$ICONSET_DIR/icon_512x512.png" >/dev/null
cp "$BASE_PNG"                      "$ICONSET_DIR/icon_512x512@2x.png"

python3 - "$ICONSET_DIR" "$APP_BUNDLE/Contents/Resources/AppIcon.icns" <<'PY'
import os, struct, sys

iconset_dir, out_path = sys.argv[1], sys.argv[2]
# Standard macOS PNG-backed ICNS OSTypes (16px..1024px including @2x Retina)
entries = [
    (b"icp4", "icon_16x16.png"),
    (b"ic11", "icon_16x16@2x.png"),
    (b"icp5", "icon_32x32.png"),
    (b"ic12", "icon_32x32@2x.png"),
    (b"ic07", "icon_128x128.png"),
    (b"ic13", "icon_128x128@2x.png"),
    (b"ic08", "icon_256x256.png"),
    (b"ic14", "icon_256x256@2x.png"),
    (b"ic09", "icon_512x512.png"),
    (b"ic10", "icon_512x512@2x.png"),
]
chunks = []
for ostype, fname in entries:
    with open(os.path.join(iconset_dir, fname), "rb") as f:
        data = f.read()
    chunks.append(ostype + struct.pack(">I", len(data) + 8) + data)
body = b"".join(chunks)
with open(out_path, "wb") as f:
    f.write(b"icns" + struct.pack(">I", len(body) + 8) + body)
print(f"Wrote {out_path} ({len(body) + 8} bytes)")
PY
rm -rf "$ICONSET_DIR"

echo "4. Compiling native Apple Silicon Swift binary..."
swiftc \
  -O \
  -g \
  -swift-version 5 \
  -framework Cocoa \
  -framework WebKit \
  -framework Network \
  -framework UniformTypeIdentifiers \
  -lsqlite3 \
  "$SCRIPT_DIR/Sources/main.swift" \
  -o "$APP_BUNDLE/Contents/MacOS/Excalideck"

echo "5. Signing Excalideck.app bundle..."
codesign --force --deep --sign - "$APP_BUNDLE"

echo "Built $APP_BUNDLE successfully!"
