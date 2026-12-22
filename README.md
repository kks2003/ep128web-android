# ep128web-android

Az [Ep128web](https://github.com/kks2003/Ep128web) emulátor (Enterprise 128 és
Videoton TVC) Android-appként, kézikonzolra: Anbernic RG476H (Android 13).
Teljesen net nélkül működik: minden az APK-ban van, az app internet-engedélyt
sem kér.

**Állapot: próbaváltozat (0.1).**

## Telepítés

1. Töltsd le az APK-t (bejelentkezés nem kell):
   **[ep128web-android-0.1.apk](https://github.com/kks2003/ep128web-android/raw/main/apk/ep128web-android-0.1.apk)**
2. Másold microSD-re, és a konzol fájlkezelőjéből telepítsd (engedélyezni kell
   az ismeretlen forrásból való telepítést).
3. Másold a kártyára az `ep128emu_roms-2.0.11.bin` ROM-csomagot is
   ([ep128.hu](http://ep128.hu/Emu/ep128emu_roms-2.0.11.bin)). Az appban
   Select → *Játék vagy ROM betöltése…*. Csak egyszer kell, az app megjegyzi.
   A ROM-ok szerzői jogi okból nincsenek a csomagban.

## Tesztelőknek

Ezeket jó lenne tudni (igazi RG476H-n az app még nem volt kipróbálva):

1. Select → *Gombteszt és gépadatok*: nyomd végig az összes gombot, mozgasd a
   karokat, és készíts róla fotót. Ha a Select nem nyitja meg a menüt, próbáld
   a Vissza gombot.
2. Betölthető-e a ROM-csomag és egy játék (`.cas`, `.zip`, `.dsk`)?
3. Jó-e a hang, a sebesség és a görgetés?
4. Kilépés és újraindítás után megmaradt-e a ROM és a gyorsmentés?

A visszajelzést az [Issues](https://github.com/kks2003/ep128web-android/issues)
oldalra várjuk.

## Gombok

| Gomb | Mit csinál |
| --- | --- |
| D-pad, bal kar | botkormány (1. port) |
| A, B | tűz |
| X | SPACE |
| Y, Start | RETURN |
| R2 | ESC |
| L1 | képernyő-billentyűzet be / ki |
| R1 | turbó be / ki |
| L2 | vissza 5 másodpercet (az első megnyomás bekapcsolja) |
| Select, Vissza | menü (betöltés, gyorsmentés, reset, teljes felület, gombteszt, kilépés) |

A *Teljes Ep128web-felület* a weboldal összes beállítását mutatja (gépválasztás,
lemezek, kártyák, képernyő-effektek); a Vissza gomb visszavisz a játékhoz. A
letöltések (állapot, lemez, kép) a `Download/Ep128web` mappába kerülnek.

## Fordítás

JDK 17+ és Android SDK (platform 35) kell:

```sh
scripts/fetch-web.sh        # az Ep128web kész oldala (scripts/ep128web.version szerint)
./gradlew assembleDebug     # app/build/outputs/apk/debug/app-debug.apk
```

- Az emulátor frissítése: az Ep128web `gh-pages` ágának új commitját kell a
  `scripts/ep128web.version` fájlba írni.
- Tesztek: `node test/web_test.js <ROM-csomag> [játék.cas]` (az oldal része,
  Playwright) és `test/android_smoke.sh` (Android 13 emulátoron, a CI futtatja).
- Az `app/sideload.keystore` szándékosan nyilvános próbakulcs, hogy az új
  változat a régire telepíthető legyen. Áruházi kiadáshoz saját kulcs kell.

## Licenc

GPL-2.0-or-later, mert az APK az [ep128emu](https://github.com/istvan-v/ep128emu)
(Varga István) magját tartalmazza. Az emulátor forrása az
[Ep128web](https://github.com/kks2003/Ep128web) repóban van; a beépített
változat commitja az oldal `build.txt` fájljában olvasható.
