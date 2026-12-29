// The Android app's side of the page: the console's buttons, the game view,
// loading and saving files. MainActivity.java calls window.epApp.
'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const { T, F, store } = window.appPad;

  // held inputs; the same button may come both as a key and as an axis, and
  // two buttons may press the same key
  const keysDown = new Set();
  let axesDown = new Set();
  let applied = new Set();              // key names now held on the machine
  let activeButtons = new Set();
  let testBox = null;
  let testLog = [];
  let lastAxes = null;

  // buttons still held when a list or the test closed: they do nothing in the
  // game until released (e.g. the A that started it)
  let blocked = new Set();
  let wasModal = false;

  function update() {
    const now = new Set([...keysDown, ...axesDown]);
    const before = activeButtons;
    const pressed = [...now].filter((b) => !before.has(b));
    activeButtons = now;
    const chooser = $('chooser');
    const inChooser = !!chooser && !chooser.hidden;
    const modal = !!testBox || inChooser || picker.isOpen() || mapper.isOpen() || kbdOpen();
    if (wasModal && !modal) blocked = new Set(before);
    wasModal = modal;
    for (const b of blocked) if (!now.has(b)) blocked.delete(b);
    if (modal) setKeys(new Set());
    if (testBox) return;
    if (inChooser) { pressed.forEach((b) => chooserButton(chooser, b)); return; }
    if (picker.isOpen()) { picker.buttons(pressed, now); return; }
    if (mapper.isOpen()) { mapper.buttons(pressed, now); return; }
    if (kbdOpen()) { keyboard(pressed, now); return; }
    kbdKeys.stop();
    for (const b of pressed) {
      const m = mapper.func(b);
      if (m && m[0] === '!') action(m.slice(1));
    }
    if (picker.isOpen() || mapper.isOpen() || kbdOpen()) return;
    setKeys(new Set([...now].filter((b) => !blocked.has(b)).map((b) => mapper.func(b)).filter((m) => m && m[0] !== '!')));
  }

  // ACC, the second fire button of the TVC's joysticks: the emulator has it
  // (matrix codes 75h and 7Dh), the page and ep.keyDown do not
  let module = null;
  let create = null;
  Object.defineProperty(window, 'createEp128Module', {
    configurable: true,
    get: () => create && (async (...a) => (module = await create(...a))),
    set: (f) => { create = f; }
  });
  function keyDown(k) {
    const acc = /^Joy([12])Acc$/.exec(k);
    if (!acc) ep.keyDown(k);
    else if (ep.state().ready) module._ep_set_key(acc[1] === '1' ? 0x75 : 0x7D, 1);
    else throw new Error('not running');
  }
  function keyUp(k) {
    const acc = /^Joy([12])Acc$/.exec(k);
    if (!acc) ep.keyUp(k);
    else if (module) module._ep_set_key(acc[1] === '1' ? 0x75 : 0x7D, 0);
  }

  function setKeys(want) {
    if (!window.ep) return;
    const next = new Set(applied);
    for (const k of applied) if (!want.has(k)) { try { keyUp(k); } catch (e) { } next.delete(k); }
    // keyDown throws while no machine runs yet
    for (const k of want) if (!applied.has(k)) { try { keyDown(k); next.add(k); } catch (e) { } }
    applied = next;
  }

  function chooserButton(box, b) {
    const btns = [...box.querySelectorAll('button')].filter((x) => x.offsetParent);
    const i = btns.indexOf(document.activeElement);
    if (b === 'DPAD_DOWN' || b === 'DPAD_UP') {
      const n = btns[(i + (b === 'DPAD_DOWN' ? 1 : -1) + btns.length) % btns.length];
      if (n) { n.focus(); n.scrollIntoView({ block: 'nearest' }); }
    } else if (b === 'BUTTON_A' || b === 'BUTTON_START') {
      if (i >= 0) btns[i].click();
    } else if (b === 'BUTTON_B') $('chooser-cancel').click();
  }

  // --- the on-screen keyboard: D-pad and A as well as touch ---
  const kbdOpen = () => document.body.classList.contains('app-game') && !!$('vkbd') && !$('vkbd').hidden;
  let kbdGrid = null, kbdHeld = null;
  const touch = (k, type) => k.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 99 }));
  function kbdRelease() { if (kbdHeld) touch(kbdHeld, 'pointerup'); kbdHeld = null; }
  const kbdKeys = window.appPad.repeater((b) => {
    if (b.startsWith('DPAD_')) { kbdRelease(); kbdGrid.move(b); }
  });
  // buttons of the most used keys, by their matrix codes
  const KBD_QUICK = { BUTTON_X: 0x46, BUTTON_Y: 0x2E, BUTTON_START: 0x3E };   // space, delete, return
  function keyboard(pressed, held) {
    if (!kbdGrid) kbdGrid = window.appPad.grid($('vkbd'));
    if (![...held].some((b) => b === 'BUTTON_A' || KBD_QUICK[b])) kbdRelease();
    for (const b of pressed) {
      const quick = KBD_QUICK[b];
      if (b === 'BUTTON_A' || quick) {
        kbdRelease();
        kbdHeld = quick ? $('vkbd').querySelector('[data-code="' + quick + '"]') : kbdGrid.get();
        if (kbdHeld) touch(kbdHeld, 'pointerdown');
      } else if (b === 'BUTTON_B' || mapper.func(b) === '!kbd') { action('kbd'); return; }
      else if (b === 'BUTTON_SELECT' || b === 'BUTTON_MODE') { action('menu'); return; }
    }
    kbdKeys.buttons(pressed.filter((b) => b.startsWith('DPAD_')), held, kbdOpen);
  }

  function shortcut(code) {             // the page's own Alt shortcuts
    const o = { code, altKey: true, bubbles: true, cancelable: true };
    document.body.dispatchEvent(new KeyboardEvent('keydown', o));
    document.body.dispatchEvent(new KeyboardEvent('keyup', o));
  }

  // whether a game or BASIC has been started: before that there is only the
  // game list, and whatever closes goes back to it, not to an empty screen
  let used = false;
  function home() { if (!used) picker.open(); }
  function use() { used = true; picker.close(); }

  function action(name) {
    if (/^(load|kbd|turbo|rewind|reset|cold|basic)$/.test(name)) {
      if (pageState() !== 'ready') { toast(T('Először a ROM-csomag kell: tedd a játékok mappájába.')); return; }
      use();
    }
    switch (name) {
      case 'menu': window.Android && Android.menu(); break;
      case 'save': shortcut('Digit1'); store('savedgame', mapper.game()); toast(T('Gyorsmentés: 1. hely')); break;
      case 'load': shortcut('Digit5'); mapper.setGame(store('savedgame') || mapper.game()); break;
      case 'kbd':
        kbdRelease();
        $('tb-kbd').click();
        window.appPad.tvcKeyboard();
        if (kbdOpen()) { kbdGrid = kbdGrid || window.appPad.grid($('vkbd')); kbdGrid.get(); }
        break;
      case 'map': picker.close(); if (kbdOpen()) action('kbd'); mapper.open(); break;
      case 'turbo':
        $('btn-turbo').click();
        toast($('btn-turbo').classList.contains('on') ? T('Turbó be') : T('Turbó ki'));
        break;
      case 'rewind':
        if (!$('rw-on').checked) { $('rw-on').click(); toast(T('Visszatekerés bekapcsolva: innentől a gomb 5 mp-et ugrik vissza')); }
        else shortcut('KeyB');
        break;
      case 'reset': $('btn-reset').click(); break;
      case 'cold': case 'basic': mapper.close(); $('btn-cold').click(); break;
      case 'picker': mapper.close(); picker.open(); break;
      case 'ui': picker.close(); mapper.close(); {
        const game = document.body.classList.toggle('app-game');
        if (game) home();
        else toast(T('Teljes képernyő: Vissza gomb, ⛶ vagy a menü'));
        break;
      }
      case 'fit': {
        const fill = !document.body.classList.contains('fs-fill');
        document.querySelector('[data-fsfit="' + (fill ? 'fill' : 'keep') + '"]').click();
        toast(fill ? T('Kép: kitöltés (torzítva)') : T('Kép: arányos'));
        break;
      }
      case 'border': {
        border.set(!border.hidden());
        store('border', !border.hidden());
        toast(border.hidden() ? T('A gép kerete elrejtve') : T('A gép kerete látszik'));
        break;
      }
      case 'test': picker.close(); mapper.close(); showTest(); break;
    }
  }

  function toast(text) {
    let t = $('app-toast');
    if (!t) { t = document.createElement('div'); t.id = 'app-toast'; document.body.append(t); }
    t.textContent = text;
    t.hidden = !text;
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { t.hidden = true; }, 3500);
  }

  // --- button test ---
  function showTest() {
    releaseAll();
    testLog = [];
    lastAxes = null;
    testBox = document.createElement('div');
    testBox.id = 'app-test';
    testBox.innerHTML = '<h2>' + T('Gombteszt és gépadatok') + '</h2><pre></pre>' +
      '<div>' + T('Nyomd meg sorban a gombokat, és mozgasd a karokat. Kilépés: Vissza gomb vagy itt:') + '</div>' +
      '<p><button>' + T('Bezárás') + '</button></p><pre></pre>';
    testBox.querySelector('button').onclick = closeTest;
    document.body.append(testBox);
    const [infoBox, logBox] = testBox.querySelectorAll('pre');
    let info = {};
    try { info = JSON.parse(Android.info()); } catch (e) { }
    let frames = 0, t0 = performance.now(), fps = '…', info2 = audioInfo();
    const box = testBox;
    const put = (el, s) => { if (el.textContent !== s) el.textContent = s; };
    const tick = () => {
      if (testBox !== box) return;
      frames++;
      const t = performance.now();
      if (t - t0 > 1000) { fps = (frames * 1000 / (t - t0)).toFixed(1); frames = 0; t0 = t; info2 = audioInfo();
        console.log('button test: ' + fps + ' fps, ' + ($('st-speed') || {}).textContent + ', hang: ' + info2); }
      put(infoBox, Object.entries({ ...info, [T('Kép (WebView)')]: innerWidth + '×' + innerHeight + ' ×' +
        devicePixelRatio + ', ' + fps + ' fps', [T('Emulátor')]: ($('st-speed') || {}).textContent, [T('Hang')]: info2 })
        .map(([k, v]) => k + ': ' + v).join('\n'));
      put(logBox, T('Lenyomva: ') + ([...activeButtons].join(' ') || '–') + '\n' + T('Karok: ') +
        (lastAxes ? F('bal {0} | jobb {1} | hat {2} | L2 {3} R2 {4}', lastAxes.slice(0, 2), lastAxes.slice(2, 4),
          lastAxes.slice(4, 6), lastAxes[6], lastAxes[7]) : '–') + '\n\n' + testLog.join('\n'));
      requestAnimationFrame(tick);
    };
    tick();
  }
  function closeTest() { if (testBox) testBox.remove(); testBox = null; releaseAll(); home(); }
  function logTest(s) { if (testBox) { console.log('button test: ' + s); testLog.unshift(s); testLog.length = Math.min(testLog.length, 24); } }

  function releaseAll() {
    keysDown.clear();
    axesDown = new Set();
    activeButtons = new Set();
    picker.stopRepeat();
    mapper.stopRepeat();
    kbdKeys.stop();
    kbdRelease();
    setKeys(new Set());
  }

  // the machine runs, or it waits for the ROMs: 'ready' / 'roms' / '' (starting)
  function pageState() {
    try { if (window.ep && ep.state().ready) return 'ready'; } catch (e) { }
    return $('overlay') && !$('overlay').hidden ? 'roms' : '';
  }
  async function waitState(wanted, ms) {
    for (const t0 = performance.now(); performance.now() - t0 < ms;) {
      const s = pageState();
      if (s && (!wanted || s === wanted)) return s;
      await new Promise((r) => setTimeout(r, 100));
    }
    return pageState();
  }

  // the last finished picture in the emulator's memory
  function frame() {
    if (!module || !ep.state().ready || !module._ep_frame_count()) return null;
    const { width: w, height: h } = ep.frameSize();
    const stride = module._ep_frame_width(), p = module._ep_frame_buffer() >> 2;
    return { px: new Uint32Array(module.HEAPU8.buffer, p * 4, stride * h), stride, x: (stride - w) / 2, w, h, type: ep.state().type };
  }
  let border = null;

  const mapper = window.createMapper({ toast, closed: () => home() });
  const picker = window.createPicker({ inUse: () => used, toast, waitState, pageState, open: (l) => window.epApp.open(l), openNet });

  // --- programs from the net (tvc.homeserver.hu, the page's catalogue) ---
  // What was downloaded once is kept: it starts without a network too. The
  // page's own downloads (its catalogue tab) go the same way.
  const NET = 'https://tvc.homeserver.hu/dl.php?file=';
  const pageFetch = window.fetch.bind(window);
  window.fetch = async (what, o) => {
    if (typeof what === 'string' && /^https:.*\/flash-root-[^/]*\.zip$/.test(what)) {
      // the TVC256k++ card's flash drive: the page keeps it
      const b = await (await pageFetch(what, o)).arrayBuffer();
      if (!b.byteLength) return new Response(null, { status: 404 });
      console.log('app: flash drive ' + b.byteLength + ' bytes');
      return new Response(b);
    }
    if (typeof what !== 'string' || !what.startsWith(NET)) return pageFetch(what, o);
    let kept = null;
    try {
      kept = await caches.open('epapp-net');
      const old = await kept.match(what);
      if (old) return old;
    } catch (e) { console.warn('app: ' + e); }
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 45000);
    let b;
    try {
      const r = await pageFetch(what, { ...o, signal: stop.signal });
      if (!r.ok) return r;
      b = new Uint8Array(await r.arrayBuffer());
    } finally { clearTimeout(timer); }
    // a file the server does not have comes as an empty one (NetStream.java)
    const zip = b[0] === 0x50 && b[1] === 0x4B;
    if (!zip && b.length < 100000) return new Response(null, { status: 404 });
    // the ROM package is not a zip, the page keeps it
    if (kept && zip) await kept.put(what, new Response(b)).catch((e) => console.warn('app: ' + e));
    return new Response(b);
  };

  // Starts a program of the catalogue the way the page does (it chooses the
  // machine and the cards too): the button of its card, found by the filters.
  function openNet(item, all) {
    const set = (id, v, type) => { $(id).value = v; $(id).dispatchEvent(new Event(type)); };
    const title = item.title.trim(), find = title.toLowerCase();
    if (ep.state().type !== 'tvc') set('machine', 'tvc64-12', 'change');
    set('catalog-type', '', 'change');
    set('catalog-year', '', 'change');
    set('catalog-search', title, 'input');
    const i = all.filter((x) => `${x.title} ${x.description || ''} ${x.type || 'ismeretlen'}`.toLowerCase().includes(find)).indexOf(item);
    const card = $('catalog-grid').children[i];
    const ok = !!card && card.querySelector('h4').textContent === item.title;
    if (ok) {
      mapper.setGame(item.file_name);
      border.restart();
      use();
      card.querySelector('button').click();
      console.log('app: opened online ' + item.file_name);
    } else console.warn('app: not in the catalogue: ' + item.title);
    set('catalog-search', '', 'input');
    return ok;
  }

  window.epApp = {
    audioInfo,
    // the page keeps the running machine and loads itself again
    language(id) {
      const sel = $('lang');
      if (id === sel.value) return;
      store('relang', { used, game: mapper.game(), list: picker.isOpen() });
      sel.value = id;
      sel.dispatchEvent(new Event('change'));
    },
    library: (o) => picker.library(o),
    key(name, down, code, scan, device) {
      logTest((down ? '▼ ' : '▲ ') + name + '  ' + T('kód') + ' ' + code + ', scan ' + scan + '  [' + device + ']');
      if (down) keysDown.add(name); else keysDown.delete(name);
      update();
    },
    // [left x, y, right x, y, hat x, y, L2, R2]
    axes(a) {
      lastAxes = a;
      const s = new Set();
      if (a[0] < -0.5 || a[4] < -0.5) s.add('DPAD_LEFT');
      if (a[0] > 0.5 || a[4] > 0.5) s.add('DPAD_RIGHT');
      if (a[1] < -0.5 || a[5] < -0.5) s.add('DPAD_UP');
      if (a[1] > 0.5 || a[5] > 0.5) s.add('DPAD_DOWN');
      if (a[6] > 0.5) s.add('BUTTON_L2');
      if (a[7] > 0.5) s.add('BUTTON_R2');
      if (a[2] < -0.5) s.add('RS_LEFT');
      if (a[2] > 0.5) s.add('RS_RIGHT');
      if (a[3] < -0.5) s.add('RS_UP');
      if (a[3] > 0.5) s.add('RS_DOWN');
      axesDown = s;
      update();
    },
    otherKey(name) { logTest('▼ ' + name + '  (' + T('nem gamepad-gomb') + ')'); },
    releaseAll,
    action,
    // the Back button; true: handled here, else the menu opens
    back() {
      if (testBox) { closeTest(); return true; }
      const chooser = $('chooser');
      if (chooser && !chooser.hidden) { $('chooser-cancel').click(); return true; }
      if (picker.isOpen()) { picker.back(); return true; }
      if (mapper.isOpen()) { mapper.back(); return true; }
      if (kbdOpen()) { action('kbd'); return true; }
      if (!document.body.classList.contains('app-game')) { document.body.classList.add('app-game'); home(); return true; }
      return false;
    },
    // files picked in the system dialog: given to the page as if chosen there
    async open(list) {
      try {
        const dt = new DataTransfer();
        for (const f of list) {
          const r = await fetch(f.url);
          if (!r.ok) throw new Error(F('nem olvasható: {0}', f.name));
          dt.items.add(new File([await r.arrayBuffer()], f.name));
        }
        const input = $('file-any');
        input.files = dt.files;
        input.dispatchEvent(new Event('change', { bubbles: true }));
        if (!list.every((f) => /rom.*\.bin$/i.test(f.name))) use();
        console.log('app: opened ' + list.map((f) => f.name).join(', '));
        return true;
      } catch (e) { toast(F('Betöltési hiba: {0}', e.message || e)); return false; }
    }
  };

  // downloads (state, disk, tape, picture): a WebView cannot save blob: links
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (!this.download || !/^(blob|data):/.test(this.href) || !window.Android) return click.call(this);
    const name = this.download;
    fetch(this.href).then((r) => r.blob()).then((b) => {
      const rd = new FileReader();
      rd.onload = () => toast(Android.save(name, rd.result.slice(rd.result.indexOf(',') + 1)) ?
        F('Mentve: {0}', 'Download/Ep128web/' + name) : F('Nem sikerült menteni: {0}', name));
      rd.readAsDataURL(b);
    }).catch((e) => toast(F('Nem sikerült menteni: {0}', e.message)));
  };

  // --- sound: straight to Android's low latency output (SoundOut.java) ---
  // The page's own output (an AudioWorklet) stays for its recordings, but is not
  // heard; without the Android output everything is as in a browser.
  const audio = { ctx: null, direct: false };
  if (window.AudioWorkletNode && window.Android && Android.soundOpen) {
    const LOST = -0x80000000;
    const PAGE_TARGET = 0.06;           // the page holds the level it is told here
    const Node = window.AudioWorkletNode;
    window.AudioWorkletNode = class extends Node {
      constructor(ctx, name, o) {
        super(ctx, name, o);
        if (name !== 'ep-output') return;
        audio.ctx = ctx;
        audio.direct = Android.soundOpen(ctx.sampleRate);
        if (!audio.direct) return;
        const real = this.port;
        let told = null;
        const port = {
          postMessage(d) {
            if (audio.direct) {
              const error = Android.sound(pcm(d));
              if (error !== LOST) {
                if (told) told({ data: Math.max(0, Math.round(PAGE_TARGET * ctx.sampleRate) + error) });
              } else if (!(audio.direct = Android.soundOpen(ctx.sampleRate))) {
                console.warn('app: sound output lost');
                Node.prototype.connect.call(node, ctx.destination);
              }
            }
            real.postMessage(d);
          },
          get onmessage() { return told; },
          set onmessage(f) { told = f; real.onmessage = (e) => { if (!audio.direct && f) f(e); }; }
        };
        const node = this;
        Object.defineProperty(this, 'port', { value: port });
      }
      connect(to, ...a) {
        return audio.direct && to === audio.ctx.destination ? to : super.connect(to, ...a);
      }
    };
  }
  // 16-bit samples as base64: the bridge takes only text
  function pcm(f) {
    const b = new Uint8Array(f.length * 2);
    for (let i = 0; i < f.length; i++) {
      const v = Math.max(-32768, Math.min(32767, Math.round(f[i] * 32767)));
      b[i * 2] = v; b[i * 2 + 1] = v >> 8;
    }
    let s = '';
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192));
    return btoa(s);
  }
  function audioInfo() {
    const c = audio.ctx;
    if (audio.direct) return Android.soundInfo();
    if (!c) return T('nincs');
    const ms = (x) => (x === undefined ? '?' : Math.round(x * 1000));
    return T('böngészőé') + ', ' + ms(c.baseLatency) + ' + ' + ms(c.outputLatency) + ' ms, ' + c.sampleRate + ' Hz, ' + c.state;
  }

  // the page's full screen button (also F10): the app's own full-screen view
  Element.prototype.requestFullscreen = async () => { document.body.classList.add('app-game'); home(); };

  // the buttons come from Android; the page must not read the pad as well.
  // No service worker: the files are in the APK.
  navigator.getGamepads = () => [];
  if ('serviceWorker' in navigator) navigator.serviceWorker.register = () => Promise.reject(new Error('not used in the app'));

  document.addEventListener('DOMContentLoaded', () => {
    document.body.classList.add('app-game');
    const kbd = $('vkbd');
    const fit = () => document.body.style.setProperty('--app-kbd', kbd.hidden ? '0px' : kbd.offsetHeight + 'px');
    new ResizeObserver(fit).observe(kbd);
    new MutationObserver(window.appPad.tvcKeyboard).observe(kbd, { childList: true });
    // the page's status line is hidden in the game view
    new MutationObserver(() => {
      const s = $('st-msg').textContent;
      if (s && !picker.isOpen() && document.body.classList.contains('app-game')) toast(s);
    }).observe($('st-msg'), { childList: true, characterData: true, subtree: true });
    // the game whose button map is used: the file loaded last
    $('file-any').addEventListener('change', (e) => {
      const f = [...e.target.files].find((x) => !/rom.*\.bin$|\.rom$/i.test(x.name));
      if (f) { mapper.setGame(f.name); border.restart(); }
    }, true);
    border = window.createBorder({ frame, active: () => window.ep && document.body.classList.contains('app-game') });
    border.set(store('border') !== true);          // true: shown
    // by default the picture fills the screen (once: the page has stored its own default)
    if (!store('fitset')) { store('fitset', true); document.querySelector('[data-fsfit="fill"]').click(); }
    if (window.Android && Android.texts) Android.texts(I18N.lang, JSON.stringify(window.appPad.texts()));
    // the first start's language stays (see strings.js)
    if (!localStorage.getItem('ep128web.lang')) localStorage.setItem('ep128web.lang', I18N.lang);
    const back = store('relang');       // only the language was changed
    store('relang', false);
    if (back) { used = back.used; mapper.setGame(back.game); }
    picker.start(!!back && back.used && !back.list);
  });
})();
