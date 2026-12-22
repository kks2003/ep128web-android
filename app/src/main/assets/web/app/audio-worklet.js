// The app's sound output, in place of the page's (same name and messages:
// interleaved stereo samples in, the number of buffered frames out).
// The page keeps the level it is told at PAGE_TARGET by changing the speed by at
// most 0.5 %, so a surplus (after a stall) would be heard as a delay for a long
// time. Here the target is lower, a surplus is dropped at once, and the target
// grows when the buffer runs empty, so a slower machine gets a longer one.
'use strict';
const PAGE_TARGET = 0.06, START = 0.028, MAX = 0.08, STEP = 0.008, SURPLUS = 0.035, FADE = 128;

class EPOutput extends AudioWorkletProcessor {
  constructor() {
    super();
    this.cap = sampleRate;              // 1 second ring buffer
    this.buf = new Float32Array(this.cap * 2);
    this.r = 0; this.n = 0; this.cnt = 0;
    this.lastL = 0; this.lastR = 0;
    this.target = START;
    this.playing = false;               // false: filling up to the target
    this.sinceEmpty = 0;                // frames played since the last underrun
    this.fade = 0;                      // cross-fade after a drop: frames left
    this.fr = 0;                        // where the dropped part goes on
    this.empty = 0; this.drops = 0;
    this.stats = null;
    this.port.onmessage = (e) => {
      if (e.data.stats) { this.stats = e.data.stats; return; }
      this.add(e.data);
    };
  }
  add(d) {
    const { buf, cap } = this;
    const frames = Math.min(d.length >> 1, cap - this.n);
    let w = (this.r + this.n) % cap;
    for (let i = 0; i < frames; i++) {
      buf[w * 2] = d[i * 2];
      buf[w * 2 + 1] = d[i * 2 + 1];
      w = (w + 1) % cap;
    }
    this.n += frames;
    const want = Math.round(this.target * sampleRate);
    if (this.n > want + SURPLUS * sampleRate) {
      this.fr = this.r;
      this.fade = this.playing ? FADE : 0;
      this.r = (this.r + this.n - want) % cap;
      this.n = want;
      this.drops++;
    }
    if (!this.playing && this.n >= want) this.playing = true;
  }
  process(inputs, outputs) {
    const out = outputs[0];
    const L = out[0], R = out[1] || out[0];
    const { buf, cap } = this;
    for (let i = 0; i < L.length; i++) {
      if (this.playing && this.n > 0) {
        let l = buf[this.r * 2], r = buf[this.r * 2 + 1];
        if (this.fade > 0) {
          const a = this.fade-- / FADE;
          l += (buf[this.fr * 2] - l) * a;
          r += (buf[this.fr * 2 + 1] - r) * a;
          this.fr = (this.fr + 1) % cap;
        }
        this.lastL = l; this.lastR = r;
        this.r = (this.r + 1) % cap;
        this.n--;
        this.sinceEmpty++;
      } else {
        if (this.playing) {             // ran empty
          this.playing = false;
          // a pause or a loading comes once; a machine too slow, again and again
          if (this.sinceEmpty < 10 * sampleRate) this.target = Math.min(MAX, this.target + STEP);
          this.sinceEmpty = 0;
          this.empty++;
        }
        this.lastL *= 0.995; this.lastR *= 0.995;
      }
      L[i] = this.lastL; R[i] = this.lastR;
    }
    if (++this.cnt % 4 === 0) {
      // told so that the page keeps our target; almost empty: it speeds up
      const s = this.n / sampleRate;
      this.port.postMessage(s < 0.004 ? 0 : Math.max(0, Math.round((s - this.target + PAGE_TARGET) * sampleRate)));
      if (this.stats && this.cnt % 64 === 0)
        this.stats.postMessage({ ms: s * 1000, target: this.target * 1000, empty: this.empty, drops: this.drops });
    }
    return true;
  }
}
registerProcessor('ep-output', EPOutput);
