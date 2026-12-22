#!/bin/sh
# Starts the APK on a running Android emulator / device and checks that the
# page runs (without ROMs), the menu opens and the button test sees a button.
cd "$(dirname "$0")/.."
mkdir -p test-out
PKG=io.github.kks2003.ep128web
FAIL=0

# waits until the text is on the screen (web content is in the dump too)
expect() {
  for i in $(seq 1 10); do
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
# the console's screen
adb shell wm size 960x1280
adb shell wm density 320
adb shell am start -W -n $PKG/.MainActivity
expect 1-start 'ep128emu_roms'
adb shell input gamepad keyevent KEYCODE_BUTTON_SELECT
expect 2-menu 'Teljes Ep128web'
# to the end of the list with the D-pad, one up, A
for i in 1 2 3 4 5 6 7 8 9 10 11; do adb shell input gamepad keyevent KEYCODE_DPAD_DOWN; done
adb shell input gamepad keyevent KEYCODE_DPAD_UP
adb exec-out screencap -p > test-out/2-menu-selected.png
adb shell input gamepad keyevent KEYCODE_BUTTON_A
expect 3-test 'WebView'
adb shell input gamepad keyevent KEYCODE_BUTTON_X
sleep 2
adb exec-out screencap -p > test-out/4-button.png
# from the log: uiautomator cannot read a text that keeps changing
if adb logcat -d | grep -q 'button test: .*BUTTON_X'; then echo "ok   4-button: BUTTON_X"
else echo "FAIL 4-button: no BUTTON_X in the log"; FAIL=1; fi
adb shell input keyevent KEYCODE_BACK
expect 5-back 'ep128emu_roms'
adb logcat -d > test-out/logcat.txt
grep -E 'chromium.*CONSOLE|E AndroidRuntime|FATAL' test-out/logcat.txt | head -40
if grep -q "FATAL EXCEPTION" test-out/logcat.txt; then echo "FAIL crash"; FAIL=1; fi
exit $FAIL
