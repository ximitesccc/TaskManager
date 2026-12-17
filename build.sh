#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
SDK="${ANDROID_SDK_ROOT:-/opt/android-sdk}"
BUILD_TOOLS="$SDK/build-tools/34.0.0"
PLATFORM="$SDK/platforms/android-34/android.jar"
QEMU_X86="${QEMU_X86:-qemu-x86_64-static}"
X86_LIB_PREFIX="${X86_LIB_PREFIX:-/usr/x86_64-linux-gnu}"
cd "$ROOT"

HOST_ARCH="$(uname -m)"
KEYSTORE="${TASKMANAGER_KEYSTORE:-$ROOT/keystore.jks}"
KEY_ALIAS="${TASKMANAGER_KEY_ALIAS:-taskmanager}"
KS_PASS="${TASKMANAGER_KS_PASS:-android}"
KEY_PASS="${TASKMANAGER_KEY_PASS:-$KS_PASS}"

if [ -n "${TASKMANAGER_KEYSTORE:-}" ] && [ ! -f "$KEYSTORE" ]; then
    echo "error: TASKMANAGER_KEYSTORE points to a missing file: $KEYSTORE" >&2
    exit 1
fi

rm -rf build/classes build/dex build/gen build/res-compiled.zip build/app.unaligned.apk build/app.aligned.apk build/app-before-dex.apk
mkdir -p build/classes build/dex build/gen

case "$HOST_ARCH" in
    x86_64|amd64)
        run_aapt2() {
            "$BUILD_TOOLS/aapt2" "$@"
        }
        run_zipalign() {
            LD_LIBRARY_PATH="$BUILD_TOOLS/lib64" "$BUILD_TOOLS/zipalign" "$@"
        }
        ;;
    *)
        run_aapt2() {
            "$QEMU_X86" -L "$X86_LIB_PREFIX" "$BUILD_TOOLS/aapt2" "$@"
        }
        run_zipalign() {
            LD_LIBRARY_PATH="$BUILD_TOOLS/lib64" \
                "$QEMU_X86" -L "$X86_LIB_PREFIX" "$BUILD_TOOLS/zipalign" "$@"
        }
        ;;
esac

echo "[1/4] javac"
LIB_CP=""
for jar in "$ROOT"/libs/*.jar; do
    LIB_CP="$LIB_CP:$jar"
done
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options \
    -bootclasspath "$PLATFORM" \
    -classpath "$PLATFORM:$BUILD_TOOLS/core-lambda-stubs.jar$LIB_CP" \
    -d build/classes java/com/dsh/taskmanager/*.java

echo "[2/4] d8"
mapfile -t CLASS_FILES < <(find build/classes -name '*.class')
mapfile -t LIB_JARS < <(find "$ROOT/libs" -name '*.jar' | sort)
"$BUILD_TOOLS/d8" --lib "$PLATFORM" --min-api 29 --output build/dex \
    "${CLASS_FILES[@]}" "${LIB_JARS[@]}"

echo "[3/4] aapt2"
run_aapt2 compile --dir res -o build/res-compiled.zip
run_aapt2 link \
    -o build/app.unaligned.apk \
    -I "$PLATFORM" \
    --manifest AndroidManifest.xml \
    -A assets \
    --min-sdk-version 29 \
    --target-sdk-version 34 \
    --version-code 9 \
    --version-name "1.2.4" \
    --java build/gen \
    build/res-compiled.zip
cp build/app.unaligned.apk build/app-before-dex.apk
zip -q -j build/app.unaligned.apk build/dex/classes.dex

echo "[4/4] sign"
run_zipalign -f -p 4 build/app.unaligned.apk build/app.aligned.apk
if [ ! -f "$KEYSTORE" ]; then
    KEY_PASS="$KS_PASS"
    echo "  no keystore found; generating a local-only signing key"
    keytool -genkeypair -v \
        -keystore "$KEYSTORE" \
        -storepass "$KS_PASS" -keypass "$KEY_PASS" \
        -alias "$KEY_ALIAS" \
        -keyalg RSA -keysize 2048 -validity 10000 \
        -dname "CN=DSH Task Manager, OU=DSH, O=DSH, L=Local, ST=Local, C=CN" \
        >/dev/null 2>&1
fi
TASKMANAGER_KS_PASS="$KS_PASS" TASKMANAGER_KEY_PASS="$KEY_PASS" \
    "$BUILD_TOOLS/apksigner" sign \
    --ks "$KEYSTORE" \
    --ks-pass env:TASKMANAGER_KS_PASS \
    --key-pass env:TASKMANAGER_KEY_PASS \
    --ks-key-alias "$KEY_ALIAS" \
    --min-sdk-version 29 \
    --v1-signing-enabled true \
    --v2-signing-enabled true \
    --v3-signing-enabled true \
    --out build/TaskManager-1.2.4.apk \
    build/app.aligned.apk
"$BUILD_TOOLS/apksigner" verify --print-certs build/TaskManager-1.2.4.apk | head -4
ls -lh build/TaskManager-1.2.4.apk
