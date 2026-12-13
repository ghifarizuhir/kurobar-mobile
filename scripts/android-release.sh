#!/usr/bin/env bash
# Build, sign, and verify the KuroBar Android release APK(s).
#
# Required (or put them in src-tauri/gen/android/keystore.properties):
#   KUROBAR_KEYSTORE          path to the .jks/.keystore
#   KUROBAR_KEYSTORE_PASSWORD
#   KUROBAR_KEY_ALIAS
#   KUROBAR_KEY_PASSWORD      defaults to the keystore password
#
# Optional:
#   KUROBAR_VERSION_NAME      default: tauri.conf.json version
#   KUROBAR_VERSION_CODE      default: 1 (CI should pass a monotonic value)
#   KUROBAR_TARGETS           default: "aarch64 armv7"
#   KUROBAR_SPLIT_PER_ABI     default: 1
#   KUROBAR_UNIVERSAL         set to 1 to build one universal APK instead
#
# Outputs land in src-tauri/gen/android/app/build/outputs/apk/release/.

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export ANDROID_HOME
if [[ -z "${NDK_HOME:-}" ]]; then
  NDK_HOME="$(find "$ANDROID_HOME/ndk" -mindepth 1 -maxdepth 1 -type d 2>/dev/null | sort -V | tail -1)"
fi
if [[ -z "${JAVA_HOME:-}" ]]; then
  for candidate in "$HOME/.local/opt"/jdk-17* /usr/lib/jvm/java-17-openjdk*; do
    if [[ -x "$candidate/bin/java" ]]; then
      JAVA_HOME="$candidate"
      break
    fi
  done
fi
if [[ -z "${NDK_HOME:-}" || ! -d "$NDK_HOME" ]]; then
  echo "error: NDK_HOME is not set and no NDK was found under $ANDROID_HOME/ndk" >&2
  exit 2
fi
if [[ -z "${JAVA_HOME:-}" || ! -x "$JAVA_HOME/bin/java" ]]; then
  echo "error: JAVA_HOME is not set and no JDK 17 was found" >&2
  exit 2
fi
export NDK_HOME JAVA_HOME
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"

KEYSTORE_PROPERTIES="$ROOT/src-tauri/gen/android/keystore.properties"
TEMP_KEYSTORE_PROPERTIES=0
cleanup() {
  if [[ "$TEMP_KEYSTORE_PROPERTIES" == "1" ]]; then
    rm -f "$KEYSTORE_PROPERTIES"
  fi
}
trap cleanup EXIT
if [[ ! -f "$KEYSTORE_PROPERTIES" ]]; then
  : "${KUROBAR_KEYSTORE:?set KUROBAR_KEYSTORE or create $KEYSTORE_PROPERTIES}"
  if [[ ! -f "$KUROBAR_KEYSTORE" ]]; then
    echo "error: KUROBAR_KEYSTORE does not exist: $KUROBAR_KEYSTORE" >&2
    exit 2
  fi
  : "${KUROBAR_KEYSTORE_PASSWORD:?set KUROBAR_KEYSTORE_PASSWORD}"
  : "${KUROBAR_KEY_ALIAS:?set KUROBAR_KEY_ALIAS}"
  : "${KUROBAR_KEY_PASSWORD:=${KUROBAR_KEYSTORE_PASSWORD}}"
  # Gradle's daemon does not reliably inherit new environment variables, so
  # write a short-lived properties file that the build reads directly.
  umask 077
  cat > "$KEYSTORE_PROPERTIES" <<EOF
storeFile=$KUROBAR_KEYSTORE
storePassword=$KUROBAR_KEYSTORE_PASSWORD
keyAlias=$KUROBAR_KEY_ALIAS
keyPassword=$KUROBAR_KEY_PASSWORD
EOF
  TEMP_KEYSTORE_PROPERTIES=1
fi

VERSION_NAME="${KUROBAR_VERSION_NAME:-$(node -p "require('./src-tauri/tauri.conf.json').version")}"
VERSION_CODE="${KUROBAR_VERSION_CODE:-$(node -p "const v=require('./src-tauri/tauri.conf.json').version.split('-')[0].split('.').map(Number); v[0]*10000+v[1]*100+v[2]")}"
export KUROBAR_VERSION_NAME="$VERSION_NAME"
export KUROBAR_VERSION_CODE="$VERSION_CODE"

if [[ "${KUROBAR_UNIVERSAL:-0}" == "1" ]]; then
  BUILD_ARGS=(--apk --ci)
else
  read -r -a TARGET_LIST <<< "${KUROBAR_TARGETS:-aarch64 armv7}"
  BUILD_ARGS=(--apk --ci --target "${TARGET_LIST[@]}")
  if [[ "${KUROBAR_SPLIT_PER_ABI:-1}" == "1" ]]; then
    BUILD_ARGS+=(--split-per-abi)
  fi
fi

echo "Building KuroBar $VERSION_NAME ($VERSION_CODE) for ${KUROBAR_TARGETS:-universal}…"
find "$ROOT/src-tauri/gen/android/app/build/outputs/apk" \
  -type f -name '*-unsigned.apk' -delete 2>/dev/null || true
npx tauri android build "${BUILD_ARGS[@]}"

APK_ROOT="$ROOT/src-tauri/gen/android/app/build/outputs/apk"
APKS=()
while IFS= read -r apk; do
  APKS+=("$apk")
done < <(find "$APK_ROOT" -type f -path '*/release/*.apk' ! -name '*-unsigned.apk' | sort)
if [[ ${#APKS[@]} -eq 0 ]]; then
  echo "error: no release APKs found under $APK_ROOT" >&2
  exit 3
fi

BUILD_TOOLS="$(find "$ANDROID_HOME/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -1)"
APKSIGNER="$BUILD_TOOLS/apksigner"
if [[ ! -x "$APKSIGNER" ]]; then
  echo "error: apksigner not found under $ANDROID_HOME/build-tools" >&2
  exit 4
fi

for apk in "${APKS[@]}"; do
  echo
  echo "Verifying $(basename "$apk")"
  "$APKSIGNER" verify --verbose "$apk"
  sha256sum "$apk" | tee "$apk.sha256"
  ls -lh "$apk"
done
