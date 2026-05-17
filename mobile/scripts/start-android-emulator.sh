#!/usr/bin/env bash
set -euo pipefail

ANDROID_HOME="${ANDROID_HOME:-/home/apollinaire/Android/Sdk}"
ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-$ANDROID_HOME}"
AVD_NAME="${1:-Pixel_8}"

export ANDROID_HOME ANDROID_SDK_ROOT
export PATH="$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"

exec emulator -avd "$AVD_NAME" \
  -gpu swiftshader_indirect \
  -feature -Vulkan \
  -no-boot-anim \
  -no-snapshot-load \
  -no-snapshot-save \
  -camera-back none \
  -camera-front none
