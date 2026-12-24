// Helpers for everything on the screen that the console's buttons drive.
'use strict';
window.appPad = Object.assign(window.appPad || {}, {
  // press(button) for each new press; a held direction repeats
  repeater(press) {
    let timer = 0, key = '';
    const stop = () => { clearTimeout(timer); timer = 0; key = ''; };
    return {
      stop,
      running: () => !!timer,           // in press(): true for a repeated press
      buttons(pressed, held, alive) {
        if (key && !held.has(key)) stop();
        for (const b of pressed) {
          stop();
          press(b);
          if (alive() && b.startsWith('DPAD_') && b !== 'DPAD_CENTER') {
            key = b;
            const again = () => { press(b); if (key) timer = setTimeout(again, 60); };
            timer = setTimeout(again, 400);
          }
        }
      }
    };
  },

  // a cursor on the .k elements of the .row elements in box
  grid(box) {
    let cur = null;
    const rows = () => [...box.querySelectorAll('.row')].map((r) => [...r.querySelectorAll('.k')]).filter((r) => r.length);
    const mid = (k) => { const r = k.getBoundingClientRect(); return r.left + r.width / 2; };
    const set = (k) => {
      if (cur) cur.classList.remove('app-cur');
      cur = k;
      if (cur) { cur.classList.add('app-cur'); cur.scrollIntoView({ block: 'nearest' }); }
    };
    return {
      set,
      // the keyboard may have been drawn again for another machine
      get: () => { if (!cur || !box.contains(cur)) set(rows()[0][0]); return cur; },
      move(b) {
        const all = rows();
        let y = all.findIndex((r) => r.includes(cur));
        if (y < 0) { set(all[0][0]); return; }
        const x = all[y].indexOf(cur), n = all[y].length;
        if (b === 'DPAD_LEFT') set(all[y][(x + n - 1) % n]);
        else if (b === 'DPAD_RIGHT') set(all[y][(x + 1) % n]);
        else {
          y = (y + (b === 'DPAD_UP' ? all.length - 1 : 1)) % all.length;
          const m = mid(cur);
          set(all[y].reduce((a, k) => (Math.abs(mid(k) - m) < Math.abs(mid(a) - m) ? k : a)));
        }
      }
    };
  },

  // The page's TVC keyboard in the order of the real machine's keys (from a
  // photo). The real one has no arrow keys: it has a joystick, here the D-pad.
  // Row: [left margin, right margin in % of the width, keys: matrix code or [code, width]]
  tvcKeyboard() {
    const ROWS = [
      [0, 0, [0x1F, 0x4B, 0x19, 0x1E, 0x1D, 0x1B, 0x1C, 0x1A, 0x18, 0x28, 0x2A, 0x2C, 0x2B, 0x2D, 0x24, 0x23, 0x47, 0x38]],
      [2, 2.5, [0x27, 0x17, 0x11, 0x16, 0x15, 0x13, 0x14, 0x12, 0x10, 0x48, 0x4A, 0x4C, 0x4D, 0x36, 0x25, 0x21, 0x2E]],
      [3, 9, [0x22, 0x20, 0x0E, 0x0D, 0x0B, 0x0C, 0x0A, 0x08, 0x30, 0x32, 0x34, 0x33, 0x35, 0x01, [0x3E, 1.5]]],
      [2.5, 17, [0x09, [0x07, 1.5], 0x06, 0x05, 0x03, 0x04, 0x02, 0x00, 0x40, 0x42, 0x44, 0x43, [0x45, 1.5]]],
      [14, 23, [[0x0F, 1.5], [0x46, 8], [0x3F, 1.5]]]
    ];
    const box = document.getElementById('vkbd');
    const ret = box.querySelector('[data-code="' + 0x3E + '"]');
    // drawn again for each machine; the Enterprise's stays as it is
    if (!ret || ret.lastChild.textContent !== 'RETURN' || box.querySelector('.tvc')) return;
    const keys = new Map([...box.querySelectorAll('.k')].map((k) => [Number(k.dataset.code), k]));
    // SHIFT + 0 is &, the page does not show it
    const amp = document.createElement('small');
    amp.textContent = '&';
    if (!keys.get(0x4B).querySelector('small')) keys.get(0x4B).prepend(amp);
    box.textContent = '';
    for (const [left, right, codes] of ROWS) {
      const r = document.createElement('div');
      r.className = 'row tvc';
      r.style.padding = '0 ' + right + '% 0 ' + left + '%';
      for (const c of codes) {
        const [code, width] = Array.isArray(c) ? c : [c, 1];
        const k = keys.get(code);
        k.style.flexGrow = width;
        r.append(k);
      }
      box.append(r);
    }
  },

  // stops the machine while a full-screen list is open
  pauser() {
    let here = false;
    return (on) => {
      let p = false;
      try { if (!ep.state().ready) return; p = ep.state().paused; } catch (e) { return; }
      if (on ? p : !here) return;       // paused already / not paused by us
      here = on;
      if (on !== p) document.getElementById('btn-pause').click();
    };
  },

  store(k, v) {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem('epapp.' + k));
      localStorage.setItem('epapp.' + k, JSON.stringify(v));
    } catch (e) { }
    return null;
  }
});
