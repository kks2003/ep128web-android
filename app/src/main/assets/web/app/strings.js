// The app's own texts: Hungarian (the source), English, German, Ukrainian.
// Used by appPad.T / F and, sent through Android.texts(), by the Java side.
// The page has its own table (i18n-strings.js); its language is used here too.
'use strict';
window.EP_APP_STRINGS = [
  // lists
  ['Mind', 'All', 'Alle', 'Усі'],
  ['★ Kedvencek', '★ Favourites', '★ Favoriten', '★ Обрані'],
  ['Legutóbbiak', 'Recent', 'Zuletzt', 'Останні'],
  ['Online', 'Online', 'Online', 'Онлайн'],
  ['Beolvasás…', 'Reading…', 'Wird gelesen…', 'Читання…'],
  ['A Indítás', 'A Start', 'A Starten', 'A Запуск'],
  ['X Kedvenc', 'X Favourite', 'X Favorit', 'X Обране'],
  ['Y Mappával együtt', 'Y With its folder', 'Y Mit Ordner', 'Y Разом із текою'],
  ['Y Szűrés: {0}', 'Y Filter: {0}', 'Y Filter: {0}', 'Y Фільтр: {0}'],
  ['Játékok', 'Games', 'Spiele', 'Ігри'],
  ['Demók', 'Demos', 'Demos', 'Демо'],
  ['Oktató', 'Educational', 'Lernprogramme', 'Навчальні'],
  ['Felhasználói', 'Applications', 'Anwendungen', 'Прикладні'],
  ['✓ Letöltöttek', '✓ Downloaded', '✓ Geladene', '✓ Завантажені'],
  ['Select Menü', 'Select Menu', 'Select Menü', 'Select Меню'],
  ['B Vissza a játékhoz', 'B Back to the game', 'B Zurück zum Spiel', 'B Назад до гри'],
  ['B Kilépés', 'B Exit', 'B Beenden', 'B Вихід'],
  ['◀ ▶ lapozás · L2 R2 betű · L1 R1 fül', '◀ ▶ page · L2 R2 letter · L1 R1 tab', '◀ ▶ Seite · L2 R2 Buchstabe · L1 R1 Reiter', '◀ ▶ сторінка · L2 R2 літера · L1 R1 вкладка'],
  ['A mappa beolvasása…', 'Reading the folder…', 'Der Ordner wird gelesen…', 'Читання теки…'],
  ['Válaszd ki a játékok mappáját', 'Choose the folder of your games', 'Wähle den Ordner mit deinen Spielen', 'Виберіть теку з іграми'],
  ['Tedd egy mappába (például TVC) a játékokat és a ROM-csomagot (ep128emu_roms-2.0.11.bin). Almappák is lehetnek. Az app a mappát és a ROM-okat is megjegyzi.',
    'Put the games and the ROM package (ep128emu_roms-2.0.11.bin) into one folder (for example TVC). It may have subfolders. The app remembers the folder and the ROMs.',
    'Lege die Spiele und das ROM-Paket (ep128emu_roms-2.0.11.bin) in einen Ordner (zum Beispiel TVC). Unterordner sind möglich. Die App merkt sich den Ordner und die ROMs.',
    'Покладіть ігри та пакет ROM (ep128emu_roms-2.0.11.bin) в одну теку (наприклад, TVC). Підтеки дозволені. Застосунок запам’ятає теку та ROM.'],
  ['A kártya gyökerét és a Download mappát az Android nem engedi kiválasztani, ezért kell külön mappa.',
    'Android does not let you choose the root of the card or the Download folder, so a separate folder is needed.',
    'Android lässt das Hauptverzeichnis der Karte und den Download-Ordner nicht zu, daher ist ein eigener Ordner nötig.',
    'Android не дозволяє вибрати корінь картки чи теку Download, тому потрібна окрема тека.'],
  ['A mappa nem olvasható', 'The folder cannot be read', 'Der Ordner ist nicht lesbar', 'Теку не вдається прочитати'],
  ['Benne van a kártya? {0}', 'Is the card in? {0}', 'Ist die Karte eingelegt? {0}', 'Чи вставлена картка? {0}'],
  ['Még nincs kedvenced. A listákban az X gombbal jelölhetsz meg játékot.', 'No favourites yet. Mark a game in the lists with the X button.', 'Noch keine Favoriten. Markiere ein Spiel in den Listen mit der X-Taste.', 'Обраних ще немає. Позначте гру у списках кнопкою X.'],
  ['Itt lesznek a legutóbb indított játékok.', 'The games started last will be here.', 'Hier stehen die zuletzt gestarteten Spiele.', 'Тут будуть нещодавно запущені ігри.'],
  ['Nincs játék ebben a mappában', 'No games in this folder', 'Keine Spiele in diesem Ordner', 'У цій теці немає ігор'],
  ['A – Mappa kiválasztása…', 'A – Choose the folder…', 'A – Ordner wählen…', 'A – Вибрати теку…'],
  ['Még nincs letöltött program. Amit egyszer elindítasz, az utána net nélkül is megy.', 'Nothing downloaded yet. What you start once also works later without a network.', 'Noch nichts geladen. Was du einmal startest, läuft danach auch ohne Netz.', 'Ще нічого не завантажено. Те, що запущено раз, далі працює й без мережі.'],
  ['Letöltve, net nélkül is indul', 'Downloaded, starts without a network', 'Geladen, startet auch ohne Netz', 'Завантажено, працює без мережі'],
  ['Letöltés: {0}…', 'Downloading: {0}…', 'Wird geladen: {0}…', 'Завантаження: {0}…'],
  ['Nem sikerült letölteni. Van internet?', 'The download failed. Is there a network?', 'Laden fehlgeschlagen. Besteht eine Internetverbindung?', 'Не вдалося завантажити. Чи є інтернет?'],
  ['Ez a program nincs meg a szerveren.', 'The server does not have this program.', 'Dieses Programm ist nicht auf dem Server.', 'Цієї програми немає на сервері.'],
  ['Túl sok fájl van a mappában ({0}). A több részes játék legyen külön almappában.', 'Too many files in the folder ({0}). Put a game of several parts into its own subfolder.', 'Zu viele Dateien im Ordner ({0}). Ein mehrteiliges Spiel gehört in einen eigenen Unterordner.', 'Забагато файлів у теці ({0}). Гру з кількох частин покладіть в окрему підтеку.'],
  ['Először a ROM-csomag kell: tedd a játékok mappájába.', 'The ROM package is needed first: put it into the games folder.', 'Zuerst wird das ROM-Paket benötigt: lege es in den Spieleordner.', 'Спершу потрібен пакет ROM: покладіть його в теку з іграми.'],
  ['ROM-csomag betöltve', 'ROM package loaded', 'ROM-Paket geladen', 'Пакет ROM завантажено'],
  // button map
  ['L3 (bal kar benyomva)', 'L3 (left stick pressed)', 'L3 (linker Stick gedrückt)', 'L3 (лівий стік натиснуто)'],
  ['R3 (jobb kar benyomva)', 'R3 (right stick pressed)', 'R3 (rechter Stick gedrückt)', 'R3 (правий стік натиснуто)'],
  ['D-pad / bal kar ↑', 'D-pad / left stick ↑', 'D-Pad / linker Stick ↑', 'D-pad / лівий стік ↑'],
  ['D-pad / bal kar ↓', 'D-pad / left stick ↓', 'D-Pad / linker Stick ↓', 'D-pad / лівий стік ↓'],
  ['D-pad / bal kar ←', 'D-pad / left stick ←', 'D-Pad / linker Stick ←', 'D-pad / лівий стік ←'],
  ['D-pad / bal kar →', 'D-pad / left stick →', 'D-Pad / linker Stick →', 'D-pad / лівий стік →'],
  ['Jobb kar ↑', 'Right stick ↑', 'Rechter Stick ↑', 'Правий стік ↑'],
  ['Jobb kar ↓', 'Right stick ↓', 'Rechter Stick ↓', 'Правий стік ↓'],
  ['Jobb kar ←', 'Right stick ←', 'Rechter Stick ←', 'Правий стік ←'],
  ['Jobb kar →', 'Right stick →', 'Rechter Stick →', 'Правий стік →'],
  ['tűz', 'fire', 'Feuer', 'вогонь'],
  ['Semmi', 'Nothing', 'Nichts', 'Нічого'],
  ['Billentyűzet', 'Keyboard', 'Tastatur', 'Клавіатура'],
  ['Turbó', 'Turbo', 'Turbo', 'Турбо'],
  ['Vissza 5 mp', 'Back 5 s', '5 s zurück', 'Назад 5 с'],
  ['Mentés', 'Save', 'Speichern', 'Зберегти'],
  ['Visszatöltés', 'Load', 'Laden', 'Відновити'],
  ['Játéklista', 'Game list', 'Spieleliste', 'Список ігор'],
  ['{0} billentyű', '{0} key', 'Taste {0}', 'клавіша {0}'],
  ['Ez a játék', 'This game', 'Dieses Spiel', 'Ця гра'],
  ['Minden játék', 'All games', 'Alle Spiele', 'Усі ігри'],
  ['Gombkiosztás', 'Buttons', 'Tastenbelegung', 'Кнопки'],
  ['A Módosítás', 'A Change', 'A Ändern', 'A Змінити'],
  ['X Visszaállítás', 'X Reset', 'X Zurücksetzen', 'X Скинути'],
  ['Y Mind vissza', 'Y Reset all', 'Y Alle zurück', 'Y Скинути все'],
  ['B Kész', 'B Done', 'B Fertig', 'B Готово'],
  ['L1 R1 fül', 'L1 R1 tab', 'L1 R1 Reiter', 'L1 R1 вкладка'],
  ['● = itt módosítva · Select mindig a menü', '● = changed here · Select is always the menu', '● = hier geändert · Select ist immer das Menü', '● = змінено тут · Select — завжди меню'],
  ['Minden gomb visszaállításához nyomd meg még egyszer', 'Press it again to reset every button', 'Zum Zurücksetzen aller Tasten noch einmal drücken', 'Щоб скинути всі кнопки, натисніть ще раз'],
  ['Billentyűk', 'Keys', 'Tasten', 'Клавіші'],
  ['Joy1 = a beépített botkormány és az 1. port · ACC = 2. tűzgomb (gyorsító)', 'Joy1 = the built-in joystick and port 1 · ACC = 2nd fire button (accelerator)', 'Joy1 = eingebauter Joystick und Port 1 · ACC = 2. Feuertaste (Beschleuniger)', 'Joy1 = вбудований джойстик і порт 1 · ACC = 2-га кнопка вогню (прискорювач)'],
  ['{0} gomb: mit csináljon?', 'Button {0}: what should it do?', 'Taste {0}: Was soll sie tun?', 'Кнопка {0}: що вона робить?'],
  ['B Mégse', 'B Cancel', 'B Abbrechen', 'B Скасувати'],
  ['D-pad választás · A kijelölt lesz', 'D-pad: select · A: use it', 'D-Pad: wählen · A: übernehmen', 'D-pad: вибір · A: застосувати'],
  // messages
  ['Gyorsmentés: 1. hely', 'Quick save: slot 1', 'Schnellspeichern: Platz 1', 'Швидке збереження: місце 1'],
  ['Turbó be', 'Turbo on', 'Turbo ein', 'Турбо увімкнено'],
  ['Turbó ki', 'Turbo off', 'Turbo aus', 'Турбо вимкнено'],
  ['Visszatekerés bekapcsolva: innentől a gomb 5 mp-et ugrik vissza', 'Rewind is on: from now the button goes back 5 s', 'Rückspulen ein: ab jetzt springt die Taste 5 s zurück', 'Перемотування увімкнено: відтепер кнопка повертає на 5 с'],
  ['Teljes képernyő: Vissza gomb, ⛶ vagy a menü', 'Full screen: Back button, ⛶ or the menu', 'Vollbild: Zurück-Taste, ⛶ oder das Menü', 'На весь екран: кнопка «Назад», ⛶ або меню'],
  ['Kép: kitöltés (torzítva)', 'Picture: filled (stretched)', 'Bild: füllend (verzerrt)', 'Зображення: заповнення (розтягнуте)'],
  ['Kép: arányos', 'Picture: right proportions', 'Bild: richtige Proportionen', 'Зображення: пропорційне'],
  ['A gép kerete elrejtve', 'The machine\'s border is hidden', 'Der Rahmen des Rechners ist ausgeblendet', 'Рамку комп’ютера приховано'],
  ['A gép kerete látszik', 'The machine\'s border is shown', 'Der Rahmen des Rechners ist sichtbar', 'Рамку комп’ютера видно'],
  ['Betöltési hiba: {0}', 'Loading failed: {0}', 'Ladefehler: {0}', 'Помилка завантаження: {0}'],
  ['nem olvasható: {0}', 'not readable: {0}', 'nicht lesbar: {0}', 'не читається: {0}'],
  ['Mentve: {0}', 'Saved: {0}', 'Gespeichert: {0}', 'Збережено: {0}'],
  ['Nem sikerült menteni: {0}', 'Could not save: {0}', 'Speichern fehlgeschlagen: {0}', 'Не вдалося зберегти: {0}'],
  // button test
  ['Gombteszt és gépadatok', 'Button test and device data', 'Tastentest und Gerätedaten', 'Перевірка кнопок і дані пристрою'],
  ['Nyomd meg sorban a gombokat, és mozgasd a karokat. Kilépés: Vissza gomb vagy itt:', 'Press the buttons one by one and move the sticks. Exit: Back button or here:', 'Drücke die Tasten nacheinander und bewege die Sticks. Beenden: Zurück-Taste oder hier:', 'Натискайте кнопки по черзі та рухайте стіки. Вихід: кнопка «Назад» або тут:'],
  ['Bezárás', 'Close', 'Schließen', 'Закрити'],
  ['Kép (WebView)', 'Picture (WebView)', 'Bild (WebView)', 'Зображення (WebView)'],
  ['Emulátor', 'Emulator', 'Emulator', 'Емулятор'],
  ['Hang', 'Sound', 'Ton', 'Звук'],
  ['Lenyomva: ', 'Pressed: ', 'Gedrückt: ', 'Натиснуто: '],
  ['Karok: ', 'Sticks: ', 'Sticks: ', 'Стіки: '],
  ['bal {0} | jobb {1} | hat {2} | L2 {3} R2 {4}', 'left {0} | right {1} | hat {2} | L2 {3} R2 {4}', 'links {0} | rechts {1} | Hat {2} | L2 {3} R2 {4}', 'лівий {0} | правий {1} | hat {2} | L2 {3} R2 {4}'],
  ['kód', 'code', 'Code', 'код'],
  ['nem gamepad-gomb', 'not a gamepad button', 'keine Gamepad-Taste', 'не кнопка геймпада'],
  ['nincs', 'none', 'keiner', 'немає'],
  ['böngészőé', 'the browser\'s', 'vom Browser', 'браузера'],
  // Java: menu
  ['Játékválasztó', 'Game list', 'Spieleliste', 'Список ігор'],
  ['Játékmappa kiválasztása…', 'Choose the games folder…', 'Spieleordner wählen…', 'Вибрати теку з іграми…'],
  ['Egy fájl betöltése…', 'Load a file…', 'Datei laden…', 'Завантажити файл…'],
  ['Gyorsmentés', 'Quick save', 'Schnellspeichern', 'Швидке збереження'],
  ['Gyorsmentés betöltése', 'Load the quick save', 'Schnellspeicherung laden', 'Відновити швидке збереження'],
  ['Gombkiosztás…', 'Buttons…', 'Tastenbelegung…', 'Кнопки…'],
  ['Képernyő-billentyűzet be / ki', 'On-screen keyboard on / off', 'Bildschirmtastatur ein / aus', 'Екранна клавіатура увімк. / вимк.'],
  ['Turbó be / ki', 'Turbo on / off', 'Turbo ein / aus', 'Турбо увімк. / вимк.'],
  ['Reset', 'Reset', 'Reset', 'Скидання'],
  ['Hideg reset', 'Cold reset', 'Kaltstart', 'Холодне скидання'],
  ['BASIC (játék nélkül)', 'BASIC (without a game)', 'BASIC (ohne Spiel)', 'BASIC (без гри)'],
  ['Kép: arányos / kitöltés', 'Picture: right proportions / filled', 'Bild: proportional / füllend', 'Зображення: пропорційне / заповнення'],
  ['A gép kerete: elrejtés / mutatás', 'The machine\'s border: hide / show', 'Rahmen des Rechners: aus / ein', 'Рамка комп’ютера: сховати / показати'],
  ['Nyelv', 'Nyelv / Language', 'Nyelv / Language / Sprache', 'Nyelv / Language / Мова'],
  ['Képfrissítés: ', 'Refresh rate: ', 'Bildwiederholrate: ', 'Частота оновлення: '],
  ['gyors', 'fast', 'schnell', 'швидка'],
  ['a konzolé', 'the console\'s', 'die der Konsole', 'як у консолі'],
  ['a konzol beállítása szerint', 'as set on the console', 'wie an der Konsole eingestellt', 'за налаштуванням консолі'],
  ['Teljes képernyő / beállítások nézet', 'Full screen / settings view', 'Vollbild / Einstellungen', 'На весь екран / налаштування'],
  ['Kilépés', 'Exit', 'Beenden', 'Вихід'],
  ['Nincs fájlválasztó a gépen', 'There is no file chooser on the device', 'Auf dem Gerät gibt es keine Dateiauswahl', 'На пристрої немає вибору файлів'],
  ['Nincs mappaválasztó a gépen', 'There is no folder chooser on the device', 'Auf dem Gerät gibt es keine Ordnerauswahl', 'На пристрої немає вибору тек'],
  ['Gép', 'Device', 'Gerät', 'Пристрій'],
  ['Kijelzőmódok', 'Display modes', 'Anzeigemodi', 'Режими дисплея'],
  ['Mostani frissítés', 'Refresh rate now', 'Aktuelle Bildwiederholrate', 'Поточна частота'],
  // Java: sound
  ['hangszóró', 'speaker', 'Lautsprecher', 'динамік'],
  ['fülhallgató', 'headphones', 'Kopfhörer', 'навушники'],
  ['kimenet', 'output', 'Ausgang', 'вихід'],
  [' (nem gyors)', ' (not fast)', ' (nicht schnell)', ' (не швидкий)'],
  [' (gyors)', ' (fast)', ' (schnell)', ' (швидкий)'],
  ['közvetlen%s, %s, teljes késés %s ms, tartalék %d ms, adag %s, %d Hz, kifogyott %d×, eldobott %d×',
    'direct%s, %s, whole delay %s ms, buffer %d ms, burst %s, %d Hz, ran out %d×, dropped %d×',
    'direkt%s, %s, Verzögerung gesamt %s ms, Puffer %d ms, Block %s, %d Hz, leer %d×, verworfen %d×',
    'прямий%s, %s, загальна затримка %s мс, запас %d мс, порція %s, %d Гц, вичерпано %d×, відкинуто %d×']
];

// before there was a choice of languages the app was Hungarian: it stays so
// where it has already been used; else the system's language (i18n.js)
try {
  if (!localStorage.getItem('ep128web.lang') && localStorage.getItem('epapp.library')) localStorage.setItem('ep128web.lang', 'hu');
} catch (e) { }

window.appPad = window.appPad || {};
(() => {
  let map = null;
  const lang = () => (window.I18N ? I18N.lang : 'hu');
  function texts() {                    // { Hungarian text: translation }
    const col = { en: 1, de: 2, uk: 3 }[lang()] || 0;
    return Object.fromEntries(EP_APP_STRINGS.map((r) => [r[0], r[col]]));
  }
  const T = (s) => {
    if (!window.I18N) return s;
    map = map || new Map(Object.entries(texts()));
    if (!map.has(s)) console.warn('app: no such text: ' + s);
    return map.get(s) || s;
  };
  const F = (s, ...a) => T(s).replace(/\{(\d)\}/g, (all, i) => a[i]);
  Object.assign(window.appPad, { T, F, texts, lang });
})();
