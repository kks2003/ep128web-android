// The game list: the files of the folder chosen in Android's folder dialog,
// used with the console's buttons (or by touch).
'use strict';
window.createPicker = ({ toast, waitState, pageState, open }) => {
  const GAME = /\.(cas|com|bas|prg|tap|tzx|cdt|wav|dsk|img|zip|ep128s|ep128d)$/i;
  const ROMS = /rom.*\.bin$/i;
  const TABS = [['all', 'Mind'], ['fav', '★ Kedvencek'], ['recent', 'Legutóbbiak']];
  const MAX_RECENT = 30, MAX_FOLDER_FILES = 60;

  const store = (k, v) => {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem('epapp.' + k));
      localStorage.setItem('epapp.' + k, JSON.stringify(v));
    } catch (e) { }
    return null;
  };

  let lib = store('library') || { folder: null, files: [] };   // files: [name, folder, id, size]
  const fav = new Set(store('fav') || []);
  let recent = store('recent') || [];
  let tab = 'all', items = [], sel = 0, last = null;
  let box = null, listBox, scanning = false, pausedHere = false, starting = false;
  let repeat = 0, repeatKey = '';

  const isOpen = () => !!box;
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const title = (f) => f[0].replace(/\.[^.]+$/, '').replace(/_/g, ' ');
  const letter = (f) => title(f).trim().charAt(0).toUpperCase();

  function setPause(on) {              // no sound or play behind the list
    let p = false;
    try { p = ep.state().paused; } catch (e) { return; }
    if (on === p || (!on && !pausedHere)) return;
    document.getElementById('btn-pause').click();
    pausedHere = on;
  }

  function show() {
    if (box) return;
    box = el('div');
    box.id = 'app-picker';
    document.body.append(box);
    if (pageState() === 'ready') setPause(true);
    draw();
  }
  function close() {
    if (!box) return;
    stopRepeat();
    box.remove();
    box = null;
    setPause(false);
  }

  function filter() {
    const games = lib.files.filter((f) => GAME.test(f[0]));
    if (tab === 'fav') items = games.filter((f) => fav.has(f[2]));
    else if (tab === 'recent') items = recent.map((id) => games.find((f) => f[2] === id)).filter(Boolean);
    else items = games;
    if (tab !== 'recent') items.sort((a, b) => title(a).localeCompare(title(b), 'hu', { numeric: true, sensitivity: 'base' }));
    const i = items.findIndex((f) => f[2] === last);
    sel = i >= 0 ? i : Math.max(0, Math.min(sel, items.length - 1));
  }

  function draw() {
    if (!box) return;
    filter();
    box.textContent = '';
    const head = el('div', 'head');
    for (const [id, name] of TABS) {
      const b = el('button', id === tab ? 'on' : '', name);
      b.onclick = () => { tab = id; draw(); };
      head.append(b);
    }
    head.append(el('span', 'folder', scanning ? 'Beolvasás…' : lib.folder ? '📁 ' + lib.folder + ' · ' + items.length : ''));
    listBox = el('div', 'list');
    box.append(head, listBox);
    if (!items.length) listBox.append(empty());
    items.forEach((f, i) => {
      const row = el('div', 'row');
      row.append(el('span', 'star', fav.has(f[2]) ? '★' : ''), el('span', 'name', title(f)),
                 el('span', 'dir', f[1]), el('span', 'ext', f[0].split('.').pop().toUpperCase()));
      row.onclick = () => { select(i); run(false); };
      listBox.append(row);
    });
    const foot = el('div', 'foot');
    const hint = (text, fn) => { const b = el('button', '', text); b.onclick = fn; foot.append(b); };
    if (items.length) {
      hint('A Indítás', () => run(false));
      hint('X Kedvenc', star);
      hint('Y Mappával együtt', () => run(true));
    }
    hint('Select Menü', () => window.Android && Android.menu());
    hint('B Vissza', close);
    if (items.length) foot.append(el('span', '', '◀ ▶ lapozás · L2 R2 betű · L1 R1 fül'));
    box.append(foot);
    select(sel);
  }

  function empty() {
    const d = el('div', 'empty');
    if (scanning) d.append(el('p', '', 'A mappa beolvasása…'));
    else if (!lib.folder) {
      d.append(el('h2', '', 'Válaszd ki a játékok mappáját'),
        el('p', '', 'Tedd egy mappába (például TVC) a játékokat és a ROM-csomagot (ep128emu_roms-2.0.11.bin). ' +
          'Almappák is lehetnek. Az app a mappát és a ROM-okat is megjegyzi.'),
        el('p', '', 'A kártya gyökerét és a Download mappát az Android nem engedi kiválasztani, ezért kell külön mappa.'));
    } else if (lib.error) d.append(el('h2', '', 'A mappa nem olvasható'), el('p', '', 'Benne van a kártya? ' + lib.folder));
    else if (tab === 'fav') d.append(el('p', '', 'Még nincs kedvenced. A „Mind” fülön az X gombbal jelölhetsz meg játékot.'));
    else if (tab === 'recent') d.append(el('p', '', 'Itt lesznek a legutóbb indított játékok.'));
    else d.append(el('h2', '', 'Nincs játék ebben a mappában'), el('p', '', '.cas, .com, .bas, .tap, .wav, .dsk, .img, .zip, .ep128s'));
    if (!scanning && (tab === 'all' || !lib.folder)) {
      const b = el('button', 'big', 'A – Mappa kiválasztása…');
      b.onclick = () => window.Android && Android.pickFolder();
      d.append(b);
    }
    return d;
  }

  function select(i) {
    if (!items.length) return;
    const rows = listBox.children;
    if (rows[sel]) rows[sel].classList.remove('sel');
    sel = Math.max(0, Math.min(i, items.length - 1));
    last = items[sel][2];
    rows[sel].classList.add('sel');
    rows[sel].scrollIntoView({ block: 'nearest' });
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
    if (whole) {
      files = [f, ...lib.files.filter((x) => x[1] === f[1] && x !== f && !ROMS.test(x[0]))];
      if (files.length > MAX_FOLDER_FILES) {
        toast('Túl sok fájl van a mappában (' + files.length + '). A több részes játék legyen külön almappában.');
        return;
      }
    }
    starting = true;
    try {
      const s = await waitState(null, 20000);
      if (s !== 'ready') { toast('Először a ROM-csomag kell: tedd a játékok mappájába.'); return; }
      close();
      if (await open(files.map(toOpen))) {
        recent = [f[2], ...recent.filter((id) => id !== f[2])].slice(0, MAX_RECENT);
        store('recent', recent);
      }
    } finally { starting = false; }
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
      case 'DPAD_UP': select(sel === 0 && !repeat ? items.length - 1 : sel - 1); break;
      case 'DPAD_DOWN': select(sel === items.length - 1 && !repeat ? 0 : sel + 1); break;
      case 'DPAD_LEFT': select(sel - page()); break;
      case 'DPAD_RIGHT': select(sel + page()); break;
      case 'BUTTON_L1': turn(-1); break;
      case 'BUTTON_R1': turn(1); break;
      case 'BUTTON_L2': jumpLetter(-1); break;
      case 'BUTTON_R2': jumpLetter(1); break;
      case 'BUTTON_A': case 'BUTTON_START': case 'DPAD_CENTER':
        if (items.length) run(false);
        else if (!scanning && (tab === 'all' || !lib.folder) && window.Android) Android.pickFolder();
        break;
      case 'BUTTON_X': star(); break;
      case 'BUTTON_Y': run(true); break;
      case 'BUTTON_B': close(); break;
      case 'BUTTON_SELECT': case 'BUTTON_MODE': if (window.Android) Android.menu(); break;
    }
  }

  function stopRepeat() { clearTimeout(repeat); repeat = 0; repeatKey = ''; }
  function buttons(pressed, held) {
    if (repeatKey && !held.has(repeatKey)) stopRepeat();
    for (const b of pressed) {
      stopRepeat();
      press(b);
      if (box && b.startsWith('DPAD_') && b !== 'DPAD_CENTER') {
        repeatKey = b;
        const again = () => { press(b); repeat = setTimeout(again, 60); };
        repeat = setTimeout(again, 400);
      }
    }
  }

  // the folder's files from Android
  async function library(o) {
    scanning = false;
    lib = { folder: o.folder || null, files: o.files || [], error: o.error };
    if (!o.error) store('library', lib);
    console.log('app: library ' + lib.folder + ', ' + lib.files.length + ' files' + (o.error ? ', ' + o.error : ''));
    draw();
    // the ROM package may be in the same folder
    if (await waitState(null, 20000) !== 'roms') return;
    const rom = lib.files.find((f) => ROMS.test(f[0]) && f[3] > 100000);
    if (!rom || !await open([toOpen(rom)])) return;
    if (await waitState('ready', 10000) === 'ready') {
      toast('ROM-csomag betöltve');
      if (box) setPause(true);
    }
  }

  function start() {
    show();
    if (!window.Android) return;
    scanning = !lib.files.length;
    draw();
    Android.scan();
    waitState('ready', 20000).then((s) => { if (box && s === 'ready') setPause(true); });
  }

  return { isOpen, open: show, close, buttons, stopRepeat, library, start };
};
