# ep128web-android

Az [Ep128web](https://github.com/kks2003/Ep128web) emulátor (Enterprise 128 és
Videoton TVC) Android-appként, kézikonzolra: Anbernic RG476H (Android 13).
Net nélkül működik: minden az APK-ban van. Internet csak az *Online* fülhöz kell
(a tvc.homeserver.hu programjai) és egyszer a TVC256k++ kártya flash-képéhez (a
kártya GitHub-repójából); az app más címre nem tud csatlakozni.

**Állapot: próbaváltozat (0.10).** RG476H-n (V1.53) a 0.1 kipróbálva: a gombok
jól működnek, a sebesség 100%.

## Telepítés

1. Töltsd le az APK-t (bejelentkezés nem kell):
   **[ep128web-android-0.10.apk](apk/ep128web-android-0.10.apk)** (a megnyíló
   oldalon a letöltés gomb).
2. A microSD-n csinálj egy mappát, például `TVC`, és tedd bele a játékokat
   (almappák is lehetnek) és az `ep128emu_roms-2.0.11.bin` ROM-csomagot
   ([ep128.hu](http://ep128.hu/Emu/ep128emu_roms-2.0.11.bin)). A ROM-ok szerzői
   jogi okból nincsenek az appban.
3. Telepítsd az APK-t a konzol fájlkezelőjéből (engedélyezni kell az ismeretlen
   forrásból való telepítést).
4. Indítsd el, nyomj **A**-t, válaszd ki a mappát, és engedélyezd a hozzáférést.
   A ROM-csomagot az app magától betölti. Mindezt csak egyszer kell.
   Ha az első indításkor van internet, a ROM-csomagot a tvc.homeserver.hu-ról
   is letölti.

## Játékválasztó

Indításkor ez jelenik meg; játék közben a Select → *Játékválasztó* vagy a kar
benyomása (L3 / R3) hozza elő, addig a játék áll.

| Gomb | Mit csinál |
| --- | --- |
| D-pad fel / le | léptetés (nyomva tartva fut) |
| D-pad balra / jobbra | lapozás |
| A, Start | indítás |
| X | kedvenc be / ki |
| Y | indítás a mappa összes fájljával (több részes, utántöltős játékhoz; ezek legyenek külön almappában vagy egy zipben) |
| L1 / R1 | fülek: Mind, Kedvencek, Legutóbbiak, Online |
| L2 / R2 | előző / következő kezdőbetű |
| B, Vissza | vissza a játékhoz; ha még nem indult semmi, kilépés a konzol felületére |

Ismert fájlok: `.cas .com .bas .prg .tap .tzx .cdt .wav .dsk .img .zip .ep128s
.ep128d`. A mappát az app minden induláskor újra beolvassa.

### Online: a programkatalógus

Az *Online* fülön a [tvc.homeserver.hu](https://tvc.homeserver.hu) TVC-programjai
vannak (közel 1500), képpel és leírással. **A** letölti és elindítja a
kijelöltet, a gépet és a bővítőkártyákat is a programhoz állítja; **Y** szűr:
mind, játékok, demók, oktató, felhasználói, letöltöttek. A lista net nélkül is
böngészhető, és amit egyszer elindítottál (✓), az később net nélkül is indul.

A lemezes (`.dsk`) programoknál alapból csak a lemez tartalma jelenik meg. Hogy
be is töltődjön: Select → *Teljes képernyő / beállítások nézet* → Gép menü →
*TVC lemez ráhúzásakor* → `LOAD "*"`.

## Nyelv

Select → *Nyelv (Language)*: magyar, angol, német, ukrán. A futó játék megmarad.
Az első indításkor a konzol nyelve számít; ahol az app már régebben is fent volt,
magyar marad.

## Tesztelőknek

Ezeket jó lenne tudni:

1. Select → *Gombteszt és gépadatok*: a „Hang” sorról készíts fotót játék
   közbeni megnyitás után, és nyomd meg a bal alsó két gombot is.
2. Sikerült-e kiválasztani a mappát, és jól kezelhető-e a játékválasztó?
3. Játszható-e a gombokkal egy olyan játék, ami billentyűket kér (Gombkiosztás,
   képernyő-billentyűzet)?
4. Késik-e még a hang (hangszórón vagy fülhallgatón), recseg-e? Jó-e a görgetés?
5. Kilépés és újraindítás után megmaradt-e a ROM és a gyorsmentés?

A visszajelzést az [Issues](https://github.com/kks2003/ep128web-android/issues)
oldalra várjuk.

## Gombok játék közben (alapkiosztás)

| Gomb | Mit csinál |
| --- | --- |
| D-pad, bal kar | Joy1: a beépített botkormány, azaz az 1. port |
| A | Joy1 tűz |
| B | Joy1 ACC (a TVC-joystick második tűzgombja, „gyorsító”) |
| X | SPACE |
| Y, Start | RETURN |
| R2 | ESC |
| L1 | képernyő-billentyűzet be / ki |
| R1 | turbó be / ki |
| L2 | vissza 5 másodpercet (az első megnyomás bekapcsolja) |
| L3, R3 | játékválasztó |
| Jobb kar | szabad, kiosztható |
| Select, Vissza | menü (játékválasztó, mappa, betöltés, gyorsmentés, reset, beállítások nézet, gombteszt, kilépés) |

### Gombkiosztás játékonként

Játék közben Select → *Gombkiosztás…*: minden gombhoz választható a TVC /
Enterprise bármelyik billentyűje, a Joy1 / Joy2 egy iránya, tűz- vagy ACC gombja,
vagy az app egy funkciója (turbó, visszatekerés, mentés…).

- **Ez a játék** fül: csak a most futó játékra érvényes (a fájl neve alapján,
  a játék indításakor magától bekapcsol). **Minden játék** fül: az
  alapkiosztás. L1 / R1 vált köztük.
- **A** módosítás, **X** az adott gomb visszaállítása, **Y** kétszer: minden gomb
  vissza, **B** kész. A ● jelzi az adott fülön módosított gombokat.
- A Select nem osztható ki, hogy a menü mindig elérhető legyen.

### Képernyő-billentyűzet gombokkal

L1 nyitja meg; TVC-nél az igazi gép kiosztását követi. D-pad: választás, **A**: a kijelölt billentyű (nyomva tartható),
**X**: SPACE, **Y**: DEL, **Start**: RETURN, **B** vagy L1: bezárás. A SHIFT, CTRL
és ALT a következő billentyűig lenyomva marad. Érintéssel is működik.

### Képméret

Alapból a kép a gép kerete nélkül, az egész képernyőt kitöltve látszik. A Select
menüben mindkettő átkapcsolható, és az app megjegyzi:

- *Kép: arányos / kitöltés*: a kitöltés kissé torzít, az arányos megtartja a kép
  arányait (oldalt vagy fent fekete sáv marad).
- *A gép kerete: elrejtés / mutatás*: ha egy játék a keretbe is rajzol, az app
  annyit megmutat belőle, amennyit a játék használ.

### Képfrissítés

Az app a konzol saját beállítását használja (például 60 Hz). A TVC és az
Enterprise másodpercenként 50 képet rajzol; ha a görgetés egyenetlen, a Select →
*Képfrissítés* pont a leggyorsabb módra vált (RG476H: 120 Hz), és ugyanitt vissza.

A játék alapból teljes képernyős. A Select → *Teljes képernyő / beállítások
nézet* a weboldal összes beállítását mutatja (gépválasztás, lemezek, kártyák,
képernyő-effektek); a Vissza gomb, a ⛶ vagy ugyanez a menüpont visszavisz a
teljes képernyőre. A
letöltések (állapot, lemez, kép) a `Download/Ep128web` mappába kerülnek.

## Fordítás

JDK 17+ és Android SDK (platform 35) kell:

```sh
scripts/fetch-web.sh        # az Ep128web kész oldala (scripts/ep128web.version szerint)
./gradlew assembleDebug     # app/build/outputs/apk/debug/app-debug.apk
```

- Az app szövegei négy nyelven: `app/src/main/assets/web/app/strings.js`.
- Az emulátor frissítése: az Ep128web `gh-pages` ágának új commitját kell a
  `scripts/ep128web.version` fájlba írni.
- Tesztek: `node test/web_test.js <ROM-csomag> [játék.cas]` és
  `node test/net_test.js <ROM-csomag> <játék.cas>` (az oldal része, Playwright) és `test/android_smoke.sh` (Android 13 emulátoron, a CI futtatja a
  `test-files/` mappába letöltött ROM-csomaggal és egy játékkal).
- Az `app/sideload.keystore` szándékosan nyilvános próbakulcs, hogy az új
  változat a régire telepíthető legyen. Áruházi kiadáshoz saját kulcs kell.

## Licenc

GPL-2.0-or-later, mert az APK az [ep128emu](https://github.com/istvan-v/ep128emu)
(Varga István) magját tartalmazza. Az emulátor forrása az
[Ep128web](https://github.com/kks2003/Ep128web) repóban van; a beépített
változat commitja az oldal `build.txt` fájljában olvasható.
