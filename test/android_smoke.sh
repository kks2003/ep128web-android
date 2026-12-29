#!/bin/sh
# Runs the APK on an Android emulator / device, with test-files/ (the ROM
# package and Logika/NONOGRAM2026.CAS) as the games' folder: chooses the folder
# in Android's dialog, starts the game with the buttons, then the button test.
cd "$(dirname "$0")/.."
mkdir -p test-out
PKG=io.github.kks2003.ep128web
FAIL=0

pad() { for k in "$@"; do adb shell input gamepad keyevent "KEYCODE_$k"; done; }
shot() { adb exec-out screencap -p > "test-out/$1.png"; }
bad() { echo "FAIL $1"; FAIL=1; }

# more steps than the menu has items: to its end from anywhere
END=$(for i in $(seq 25); do printf "DPAD_DOWN "; done)

# waits until the text is on the screen (web content is in the dump too)
expect() {
  for i in 1 2 3 4 5 6 7 8 9 10; do
    adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1
    adb shell cat /sdcard/ui.xml > "test-out/$1.xml" 2>/dev/null
    if grep -qi "$2" "test-out/$1.xml"; then shot "$1"; echo "ok   $1: $2"; return 0; fi
    sleep 1
  done
  shot "$1"
  bad "$1: \"$2\" is not on the screen"
}
# taps the element with this text in the last dump
tap() {
  XY=$(tr '>' '\n' < "test-out/$1.xml" | grep -i "text=\"$2\"" | head -1 |
    sed -E 's/.*bounds="\[([0-9]+),([0-9]+)\]\[([0-9]+),([0-9]+)\]".*/\1 \2 \3 \4/' | awk '{print int(($1+$3)/2), int(($2+$4)/2)}')
  adb shell input tap $XY
}
# waits for a line of the page's console
log() {
  for i in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do
    L=$(adb logcat -d | grep CONSOLE | grep "$2" | tail -1)
    if [ -n "$L" ]; then echo "ok   $1: $(echo "$L" | sed -E 's/.*CONSOLE[^"]*"([^"]*)".*/\1/')"; return 0; fi
    sleep 1
  done
  bad "$1: \"$2\" is not in the log"
}

# with or without a network
network() { adb shell svc wifi $1; adb shell svc data $1; sleep 8; }

adb install -r ep128web-android.apk || exit 1
# the storage may not be ready right after the start
for i in 1 2 3 4 5 6 7 8 9 10; do
  adb shell mkdir -p /sdcard/TVC && adb push test-files/. /sdcard/TVC/ >/dev/null && break
  sleep 3
done
network disable
adb logcat -c
# the console's screen
adb shell wm size 960x1280
adb shell wm density 320
adb shell am start -W -n $PKG/.MainActivity
expect 1-start 'ep128emu_roms'

pad BUTTON_A
expect 2-folder 'use this folder'
tap 2-folder 'use this folder'
expect 3-allow 'text="allow"'
tap 3-allow 'allow'
log 4-library 'app: library TVC, 2 files'
log 4-roms 'app: opened ep128emu_roms'
expect 4-list 'NONOGRAM2026'
pad BUTTON_A
log 5-game 'app: opened NONOGRAM2026'
sleep 12
shot 5-game

# after a restart: the list and the ROMs without asking
adb shell am force-stop $PKG
adb logcat -c
adb shell am start -W -n $PKG/.MainActivity
expect 6-restart 'NONOGRAM2026'
log 6-library 'app: library TVC, 2 files'
pad BUTTON_A
log 6-game 'app: opened NONOGRAM2026'
sleep 12
# the on-screen keyboard with the buttons: key 1 starts an easy puzzle
pad BUTTON_L1 DPAD_RIGHT DPAD_RIGHT
sleep 1
shot 6-keyboard
adb shell input gamepad keyevent --longpress KEYCODE_BUTTON_A
pad BUTTON_B
sleep 3
shot 6-key1

