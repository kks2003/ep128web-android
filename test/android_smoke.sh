#!/bin/sh
# Starts the APK on a running Android emulator / device and checks that the
# page runs (without ROMs), the menu opens and the button test sees a button.
cd "$(dirname "$0")/.."
mkdir -p test-out
PKG=io.github.kks2003.ep128web
FAIL=0

# waits until the text is on the screen (web content is in the dump too)
expect() {
  for i in $(seq 1 20); do
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
    adb shell cat /sdcard/ui.xml > "test-out/$1.xml" 2>/dev/null
    if grep -q "$2" "test-out/$1.xml"; then
      adb exec-out screencap -p > "test-out/$1.png"
      echo "ok   $1: $2"
      return 0
    fi
    sleep 2
  done
  adb exec-out screencap -p > "test-out/$1.png"
  echo "FAIL $1: \"$2\" is not on the screen"
  FAIL=1
}

adb install -r ep128web-android.apk || exit 1
adb logcat -c
adb shell am start -W -n $PKG/.MainActivity
expect 1-start 'ep128emu_roms'
adb shell input gamepad keyevent KEYCODE_BUTTON_SELECT
expect 2-menu 'Gombteszt'
XY=$(tr '>' '\n' < test-out/2-menu.xml | grep 'text="Gombteszt' | sed -E 's/.*bounds="\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]".*/\1 \2 \3 \4/' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}')
adb shell input tap $XY
expect 3-test 'WebView'
adb shell input gamepad keyevent KEYCODE_BUTTON_X
expect 4-button 'BUTTON_X'
tr '>' '\n' < test-out/4-button.xml | grep -o 'text="[^"]*"' | grep -v '""'
adb shell input keyevent KEYCODE_BACK
expect 5-back 'ep128emu_roms'
adb logcat -d > test-out/logcat.txt
grep -E 'chromium.*CONSOLE|AndroidRuntime|FATAL' test-out/logcat.txt | head -40
if grep -q "FATAL EXCEPTION" test-out/logcat.txt; then echo "FAIL crash"; FAIL=1; fi
exit $FAIL
