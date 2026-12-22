// Helpers for everything on the screen that the console's buttons drive.
'use strict';
window.appPad = {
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
};