# the system is English, so is the app; then Hungarian (the menu's fifth item
# from the end, the first language): the page loads again, the game goes on
pad BUTTON_SELECT
expect 7-menu-en 'games folder'
pad $END DPAD_UP DPAD_UP DPAD_UP DPAD_UP BUTTON_A
expect 7-languages 'Magyar'
pad $END DPAD_UP DPAD_UP DPAD_UP BUTTON_A
sleep 8
shot 7-after-language
pad BUTTON_SELECT
expect 7-menu 'Játékmappa'
# to the end of the list with the D-pad, one up, A
pad $END DPAD_UP BUTTON_A
sleep 4
pad BUTTON_X
log 8-test 'button test: .*BUTTON_X'
log 8-speed 'button test: .* fps'
log 8-sound 'hang: közvetlen.*késés [0-9]'
shot 8-test
# the refresh rate's menu item: fourth from the end
pad BACK
for r in 'gyors' 'a konzol'; do
  pad BUTTON_SELECT; sleep 2
  pad $END DPAD_UP DPAD_UP DPAD_UP BUTTON_A
  sleep 2
  pad BUTTON_SELECT; sleep 1
  pad $END
  expect "9-refresh-$(echo $r | cut -c1)" "Képfrissítés: $r"
  pad BUTTON_B; sleep 1
done
# the catalogue: without a network, with it (from the real server), then
# again without it, from the kept file
adb shell am force-stop $PKG
adb shell am start -W -n $PKG/.MainActivity
expect 11-list 'NONOGRAM2026'
pad BUTTON_L1; sleep 2
expect 11-online 'Halál'
pad BUTTON_A
log 11-offline 'app: download: '
shot 11-offline
network enable
pad DPAD_DOWN DPAD_UP
log 11-picture 'app: picture '
sleep 1
shot 11-picture
pad BUTTON_A
log 11-started 'app: opened online'
sleep 15
shot 11-game
# AnyShow (256k++), the 57th: its card's flash drive comes from the network too
pad BUTTON_THUMBL; sleep 2
pad $(for i in $(seq 56); do printf 'DPAD_DOWN '; done); sleep 1
shot 11-anyshow
pad BUTTON_A
log 11-flash 'app: flash drive [0-9]* bytes'
sleep 12
shot 11-flash
adb logcat -d | grep -E ' Ep128web|CONSOLE.*app: ' | cut -c1-250 | tail -12
network disable
adb shell am force-stop $PKG
adb logcat -d | grep CONSOLE | grep Error: | grep -v 'Failed to fetch\|not used in the app' && bad '11-errors'
adb logcat -c
adb shell am start -W -n $PKG/.MainActivity
expect 12-list 'NONOGRAM2026'
pad BUTTON_L1; sleep 2
pad BUTTON_A
log 12-kept 'app: opened online'
sleep 12
shot 12-game
adb logcat -d | grep CONSOLE | grep Error: | grep -v 'Failed to fetch\|not used in the app' && bad '12-errors'
# B in the list before a game was started: out to the launcher
adb shell am force-stop $PKG
for b in BUTTON_B BACK; do
  adb shell am start -W -n $PKG/.MainActivity
  expect "10-list-$b" 'NONOGRAM2026'
  pad $b; sleep 2
  F=$(adb shell dumpsys window | grep mCurrentFocus | tail -1)
  case "$F" in *$PKG*|'') bad "10-exit-$b: $F";; *) echo "ok   10-exit-$b: $F";; esac
done
adb logcat -d > test-out/logcat.txt
grep -E 'chromium.*CONSOLE|E AndroidRuntime' test-out/logcat.txt | grep -v 'button test' | cut -c1-200 | head -30
# of the app, in Java or in native code; Android's own uiautomator may crash too
grep -E "AndroidRuntime: Process: $PKG|DEBUG .*>>> $PKG" test-out/logcat.txt && bad crash
exit $FAIL
