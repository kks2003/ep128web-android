// The picture without the machine's border (game view): the usual picture area
// is enlarged to the whole view. A program that also draws in the border gets as
// much of it as it uses, so nothing of a game is cut off.
'use strict';
window.createBorder = ({ frame, active }) => {
  // the usual picture area on the page's screen: [left, top, right, bottom]
  const AREA = { tvc: [80, 24, 592, 264], ep: [64, 22, 704, 247] };
  const MIN_ROWS = 8;          // fewer rows: only the border's color changed in mid-line
  const KEEP_MS = 10000;       // the area gets smaller again after this
  const wrap = document.getElementById('screen-wrap');
  let hidden = false, area = null, type = '', shown = '';
  let seen = null, seenAt = 0;
  const grow = (a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])];

  // what is drawn outside the area (a border is one color from its side of the
  // line on), as an area which has that too
  function used(f, base) {
    const [l, t, r, b] = base;
    const out = [...base];
    const left = [], right = [];
    let above = 0, below = 0, minY = t, maxY = b;
    for (let y = 0; y < f.h; y++) {
      const o = y * f.stride + f.x;
      const inside = y >= t && y < b;
      const cl = f.px[o], cr = f.px[o + f.w - 1];
      const toL = inside ? l : f.w, fromR = inside ? r : f.w;
      let x = 1;
      while (x < toL && f.px[o + x] === cl) x++;
      if (x < toL) {
        if (inside) left.push(x);
        else {
          if (y < t) { above++; minY = Math.min(minY, y); } else { below++; maxY = Math.max(maxY, y + 1); }
        }
      }
      if (!inside) continue;
      x = f.w - 2;
      while (x >= fromR && f.px[o + x] === cr) x--;
      if (x >= fromR) right.push(x + 1);
    }
    // as far out as enough rows go
    if (left.length >= MIN_ROWS) out[0] = left.sort((a, b) => a - b)[MIN_ROWS - 1];
    if (right.length >= MIN_ROWS) out[2] = right.sort((a, b) => b - a)[MIN_ROWS - 1];
    if (above >= MIN_ROWS) out[1] = minY;
    if (below >= MIN_ROWS) out[3] = maxY;
    return out;
  }

  function show(f) {
    const a = hidden && area ? area : [0, 0, f.w, f.h];
    const w = a[2] - a[0], h = a[3] - a[1];
    const s = [f.w / w, f.h / h, -a[0] / f.w * 100, -a[1] / f.h * 100];
    if (shown === s.join()) return;
    shown = s.join();
    wrap.classList.toggle('app-noborder', w < f.w || h < f.h);
    wrap.style.setProperty('--app-crop', `scale(${s[0]}, ${s[1]}) translate(${s[2]}%, ${s[3]}%)`);
    // the page's line is 768 pixels at 4:3
    wrap.style.setProperty('--app-ar', String((w / 768) / (h / f.h) * 4 / 3));
  }

  let before = null;           // what the last look found: it has to be there twice
  function look() {
    const f = active() && frame();
    if (!f) return;
    if (f.type !== type) { type = f.type; area = AREA[type]; seen = before = null; }
    if (hidden) {
      const base = AREA[type], now = performance.now();
      const u = used(f, base);
      const both = before && [Math.max(u[0], before[0]), Math.max(u[1], before[1]), Math.min(u[2], before[2]), Math.min(u[3], before[3])];
      before = u;
      if (both && both.some((v, i) => v !== base[i])) {
        seen = seen ? grow(seen, both) : both;
        seenAt = now;
      } else if (seen && now - seenAt > KEEP_MS) seen = null;
      area = seen || base;
    }
    show(f);
  }
  setInterval(look, 400);

  return {
    set(on) { hidden = on; seen = before = null; if (type) area = AREA[type]; look(); },
    restart() { seen = before = null; if (type) area = AREA[type]; },   // another program
    hidden: () => hidden, look, area: () => area
  };
};
