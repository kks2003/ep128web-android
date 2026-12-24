// For WebViews before 103 (Android 13's own may be 101): they do not know the
// 'deflate-raw' format, without which no .zip can be opened.
'use strict';
(() => {
  try { new DecompressionStream('deflate-raw'); return; } catch (e) { }

  const LEN = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const DIST = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const lenBits = (i) => (i < 8 || i === 28 ? 0 : (i >> 2) - 1), distBits = (i) => (i < 4 ? 0 : (i >> 1) - 1);
  const ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

  // RFC 1951
  function inflate(src) {
    let at = 0, hold = 0, have = 0, out = new Uint8Array(Math.max(1024, src.length * 4)), n = 0;
    const bad = () => new TypeError('bad deflate data');
    const bits = (k) => {
      while (have < k) {
        if (at >= src.length) throw bad();
        hold |= src[at++] << have; have += 8;
      }
      const v = hold & ((1 << k) - 1);
      hold >>>= k; have -= k;
      return v;
    };
    const room = (k) => {
      if (n + k <= out.length) return;
      const o = new Uint8Array(Math.max(out.length * 2, n + k));
      o.set(out); out = o;
    };
    const table = (lens) => {           // codes in each length, symbols in order
      const count = new Uint16Array(16), from = new Uint16Array(17), sym = new Uint16Array(lens.length);
      for (const l of lens) if (l) count[l]++;
      for (let i = 1; i < 16; i++) from[i + 1] = from[i] + count[i];
      lens.forEach((l, s) => { if (l) sym[from[l]++] = s; });
      return { count, sym };
    };
    const symbol = ({ count, sym }) => {
      let code = 0, first = 0, index = 0;
      for (let l = 1; l < 16; l++) {
        code |= bits(1);
        if (code - first < count[l]) return sym[index + code - first];
        index += count[l];
        first = (first + count[l]) << 1;
        code <<= 1;
      }
      throw bad();
    };
    for (let last = 0; !last;) {
      last = bits(1);
      const type = bits(2);
      if (type === 3) throw bad();
      if (type === 0) {
        hold = have = 0;                // to the next byte: at most 7 bits are held
        const len = src[at] | src[at + 1] << 8;
        at += 4;
        if (!(at + len <= src.length)) throw bad();
        room(len);
        out.set(src.subarray(at, at + len), n);
        at += len; n += len;
        continue;
      }
      let lit, dist;
      if (type === 1) {
        lit = table(Array.from({ length: 288 }, (x, i) => (i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8)));
        dist = table(new Array(30).fill(5));
      } else {
        const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, c = new Array(19).fill(0), lens = [];
        for (let i = 0; i < nc; i++) c[ORDER[i]] = bits(3);
        const codes = table(c);
        while (lens.length < nl + nd) {
          const s = symbol(codes);
          if (s < 16) lens.push(s);
          else {
            const v = s === 16 ? lens[lens.length - 1] : 0;
            if (v === undefined) throw bad();
            for (let k = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); k; k--) lens.push(v);
          }
        }
        lit = table(lens.slice(0, nl));
        dist = table(lens.slice(nl, nl + nd));
      }
      for (let s; (s = symbol(lit)) !== 256;) {
        if (s < 256) { room(1); out[n++] = s; continue; }
        if (s > 285) throw bad();
        const len = LEN[s - 257] + bits(lenBits(s - 257)), d = symbol(dist);
        if (d > 29) throw bad();
        const back = DIST[d] + bits(distBits(d));
        if (back > n) throw bad();
        room(len);
        for (let i = 0; i < len; i++, n++) out[n] = out[n - back];
      }
    }
    return out.subarray(0, n);
  }

  // everything at once, at the end of the input
  const whole = (work) => {
    const parts = [];
    return new TransformStream({
      transform(c) { parts.push(new Uint8Array(c.buffer ? c.buffer.slice(c.byteOffset, c.byteOffset + c.byteLength) : c)); },
      async flush(ctl) { ctl.enqueue(await work(new Uint8Array(await new Blob(parts).arrayBuffer()))); }
    });
  };
  const Out = window.CompressionStream, In = window.DecompressionStream;
  window.DecompressionStream = function (format) { return format === 'deflate-raw' ? whole(inflate) : new In(format); };
  window.CompressionStream = function (format) {
    if (format !== 'deflate-raw') return new Out(format);
    return whole(async (b) => {         // 'deflate' has 2 bytes before and 4 after it
      const z = await new Response(new Blob([b]).stream().pipeThrough(new Out('deflate'))).arrayBuffer();
      return new Uint8Array(z, 2, z.byteLength - 6);
    });
  };
})();
