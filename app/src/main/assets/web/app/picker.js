// The game list: the files of the folder chosen in Android's folder dialog,
// used with the console's buttons (or by touch).
'use strict';
window.createPicker = ({ toast, waitState, pageState, open, openNet, inUse }) => {
  const { store, repeater, pauser, T, F } = window.appPad;
  const GAME = /\.(cas|com|bas|prg|tap|tzx|cdt|wav|dsk|img|zip|ep128s|ep128d)$/i;
  const ROMS = /rom.*\.bin$/i;
  const TABS = [['all', 'Mind'], ['fav', '★ Kedvencek'], ['recent', 'Legutóbbiak'], ['net', 'Online']];
  // the catalogue's groups: the first word of the types
  const GROUPS = [['', 'Mind'], ['Játék', 'Játékok'], ['Demo', 'Demók'], ['Oktató', 'Oktató'], ['Felhasználói', 'Felhasználói'], ['got', '✓ Letöltöttek']];
  const NET = 'https://tvc.homeserver.hu/dl.php?file=';
  const MAX_RECENT = 30, MAX_FOLDER_FILES = 60;

  let lib = store('library') || { folder: null, files: [] };   // files: [name, folder, id, size]
  const fav = new Set(store('fav') || []);
  let recent = store('recent') || [];
  let tab = 'all', items = [], sel = 0, last = null;
  let box = null, listBox, scanning = false, starting = false;
  let rep;
  // the catalogue: net has the page's items, netGames [title, type, id, 0, item]
  let net = [], netGames = [], group = 0, side = null, picture = 0;
  const got = new Set();                // file names of the downloaded ones
  const order = new Intl.Collator('hu', { numeric: true, sensitivity: 'base' });
  const setPause = pauser();        // no sound or play behind the list

  const isOpen = () => !!box;
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const title = (f) => (f[4] ? f[0] : f[0].replace(/\.[^.]+$/, '').replace(/_/g, ' '));
  const letter = (f) => title(f).trim().charAt(0).toUpperCase();

  function show() {
    if (box) return;
    box = el('div');
    box.id = 'app-picker';
    box.className = 'app-list';
    document.body.append(box);
    if (pageState() === 'ready') setPause(true);
    draw();
  }
  function close() {
    if (!box) return;
    rep.stop();
    box.remove();
    box = null;
    setPause(false);
  }

  // B and Back: to the running machine; before the first game there is nothing
  // behind the list, so out of the app, to the console's own screen
  function back() {
    if (inUse() || !window.Android) close();
    else Android.exit();
  }

  function filter() {
    const files = lib.files.filter((f) => GAME.test(f[0])), games = files.concat(netGames);
    if (tab === 'net') {
      const g = GROUPS[group][0];
      items = netGames.filter((f) => !g || (g === 'got' ? got.has(f[4].file_name) : f[1].startsWith(g)));
    } else if (tab === 'fav') items = games.filter((f) => fav.has(f[2]));
    else if (tab === 'recent') items = recent.map((id) => games.find((f) => f[2] === id)).filter(Boolean);
    else items = files;
    if (tab !== 'recent') items.sort((a, b) => order.compare(title(a), title(b)));
    const i = items.findIndex((f) => f[2] === last);
    sel = i >= 0 ? i : Math.max(0, Math.min(sel, items.length - 1));
  }

  function draw() {
    if (!box) return;
    filter();
    box.textContent = '';
    const head = el('div', 'head');
    for (const [id, name] of TABS) {
      const b = el('button', id === tab ? 'on' : '', T(name));
      b.onclick = () => { tab = id; draw(); };
      head.append(b);
    }
    head.append(el('span', 'folder', tab === 'net' ? 'tvc.homeserver.hu · ' + items.length : scanning ? T('Beolvasás…') : lib.folder ? '📁 ' + lib.folder + ' · ' + items.length : ''));
    listBox = el('div', 'list');
    side = null;
    if (tab === 'net') {
      const both = el('div', 'both');
      side = el('div', 'side');
      both.append(listBox, side);
      box.append(head, both);
    } else box.append(head, listBox);
    if (!items.length) listBox.append(empty());
    items.forEach((f, i) => {
      const row = el('div', 'row');
      row.append(el('span', 'star', fav.has(f[2]) ? '★' : ''), el('span', 'name', title(f)));
      if (f[4]) row.append(el('span', 'dir', (got.has(f[4].file_name) ? '✓ ' : '') + (tab === 'net' ? '' : T('Online'))), el('span', 'ext', f[4].date || ''));
      else row.append(el('span', 'dir', f[1]), el('span', 'ext', f[0].split('.').pop().toUpperCase()));
      row.onclick = () => { select(i); run(false); };
      listBox.append(row);
    });
    const foot = el('div', 'foot');
    const hint = (text, fn) => { const b = el('button', '', text); b.onclick = fn; foot.append(b); };
    if (items.length) {
      hint(T('A Indítás'), () => run(false));
      hint(T('X Kedvenc'), star);
      if (tab !== 'net') hint(T('Y Mappával együtt'), () => run(true));
    }
    if (tab === 'net') hint(F('Y Szűrés: {0}', T(GROUPS[group][1])), nextGroup);
    hint(T('Select Menü'), () => window.Android && Android.menu());
    hint(inUse() ? T('B Vissza a játékhoz') : T('B Kilépés'), back);
    if (items.length) foot.append(el('span', '', T('◀ ▶ lapozás · L2 R2 betű · L1 R1 fül')));
    box.append(foot);
    select(sel);
  }

  function empty() {
    const d = el('div', 'empty');
    if (tab === 'net') {
      d.append(el('p', '', net.length ? T('Még nincs letöltött program. Amit egyszer elindítasz, az utána net nélkül is megy.') : T('Beolvasás…')));
      return d;
    }
    if (scanning) d.append(el('p', '', T('A mappa beolvasása…')));
    else if (!lib.folder) {
      d.append(el('h2', '', T('Válaszd ki a játékok mappáját')),
        el('p', '', T('Tedd egy mappába (például TVC) a játékokat és a ROM-csomagot (ep128emu_roms-2.0.11.bin). Almappák is lehetnek. Az app a mappát és a ROM-okat is megjegyzi.')),
        el('p', '', T('A kártya gyökerét és a Download mappát az Android nem engedi kiválasztani, ezért kell külön mappa.')));
    } else if (lib.error) d.append(el('h2', '', T('A mappa nem olvasható')), el('p', '', F('Benne van a kártya? {0}', lib.folder)));
    else if (tab === 'fav') d.append(el('p', '', T('Még nincs kedvenced. A listákban az X gombbal jelölhetsz meg játékot.')));
    else if (tab === 'recent') d.append(el('p', '', T('Itt lesznek a legutóbb indított játékok.')));
    else d.append(el('h2', '', T('Nincs játék ebben a mappában')), el('p', '', '.cas, .com, .bas, .tap, .wav, .dsk, .img, .zip, .ep128s'));
    if (!scanning && (tab === 'all' || !lib.folder)) {
      const b = el('button', 'big', T('A – Mappa kiválasztása…'));
      b.onclick = () => window.Android && Android.pickFolder();
      d.append(b);
    }
    return d;
  }

  function select(i) {
    if (!items.length) return;
    const rows = listBox.children;
    if (rows[sel]) rows[sel].classList.remove('cur');
    sel = Math.max(0, Math.min(i, items.length - 1));
    last = items[sel][2];
    rows[sel].classList.add('cur');
    rows[sel].scrollIntoView({ block: 'nearest' });
    details();
  }

  // the selected program's picture and data, beside the list
  function details() {
    clearTimeout(picture);
    if (!side) return;
    const x = items[sel][4], frame = el('div', 'pic');
    side.textContent = '';
    side.append(frame, el('b', '', x.title), el('div', '', [x.type, x.date].filter(Boolean).join(' · ')));
    if (got.has(x.file_name)) side.append(el('div', 'got', '✓ ' + T('Letöltve, net nélkül is indul')));
    if (x.description) side.append(el('div', 'desc', x.description));
    if (!x.image_url) return;
    picture = setTimeout(() => {        // not for the ones only stepped over
      const i = el('img');
      i.alt = '';
      i.onload = () => console.log('app: picture ' + x.image_url);
      i.onerror = () => { i.remove(); console.warn('app: no picture ' + x.image_url); };
      i.src = x.image_url;
      frame.append(i);
    }, 250);
  }

  function nextGroup() { group = (group + 1) % GROUPS.length; draw(); }

  async function catalogue() {
    try {
      const c = await (await caches.open('epapp-net')).keys();
      for (const r of c) got.add(new URL(r.url).searchParams.get('file'));
    } catch (e) { console.warn('app: ' + e); }
    try {
      net = (await (await fetch('catalog/programs.json')).json()).filter((x) => x.title && x.file_name);
    } catch (e) { console.warn('app: no catalogue: ' + e); return; }
    const ids = new Set();
    netGames = net.map((x) => {
      let id = 'net:' + x.file_name;
      if (ids.has(id)) id += '#' + x.title;           // the same file under two titles
      ids.add(id);
      return [x.title, x.type || '', id, 0, x];
    });
    console.log('app: catalogue, ' + net.length + ' programs');
    if (tab !== 'all') draw();
  }

  function star() {
    if (!items.length) return;
    const id = items[sel][2];
    if (!fav.delete(id)) fav.add(id);
    store('fav', [...fav]);
    draw();
  }

  const toOpen = (f) => ({ name: f[0], url: '/__library/' + encodeURIComponent(f[2]) });

  // whole: with every file of its folder, for games in several files
  async function run(whole) {
    if (!items.length || starting) return;
    const f = items[sel];
    let files = [f];
    if (whole && !f[4]) {
      files = [f, ...lib.files.filter((x) => x[1] === f[1] && x !== f && !ROMS.test(x[0]))];
      if (files.length > MAX_FOLDER_FILES) {
        toast(F('Túl sok fájl van a mappában ({0}). A több részes játék legyen külön almappában.', files.length));
        return;
      }
    }
    starting = true;
    try {
      const s = await waitState(null, 20000);
      if (s !== 'ready') { toast(T('Először a ROM-csomag kell: tedd a játékok mappájába.')); return; }
      if (f[4] && !await download(f[4])) return;
      if (!box) return;                 // closed while it was downloading
      close();
      if (await (f[4] ? openNet(f[4], net) : open(files.map(toOpen)))) {
        recent = [f[2], ...recent.filter((id) => id !== f[2])].slice(0, MAX_RECENT);
        store('recent', recent);
      }
    } finally { starting = false; }
  }

  // into the cache (app.js), so that a failure leaves the list open
  async function download(x) {
    if (!got.has(x.file_name)) toast(F('Letöltés: {0}…', x.title));
    try {
      const r = await fetch(NET + encodeURIComponent(x.file_name));
      if (!r.ok) { toast(T('Ez a program nincs meg a szerveren.')); return false; }
      got.add(x.file_name);
      return true;
    } catch (e) {
      console.warn('app: download: ' + e);
      toast(T('Nem sikerült letölteni. Van internet?'));
      return false;
    }
  }

  function jumpLetter(d) {
    if (!items.length) return;
    let i = sel;
    const l = letter(items[sel]);
    while (items[i + d] && letter(items[i]) === l) i += d;
    if (d < 0) while (items[i - 1] && letter(items[i - 1]) === letter(items[i])) i--;
    select(i);
  }

  function press(b) {
    const page = () => Math.max(1, Math.floor(listBox.clientHeight / ((listBox.firstChild || {}).offsetHeight || 40)) - 1);
    const turn = (d) => { tab = TABS[(TABS.findIndex((t) => t[0] === tab) + d + TABS.length) % TABS.length][0]; draw(); };
    switch (b) {
      // a single step goes round at the ends, a held button stops there
      case 'DPAD_UP': select(sel === 0 && !rep.running() ? items.length - 1 : sel - 1); break;
      case 'DPAD_DOWN': select(sel === items.length - 1 && !rep.running() ? 0 : sel + 1); break;
      case 'DPAD_LEFT': select(sel - page()); break;
      case 'DPAD_RIGHT': select(sel + page()); break;
      case 'BUTTON_L1': turn(-1); break;
      case 'BUTTON_R1': turn(1); break;
      case 'BUTTON_L2': jumpLetter(-1); break;
      case 'BUTTON_R2': jumpLetter(1); break;
      case 'BUTTON_A': case 'BUTTON_START': case 'DPAD_CENTER':
        if (items.length) run(false);
        else if (tab !== 'net' && !scanning && (tab === 'all' || !lib.folder) && window.Android) Android.pickFolder();
        break;
      case 'BUTTON_X': star(); break;
      case 'BUTTON_Y': if (tab === 'net') nextGroup(); else run(true); break;
      case 'BUTTON_B': back(); break;
      case 'BUTTON_SELECT': case 'BUTTON_MODE': if (window.Android) Android.menu(); break;
    }
  }

  rep = repeater(press);
  const stopRepeat = rep.stop;
  const buttons = (pressed, held) => rep.buttons(pressed, held, isOpen);

  // the folder's files from Android
  async function library(o) {
    scanning = false;
    lib = { folder: o.folder || null, files: o.files || [], error: o.error };
    if (!o.error) store('library', lib);
    console.log('app: library ' + lib.folder + ', ' + lib.files.length + ' files' + (o.error ? ', ' + o.error : ''));
    draw();
    // the ROM package may be in the same folder
    if (await waitState(null, 60000) !== 'roms') return;
    const rom = lib.files.find((f) => ROMS.test(f[0]) && f[3] > 100000);
    if (!rom || !await open([toOpen(rom)])) return;
    if (await waitState('ready', 10000) === 'ready') {
      toast(T('ROM-csomag betöltve'));
      if (box) setPause(true);
    }
  }

  // hidden: the machine goes on, only the folder is read again
  function start(hidden) {
    catalogue();
    if (!hidden) show();
    if (!window.Android) return;
    scanning = !lib.files.length;
    draw();
    Android.scan();
    waitState('ready', 20000).then((s) => { if (box && s === 'ready') setPause(true); });
  }

  return { isOpen, open: show, close, back, buttons, stopRepeat, library, start };
};
