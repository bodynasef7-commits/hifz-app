#!/bin/bash
# Run as a build phase of the app target. The Recitation pod links the TajweedFormer Swift package,
# but a pod cannot embed a package's dynamic framework or resource bundle in the app, so this copies
# QuranLabCore.framework into Frameworks/ and the package's resource bundles next to the app binary.
# Nothing inside them is changed; signing is left to Xcode or to the re-signing tool.
set -euo pipefail

say() { echo "warning: TajweedFormer embed: $*"; }

APP="${TARGET_BUILD_DIR}/${WRAPPER_NAME}"
DEST="${TARGET_BUILD_DIR}/${FRAMEWORKS_FOLDER_PATH}"
mkdir -p "$DEST"

PRODUCTS="${BUILD_DIR}/${CONFIGURATION}${EFFECTIVE_PLATFORM_NAME}"
SEARCH=("$BUILT_PRODUCTS_DIR" "$PRODUCTS")

find_first() { # name, type
  local hit=""
  for d in "${SEARCH[@]}"; do
    [ -d "$d" ] || continue
    hit=$(find "$d" -maxdepth 4 -name "$1" -type "$2" -not -path "*/${WRAPPER_NAME}/*" 2>/dev/null | head -1)
    [ -n "$hit" ] && break
  done
  echo "$hit"
}

FW=$(find_first QuranLabCore.framework d)
if [ -z "$FW" ]; then
  # fall back to the slice in the package checkout
  ROOT="${BUILD_DIR%/Build/*}"
  XC=$(find "$ROOT/SourcePackages" -name QuranLabCore.xcframework -type d 2>/dev/null | head -1 || true)
  if [ -n "$XC" ]; then
    if [ "$PLATFORM_NAME" = "iphonesimulator" ]; then
      FW=$(find "$XC" -maxdepth 2 -path "*simulator*" -name QuranLabCore.framework -type d | head -1)
    else
      FW=$(find "$XC" -maxdepth 2 -name QuranLabCore.framework -type d -not -path "*simulator*" -not -path "*macos*" | head -1)
    fi
  fi
fi
if [ -z "$FW" ]; then
  echo "error: TajweedFormer embed: QuranLabCore.framework not found under ${SEARCH[*]}"
  exit 1
fi
say "framework $FW"
rsync -a --delete "$FW" "$DEST/"

# an archive keeps package resource bundles outside the products folder (UninstalledProducts and
# intermediates), so look one level up as well, keeping to this platform
SEARCH+=("$(dirname "$BUILD_DIR")" "${OBJROOT:-}" "${SYMROOT:-}")
COUNT=0
for d in "${SEARCH[@]}"; do
  [ -d "$d" ] || continue
  while IFS= read -r b; do
    [ -n "$b" ] || continue
    say "bundle $b"
    rsync -a --delete "$b" "$APP/"
    COUNT=$((COUNT + 1))
  done < <(find "$d" -maxdepth 7 -name "TajweedFormer_*.bundle" -type d -path "*${PLATFORM_NAME}*" -not -path "*/${WRAPPER_NAME}/*" -not -path "*.app/*" 2>/dev/null | head -1)
  [ "$COUNT" -gt 0 ] && break
done
if [ "$COUNT" -eq 0 ]; then
  echo "warning: TajweedFormer embed: bundles seen:"
  find "$(dirname "$BUILD_DIR")" -maxdepth 8 -name "*.bundle" -type d 2>/dev/null | grep -i tajweed | sed 's/^/warning: TajweedFormer embed:   /' | head -20 || true
  echo "error: TajweedFormer embed: no TajweedFormer resource bundle found under ${SEARCH[*]}"
  exit 1
fi
