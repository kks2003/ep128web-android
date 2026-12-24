// What the console's buttons do: a base map, and changes to it for each game.
// A function is a key name of ep.keyDown (KeyboardEvent.code or Joy1…), Joy1Acc /
// Joy2Acc (the second fire button of the TVC's joysticks, ACC), '!' +
// an action of app.js, or '' (nothing).
'use strict';
window.createMapper = ({ toast, closed }) => {
  const { store, repeater, grid, pauser, T, F } = window.appPad;
  const DEFAULT = {
    DPAD_UP: 'Joy1Up', DPAD_DOWN: 'Joy1Down', DPAD_LEFT: 'Joy1Left', DPAD_RIGHT: 'Joy1Right',
    BUTTON_A: 'Joy1Fire', BUTTON_B: 'Joy1Acc', BUTTON_X: 'Space', BUTTON_Y: 'Enter', BUTTON_START: 'Enter',
    BUTTON_L1: '!kbd', BUTTON_R1: '!turbo', BUTTON_L2: '!rewind', BUTTON_R2: 'Escape',
    BUTTON_THUMBL: '!picker', BUTTON_THUMBR: '!picker'
  };
  // the way to the menu always stays
  const FIXED = { BUTTON_SELECT: '!menu', BUTTON_MODE: '!menu' };
  const BUTTONS = [
    ['BUTTON_A', 'A'], ['BUTTON_B', 'B'], ['BUTTON_X', 'X'], ['BUTTON_Y', 'Y'],
    ['BUTTON_L1', 'L1'], ['BUTTON_R1', 'R1'], ['BUTTON_L2', 'L2'], ['BUTTON_R2', 'R2'],
    ['BUTTON_START', 'Start'], ['BUTTON_THUMBL', 'L3 (bal kar benyomva)'], ['BUTTON_THUMBR', 'R3 (jobb kar benyomva)'],
    ['DPAD_UP', 'D-pad / bal kar ↑'], ['DPAD_DOWN', 'D-pad / bal kar ↓'],
    ['DPAD_LEFT', 'D-pad / bal kar ←'], ['DPAD_RIGHT', 'D-pad / bal kar →'],
    ['RS_UP', 'Jobb kar ↑'], ['RS_DOWN', 'Jobb kar ↓'], ['RS_LEFT', 'Jobb kar ←'], ['RS_RIGHT', 'Jobb kar →']
  ];
  const FUNCS = [
    ...[1, 2].map((n) => [['Fire', 'tűz'], ['Acc', 'ACC'], ['Up', '↑'], ['Down', '↓'], ['Left', '←'], ['Right', '→']]
      .map(([f, name]) => ['Joy' + n + f, name, 'Joy' + n + ' '])),
    [['', 'Semmi'], ['!kbd', 'Billentyűzet'], ['!turbo', 'Turbó'], ['!rewind', 'Vissza 5 mp'],
     ['!save', 'Mentés'], ['!load', 'Visszatöltés'], ['!picker', 'Játéklista']]
  ];
  // the texts of the tables above, in the page's language
  const funcName = ([, name, joy]) => (joy ? joy + (name === 'tűz' ? T(name) : name) : T(name));
  const buttonName = (name) => (/kar /.test(name) ? T(name) : name);
  // KeyboardEvent.code of each matrix code (KEYMAP of ep128.js, reversed)
  const CODES = {
    0x00: 'KeyN', 0x01: 'Backslash', 0x02: 'KeyB', 0x03: 'KeyC', 0x04: 'KeyV', 0x05: 'KeyX', 0x06: 'KeyZ', 0x07: 'ShiftLeft',
    0x08: 'KeyH', 0x09: 'CapsLock', 0x0A: 'KeyG', 0x0B: 'KeyD', 0x0C: 'KeyF', 0x0D: 'KeyS', 0x0E: 'KeyA', 0x0F: 'ControlLeft',
    0x10: 'KeyU', 0x11: 'KeyQ', 0x12: 'KeyY', 0x13: 'KeyR', 0x14: 'KeyT', 0x15: 'KeyE', 0x16: 'KeyW', 0x17: 'Tab',
    0x18: 'Digit7', 0x19: 'Digit1', 0x1A: 'Digit6', 0x1B: 'Digit4', 0x1C: 'Digit5', 0x1D: 'Digit3', 0x1E: 'Digit2', 0x1F: 'Escape',
    0x20: 'F4', 0x21: 'F8', 0x22: 'F3', 0x23: 'F6', 0x24: 'F5', 0x25: 'F7', 0x26: 'F2', 0x27: 'F1',
    0x28: 'Digit8', 0x2A: 'Digit9', 0x2B: 'Minus', 0x2C: 'Digit0', 0x2D: 'Equal', 0x2E: 'Backspace',
    0x30: 'KeyJ', 0x32: 'KeyK', 0x33: 'Semicolon', 0x34: 'KeyL', 0x35: 'Quote', 0x36: 'BracketRight',
    0x38: 'End', 0x39: 'ArrowDown', 0x3A: 'ArrowRight', 0x3B: 'ArrowUp', 0x3C: 'Home', 0x3D: 'ArrowLeft', 0x3E: 'Enter', 0x3F: 'AltLeft',
    0x40: 'KeyM', 0x41: 'Delete', 0x42: 'Comma', 0x43: 'Slash', 0x44: 'Period', 0x45: 'ShiftRight', 0x46: 'Space', 0x47: 'Insert',
    0x48: 'KeyI', 0x4A: 'KeyO', 0x4B: 'Backquote', 0x4C: 'KeyP', 0x4D: 'BracketLeft'
  };
  const CODES_TVC = { 0x38: 'Escape', 0x1F: 'IntlBackslash' };
  const isTvc = () => { try { return ep.state().type === 'tvc'; } catch (e) { return true; } };
  const codeOf = (matrix) => (isTvc() && CODES_TVC[matrix]) || CODES[matrix];

  // { base: {button: function}, games: {file name: {button: function}} }
  const saved = Object.assign({ base: {}, games: {} }, store('map'));
  let game = '';                        // file name of the running game
  let map = {};
  const keyOf = (name) => name.toLowerCase();
  const own = (scope) => (scope === 'game' ? saved.games[keyOf(game)] || {} : saved.base);
  function rebuild() {
    map = Object.assign({}, DEFAULT, saved.base, game ? own('game') : {}, FIXED);
  }
  function setGame(name) { game = name || ''; rebuild(); }
  function assign(scope, button, func) {      // func undefined: back to the inherited one
    const o = Object.assign({}, own(scope));
    if (func === undefined) delete o[button]; else o[button] = func;
    if (scope === 'base') saved.base = o;
    else if (Object.keys(o).length) saved.games[keyOf(game)] = o;
    else delete saved.games[keyOf(game)];
    store('map', saved);
    rebuild();
  }
  rebuild();

  // --- the editor ---
  let box = null, list = null, chooser = null, keys = null, scope = 'base', sel = 0, wipe = 0;
  const pause = pauser();
  const isOpen = () => !!box;
  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const keyLabel = (k) => k.lastChild.textContent;
  // the page's own keyboard for the machine that runs
  function pageKeys() {
    const kbd = document.getElementById('vkbd');
    if (!kbd.querySelector('.k')) {     // drawn when first shown
      const b = document.getElementById('tb-kbd');
      b.click(); b.click();
    }
    window.appPad.tvcKeyboard();
    return kbd;
  }
  function label(func) {
    if (!func) return '–';
    for (const r of FUNCS) for (const x of r) if (x[0] === func) return funcName(x);
    const k = [...pageKeys().querySelectorAll('.k')].find((x) => codeOf(Number(x.dataset.code)) === func);
    return k ? F('{0} billentyű', keyLabel(k)) : func;
  }

  function open() {
    if (box) return;
    scope = game ? 'game' : 'base';
    sel = 0;
    box = el('div', 'app-list');
    box.id = 'app-map';
    document.body.append(box);
    pause(true);
    draw();
  }
  function close() {
    if (!box) return;
    rep.stop();
    box.remove();
    box = list = chooser = keys = null;
    pause(false);
  }
  function back() { if (chooser) { chooser = keys = null; draw(); } else leave(); }
  function leave() { close(); closed(); }

  function draw() {
    box.textContent = '';
    const head = el('div', 'head');
    const tab = (id, name) => {
      const b = el('button', id === scope ? 'on' : '', name);
      b.onclick = () => { scope = id; draw(); };
      head.append(b);
    };
    if (game) tab('game', T('Ez a játék'));
    tab('base', T('Minden játék'));
    head.append(el('span', 'folder', scope === 'game' ? game : T('Gombkiosztás')));
    list = el('div', 'list');
    const mine = own(scope);
    const all = Object.assign({}, DEFAULT, saved.base, scope === 'game' ? mine : {});
    BUTTONS.forEach(([id, name], i) => {
      const row = el('div', 'row');
      row.append(el('span', 'star', id in mine ? '●' : ''), el('span', 'name', buttonName(name)), el('span', 'func', label(all[id])));
      row.onclick = () => { select(i); choose(); };
      list.append(row);
    });
    const foot = el('div', 'foot');
    const hint = (text, fn) => { const b = el('button', '', text); b.onclick = fn; foot.append(b); };
    hint(T('A Módosítás'), choose);
    hint(T('X Visszaállítás'), () => reset(false));
    hint(T('Y Mind vissza'), () => reset(true));
    hint(T('B Kész'), close);
    foot.append(el('span', '', (game ? T('L1 R1 fül') + ' · ' : '') + T('● = itt módosítva · Select mindig a menü')));
    box.append(head, list, foot);
    select(sel);
  }
  function select(i) {
    const n = BUTTONS.length;
    list.children[sel].classList.remove('cur');
    sel = (i + n) % n;
    list.children[sel].classList.add('cur');
    list.children[sel].scrollIntoView({ block: 'nearest' });
  }

  function reset(all) {
    const mine = own(scope);
    if (all) {
      if (performance.now() - wipe > 3000) {
        wipe = performance.now();
        toast(T('Minden gomb visszaállításához nyomd meg még egyszer'));
        return;
      }
      wipe = 0;
      for (const id of Object.keys(mine)) assign(scope, id);
    } else assign(scope, BUTTONS[sel][0]);
    draw();
  }

  function choose() {
    const [id, name] = BUTTONS[sel];
    const pick = (func) => { assign(scope, id, func); chooser = keys = null; draw(); };
    chooser = el('div', 'list choose');
    const add = (r, text, func, grow) => {
      const k = el('button', 'k', text);
      if (grow) k.style.flexGrow = grow;
      k.dataset.func = func;
      k.onclick = () => pick(func);
      r.append(k);
    };
    for (const funcs of FUNCS) {
      const r = el('div', 'row');
      for (const x of funcs) add(r, funcName(x), x[0]);
      chooser.append(r);
    }
    chooser.append(el('div', 'sep', T('Billentyűk')));
    for (const row of pageKeys().querySelectorAll('.row')) {
      const r = el('div', row.className);
      r.style.padding = row.style.padding;
      for (const k of row.querySelectorAll('.k')) add(r, keyLabel(k), codeOf(Number(k.dataset.code)), k.style.flexGrow);
      chooser.append(r);
    }
    chooser.prepend(el('div', 'sep', T('Joy1 = a beépített botkormány és az 1. port · ACC = 2. tűzgomb (gyorsító)')));
    const head = el('div', 'head');
    head.append(el('b', '', F('{0} gomb: mit csináljon?', buttonName(name))));
    const foot = el('div', 'foot');
    const b = el('button', '', T('B Mégse'));
    b.onclick = back;
    foot.append(el('span', '', T('D-pad választás · A kijelölt lesz')), b);
    box.textContent = '';
    box.append(head, chooser, foot);
    keys = grid(chooser);
    const now = Object.assign({}, DEFAULT, saved.base, scope === 'game' ? own('game') : {})[id] || '';
    keys.set([...chooser.querySelectorAll('.k')].find((k) => k.dataset.func === now) || chooser.querySelector('.k'));
  }

  const rep = repeater((b) => {
    if (chooser) {
      if (b.startsWith('DPAD_')) keys.move(b);
      else if (b === 'BUTTON_A' || b === 'BUTTON_START') keys.get().click();
      else if (b === 'BUTTON_B') back();
      return;
    }
    switch (b) {
      case 'DPAD_UP': select(sel - 1); break;
      case 'DPAD_DOWN': select(sel + 1); break;
      case 'BUTTON_A': case 'BUTTON_START': choose(); break;
      case 'BUTTON_X': reset(false); break;
      case 'BUTTON_Y': reset(true); break;
      case 'BUTTON_L1': case 'BUTTON_R1':
        if (game) { scope = scope === 'game' ? 'base' : 'game'; draw(); }
        break;
      case 'BUTTON_B': leave(); break;
    }
  });

  return {
    isOpen, open, close, back, setGame,
    game: () => game,
    func: (button) => map[button],
    buttons: (pressed, held) => rep.buttons(pressed, held, isOpen),
    stopRepeat: rep.stop
  };
};
