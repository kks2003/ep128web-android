#!/bin/sh
# Puts the built Ep128web page into webroot/web (packed into the APK).
#   scripts/fetch-web.sh            the gh-pages commit in ep128web.version
#   scripts/fetch-web.sh <dist>     a local Ep128web build (its dist/ folder)
# To update the emulator, write a newer gh-pages commit into ep128web.version.
set -e
cd "$(dirname "$0")/.."
rm -rf webroot
mkdir -p webroot/web
if [ -n "$1" ]; then
  cp -r "$1"/. webroot/web/
else
  SHA=$(cat scripts/ep128web.version)
  curl -fsSL --retry 3 -o webroot/src.tgz "https://github.com/kks2003/Ep128web/archive/$SHA.tar.gz"
  tar -xzf webroot/src.tgz -C webroot/web --strip-components=1
  rm webroot/src.tgz
fi
cd webroot/web
rm -rf pr-preview .github .nojekyll sw.js
# the app's own script and style (app/src/main/assets/web/app)
sed -i 's|</head>|<link rel="stylesheet" href="app/app.css"><script src="app/old.js"></script><script src="app/strings.js"></script><script src="app/pad.js"></script><script src="app/mapper.js"></script><script src="app/picker.js"></script><script src="app/border.js"></script><script src="app/app.js"></script></head>|' index.html
grep -q 'app/app.js' index.html
echo "webroot/web: $(cat build.txt 2>/dev/null)"
