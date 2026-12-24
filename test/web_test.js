// Tests the app's page side in a desktop Chromium, laid out as in the APK:
//   scripts/fetch-web.sh && node test/web_test.js ep128emu_roms-2.0.11.bin [game.cas] [screenshot folder]
'use strict';
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const [roms, game, shots] = process.argv.slice(2);
const HOST = 'https://appassets.androidplatform.net';
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', wasm: 'application/wasm', json: 'application/json', svg: 'image/svg+xml', png: 'image/png' };
const files = [roms, game].filter(Boolean);
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };

(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await b.newPage({ viewport: { width: 640, height: 480 }, deviceScaleFactor: 2, locale: 'hu-HU' });
  const outside = [], errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    window.calls = [];
    window.Android = { info: () => '{"Android":"teszt"}', menu: () => calls.push('menu'), exit: () => calls.push('exit'),
      soundOpen: (r) => { window.snd = { rate: r, n: 0, bytes: 0, peak: 0 }; return true; }, soundInfo: () => 'közvetlen',
      sound: (t) => { const b = atob(t); snd.n++; snd.bytes += b.length; for (let i = 0; i < b.length; i += 2) snd.peak = Math.max(snd.peak, Math.abs((b.charCodeAt(i) | b.charCodeAt(i + 1) << 8) << 16 >> 16)); return snd.answer || 0; },
      scan: () => setTimeout(() => window.epApp.library(window.LIB || {}), 50), pickFolder: () => calls.push('folder'),
      save: (n, d) => { calls.push('save ' + n + ' ' + d.length); return true; } };
  });
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.origin !== HOST) { outside.push(u.href); return r.abort(); }
    const m = /^\/__(?:opened|library)\/(\d+)$/.exec(u.pathname);
    const f = m ? files[m[1]] : ['app/src/main/assets/web', 'webroot/web'].map((d) => path.join(root, d, u.pathname)).find((x) => fs.existsSync(x));
    if (!f) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: MIME[f.split('.').pop()] || 'application/octet-stream' });
  });
  const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, n + '.png') }); };
  const key = (n, d) => page.evaluate(([n, d]) => epApp.key(n, d, 0, 0, 'teszt'), [n, d]);
  const held = () => page.evaluate(() => ep.state().keys);

  await page.goto(HOST + '/index.html');
  await page.waitForFunction(() => window.ep && !document.getElementById('overlay').hidden);
  await page.waitForTimeout(300);
  await shot('1-first-start');
  const tap = async (n) => { await key(n, true); await key(n, false); };
  const row = () => page.evaluate(() => (document.querySelector('#app-picker .cur .name') || {}).textContent);
  // moves the cursor of the keyboard / function list to a key
  const reach = async (label) => {
    const at = () => page.evaluate((l) => {
      const c = document.querySelector('.app-cur');
      if (!c) return 0;
      const is = (k) => k.lastChild.textContent === l;
      return is(c) ? 2 : [...c.closest('.row').querySelectorAll('.k')].some(is) ? 1 : 0;
    }, label);
    for (let i = 0; i < 40; i++) {
      const s = await at();
      if (s === 2) return;
      await tap(s ? 'DPAD_RIGHT' : 'DPAD_DOWN');
    }
    ok(false, 'cannot reach the key ' + label);
  };
  await tap('BUTTON_A');
  ok(await page.evaluate(() => calls.includes('folder')), 'first start: A asks for the folder');
  // the folder is chosen: a ROM package (loaded by itself) and games
  const lib = { folder: 'TVC', files: [[path.basename(roms), '', '0', 555907], ['jegyzet.txt', '', '9', 5]] };
  for (let i = 0; i < 40; i++) lib.files.push(['Proba_' + (i + 1) + '.cas', i % 2 ? 'Teszt' : '', String(100 + i), 1000]);
  lib.files.push(['Alma.cas', '', '1', 1000], ['Zebra.zip', 'Akció/Régi', '3', 1000]);
  await page.evaluate((l) => { window.LIB = l; Android.scan(); }, lib);
  await page.waitForFunction(() => document.getElementById('overlay').hidden, null, { timeout: 30000 });
  await page.waitForFunction(() => ep.state().ready && ep.state().paused);
  ok(true, 'ROM package found in the folder, the machine waits behind the list');
  ok(await page.locator('#app-picker .row').count() === 42, 'only the games are listed');
  ok(await row() === 'Alma', 'first game selected: ' + await row());
  await tap('DPAD_UP'); ok(await row() === 'Zebra', 'up from the first: last');
  await tap('BUTTON_L2'); ok(await row() === 'Proba 1', 'L2: previous letter: ' + await row());
  await tap('BUTTON_X'); await tap('BUTTON_R1');
  ok(await page.locator('#app-picker .row').count() === 1 && await row() === 'Proba 1', 'favourite');
  await tap('BUTTON_L1');
  await page.waitForTimeout(100);
  await shot('1-list');
  await key('DPAD_DOWN', true); await page.waitForTimeout(1500); await key('DPAD_DOWN', false);
  const r1 = await row(); await page.waitForTimeout(300);
  ok(Number(r1.split(' ')[1]) > 8 && await row() === r1, 'held down button runs, then stops: ' + r1);
  const exits = () => page.evaluate(() => calls.filter((c) => c === 'exit').length);
  await tap('BUTTON_B'); await page.evaluate(() => epApp.back());
  ok(await exits() === 2 && await page.$('#app-picker'), 'B and Back in the list before the first game: out of the app');
  await page.evaluate(() => epApp.action('test')); await page.evaluate(() => epApp.back());
  ok(await page.$('#app-picker'), 'closing the test before the first game: the list again');
  await page.evaluate(() => epApp.action('map')); await tap('BUTTON_B');
  ok(await page.$('#app-picker') && !(await page.$('#app-map')), 'closing the button map: the list again');
  await page.evaluate(() => epApp.action('ui')); await page.evaluate(() => epApp.back());
  ok(await page.$('#app-picker'), 'closing the settings: the list again');
  await page.evaluate(() => epApp.action('basic'));
  await page.evaluate(() => epApp.action('picker')); await tap('BUTTON_B');
  ok(await exits() === 2 && !(await page.$('#app-picker')) && !(await page.evaluate(() => ep.state().paused)), 'B closes the list, the machine runs');
  await page.evaluate(() => ep.ready());
  ok(/BASIC/i.test(await page.evaluate(() => ep.screenText())), 'ROM package loaded, BASIC starts');
  await shot('2-basic');
  // by default: without the border, on the whole screen
  const px = (r) => [r.x, r.y, r.width, r.height].map(Math.round).join();
  const wrapBox = async () => { await page.waitForTimeout(500); return px(await page.locator('#screen-wrap').boundingBox()); };
  const canvasBox = async () => px(await page.locator('#screen').boundingBox());
  // the usual TVC area (80..592 x 24..264 of 672 x 288) on 640 x 480
  const CROPPED = '-100,-48,840,576';
  ok(await wrapBox() === '0,0,640,480' && await canvasBox() === CROPPED, 'default: no border, the whole screen: ' + await canvasBox());

  // the ROM's copy of the keyboard matrix, row 8 (0B59h): b4 ACC, b3 FIRE
  const row8 = async () => { await page.waitForTimeout(150); return page.evaluate(() => ep.peek(0x0B59) & 0x18); };
  const idle = await row8();
  await key('BUTTON_A', true);
  ok(String(await held()) === 'Joy1Fire' && (await row8() ^ idle) === 0x08, 'A: Joy1 FIRE');
  await key('BUTTON_B', true);
  ok((await row8() ^ idle) === 0x18, 'A and B: FIRE and ACC');
  await key('BUTTON_A', false);
  ok((await row8() ^ idle) === 0x10, 'B: Joy1 ACC');
  await key('BUTTON_B', false);
  ok(await row8() === idle, 'both released');
  await page.evaluate(() => epApp.axes([-1, 0, 0, 0, 0, 0, 0, 0]));
  ok(String(await held()) === 'Joy1Left', 'left stick: ' + await held());
  await page.evaluate(() => epApp.axes([0, 0, 0, 0, 0, 0, 0, 0]));
  ok((await held()).length === 0, 'all released');
  await key('BUTTON_SELECT', true); await key('BUTTON_SELECT', false);
  ok(await page.evaluate(() => calls.includes('menu')), 'Select opens the menu');

  await page.evaluate(async () => { ep.reset(true); await ep.ready(); });   // the stick moved the cursor
  await key('BUTTON_L1', true); await key('BUTTON_L1', false);
  await page.waitForTimeout(300);
  await shot('3-keyboard');
  const v = await page.locator('#vkbd').boundingBox(), sc = await page.locator('#screen-wrap').boundingBox();
  ok(v && v.y + v.height <= 481 && sc.y >= 0 && sc.y + sc.height <= v.y + 1, 'keyboard and picture fit');
  const layout = await page.evaluate(() => [...document.querySelectorAll('#vkbd .row')].map((r) => [...r.querySelectorAll('.k')].map((k) => k.lastChild.textContent).join(' ')));
  ok(layout.join('|') === 'Í 0 1 2 3 4 5 6 7 8 9 Ö Ü Ó * ^ INS ESC|@ ; Q W E R T Z U I O P Ő Ú [ ] DEL|< \\ A S D F G H J K L É Á Ű RETURN|LOCK SHIFT Y X C V B N M , . - SHIFT|CTRL SPACE ALT',
    "the real TVC's keyboard: " + layout.join(' | '));
  await reach('Q');
  await key('BUTTON_A', true); await page.waitForTimeout(150); await key('BUTTON_A', false);
  await tap('BUTTON_X');
  await page.waitForTimeout(400);
  const typed = (await page.evaluate(() => ep.screenText())).trim().split('\n').pop().trim();
  ok(/^q$/i.test(typed), 'typed with the pad: ' + typed);
  await tap('BUTTON_Y'); await page.waitForTimeout(200); await tap('BUTTON_Y'); await page.waitForTimeout(300);
  await tap('BUTTON_B');
  ok(await page.evaluate(() => document.getElementById('vkbd').hidden), 'B closes the keyboard');

  await page.evaluate(() => ep.type('A=42\n'));
  await page.evaluate(() => epApp.action('save'));
  await page.waitForTimeout(500);
  await page.evaluate(() => ep.type('A=7\n'));
  await page.evaluate(() => epApp.action('load'));
  await page.waitForTimeout(500);
  await page.evaluate(() => ep.type('PRINT A*2\n'));
  await page.waitForTimeout(500);
  ok(/^\s*84\s*$/m.test(await page.evaluate(() => ep.screenText())), 'quick save and load');
  await page.evaluate(() => document.getElementById('btn-snap').click());
  await page.waitForFunction(() => calls.some((c) => c.startsWith('save ')), null, { timeout: 5000 }).catch(() => {});
  ok(await page.evaluate(() => calls.some((c) => c.startsWith('save '))), 'download goes to Android');

  await page.evaluate(() => epApp.action('test'));
  await key('BUTTON_X', true); await page.waitForTimeout(1200); await shot('4-test');
  ok(await page.evaluate(() => document.getElementById('app-test').textContent.includes('BUTTON_X')), 'button test');
  const sound = await page.evaluate(() => epApp.audioInfo());
  ok(sound === 'közvetlen', 'direct sound output');
  await page.evaluate(() => epApp.back());
  await page.evaluate(() => { snd.bytes = 0; snd.t = performance.now(); });
  await page.waitForTimeout(2000);
  const perSec = await page.evaluate(() => snd.bytes / 4 / ((performance.now() - snd.t) / 1000) / snd.rate);
  ok(perSec > 0.9 && perSec < 1.1, 'the sound goes to Android at the right rate: ' + perSec.toFixed(3));
  // a beep must be in the samples
  await page.evaluate(() => { snd.peak = 0; return ep.type('SOUND PITCH 3000;VOLUME 15;DURATION 50\n'); });
  await page.waitForTimeout(1500);
  ok(await page.evaluate(() => snd.peak) > 1000, 'a beep is in it: ' + await page.evaluate(() => snd.peak));
  // the output is lost for good: the page's own sound output again
  await page.evaluate(() => { snd.answer = -0x80000000; Android.soundOpen = () => false; });
  await page.waitForTimeout(500);
  ok(/^böngészőé/.test(await page.evaluate(() => epApp.audioInfo())), 'output lost: ' + await page.evaluate(() => epApp.audioInfo()));
  await page.evaluate(() => epApp.action('test'));
  ok(await page.evaluate(() => epApp.back()) && !(await page.$('#app-test')), 'Back closes the test');
  ok(!(await page.evaluate(() => epApp.back())), 'Back in the game view: menu');

  await page.addInitScript((l) => { window.LIB = l; }, lib);
  const full = () => page.evaluate(() => document.body.classList.contains('app-game'));
  await page.evaluate(() => epApp.action('ui'));
  await page.waitForTimeout(300);
  ok(!(await full()) && await page.locator('#tb-full').isVisible(), 'settings view');
  await page.click('#tb-full');
  const b2 = await page.locator('#screen').boundingBox();
  ok(await full() && b2.height >= 479, 'the full screen button: the picture fills the screen again');

  // a blue border: not seen, then seen
  await page.evaluate(() => ep.type('SET BORDER 1\n'));
  await page.waitForTimeout(1500);
  const edge = await page.evaluate(() => [[2, 2], [40, 150], [79, 150], [592, 150], [669, 285], [300, 23], [300, 264], [300, 262], [591, 150]].map(([x, y]) => ep.pixel(x, y).hex).join(' '));
  // how much of the shown picture's edge is blue
  const blue = async () => {
    await page.waitForTimeout(900);
    const png = (await page.screenshot({ clip: { x: 0, y: 0, width: 640, height: 480 } })).toString('base64');
    return page.evaluate(async (t) => {
      const i = new Image(); i.src = 'data:image/png;base64,' + t; await i.decode();
      const c = new OffscreenCanvas(i.width, i.height), g = c.getContext('2d'); g.drawImage(i, 0, 0);
      const d = g.getImageData(0, 0, i.width, i.height).data; let n = 0;
      for (let k = 0; k < d.length; k += 4) if (d[k + 2] > 90 && d[k] < 60 && d[k + 1] < 60) n++;
      return Math.round(n / (d.length / 4) * 1000) / 10;
    }, png);
  };
  const b1 = await blue(); await shot('9-blue-hidden');
  ok(b1 === 0 && await canvasBox() === CROPPED, 'SET BORDER 1, border hidden: blue ' + b1 + '% ' + edge);
  await page.evaluate(() => epApp.action('border'));
  const b3 = await blue(); await shot('9-blue-shown');
  ok(b3 > 20, 'SET BORDER 1, border shown: blue ' + b3 + '%');
  ok(await wrapBox() === '0,0,640,480' && await canvasBox() === '0,0,640,480', 'with the border, filled: ' + await canvasBox());
  await page.evaluate(() => epApp.action('fit'));
  ok(await wrapBox() === '40,0,560,480', 'with the border, right proportions: ' + await wrapBox());
  await page.evaluate(() => epApp.action('border'));
  ok(await wrapBox() === '0,15,640,450' || /^0,\d+,640,\d+$|^\d+,0,\d+,480$/.test(await wrapBox()), 'no border, right proportions: ' + await wrapBox());
  await shot('8-prop');
  await page.evaluate(() => epApp.action('fit'));
  await page.evaluate(() => epApp.action('kbd'));
  await page.waitForTimeout(500);
  ok(await page.evaluate(() => { const a = document.getElementById('screen-wrap').getBoundingClientRect(), k = document.getElementById('vkbd').getBoundingClientRect(); return a.width === 640 && a.bottom <= k.top + 1 && k.bottom <= 481; }), 'fill with the keyboard');
  await page.evaluate(() => epApp.action('kbd'));
  await shot('8-fill');
  // a program that draws in the border (made up pictures)
  const areas = await page.evaluate(() => {
    const f = { px: new Uint32Array(768 * 288), stride: 768, x: 48, w: 672, h: 288, type: 'tvc' };
    const fill = (x0, y0, x1, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) f.px[y * 768 + 48 + x] = c(x, y); };
    const b = createBorder({ frame: () => f, active: () => true });
    const look = () => { b.set(true); b.look(); b.look(); return b.area().join(); };
    const out = [];
    const noise = (x, y) => (x * 7 + y * 13) % 5;
    fill(0, 0, 672, 288, () => 9); fill(80, 24, 592, 264, noise); out.push(look());
    fill(0, 0, 672, 288, (x, y) => (y >> 3) + 20); fill(80, 24, 592, 264, noise); out.push(look());      // color bars
    for (let y = 100; y < 104; y++) fill(30, y, 80, y + 1, () => 3); out.push(look());                    // changes in mid-line
    fill(48, 24, 624, 264, noise); out.push(look());                                                      // wider picture
    fill(48, 8, 624, 280, noise); out.push(look());                                                       // higher too
    b.set(false);
    return out;
  });
  ok(areas.join(' ') === '80,24,592,264 80,24,592,264 80,24,592,264 48,24,624,264 48,8,624,280', 'pictures in the border: ' + areas.join(' '));

  await page.reload();
  await page.waitForFunction(() => window.ep && ep.state().ready && ep.state().paused && document.querySelector('#app-picker .row'));
  ok(await wrapBox() === '0,0,640,480' && await canvasBox() === CROPPED, 'kept after a restart: ' + await canvasBox());
  ok(true, 'ROMs kept after a restart, the list is shown');
  if (game) {
    ok(await row() === 'Alma', 'game selected');
    await key('BUTTON_A', true);
    await page.waitForFunction(() => !document.getElementById('app-picker'));
    await key('DPAD_LEFT', true);
    ok(String(await held()) === 'Joy1Left', 'the A that started the game does not fire: ' + await held());
    await key('BUTTON_A', false); await key('DPAD_LEFT', false);
    // the button map of this game: X = key 1
    const pressX = async () => { await key('BUTTON_X', true); const h = String(await held()); await key('BUTTON_X', false); return h; };
    ok(await pressX() === 'Space', 'X by default: SPACE');
    await page.evaluate(() => epApp.action('map'));
    await tap('DPAD_DOWN'); await tap('DPAD_DOWN'); await shot('6-map');
    await tap('BUTTON_A');
    await reach('1');
    await shot('7-choose');
    await tap('BUTTON_A');
    ok(/1 billentyű/.test(await page.evaluate(() => document.querySelector('#app-map .cur .func').textContent)), 'the list shows it');
    await tap('BUTTON_B');
    ok(await pressX() === 'Digit1', 'X in this game: key 1');
    await page.evaluate(() => { const i = document.getElementById('file-any'); const d = new DataTransfer(); d.items.add(new File(['x'], 'masik.txt')); i.files = d.files; i.dispatchEvent(new Event('change')); });
    ok(await pressX() === 'Space', 'X in another game: SPACE again');
    await page.evaluate(() => epApp.action('picker'));
    await tap('BUTTON_A'); await page.waitForTimeout(500);
    ok(await pressX() === 'Digit1', 'back in the first game: key 1');
    await page.evaluate(() => epApp.axes([0, 0, 1, 0, 0, 0, 0, 0]));
    ok((await held()).length === 0, 'right stick does nothing by default');
    await page.evaluate(() => epApp.axes([0, 0, 0, 0, 0, 0, 0, 0]));
    await page.waitForTimeout(12000);
    ok(await page.evaluate(() => JSON.parse(localStorage.getItem('epapp.recent'))[0]) === '1', 'kept among the recent ones');
    await shot('5-game');
  }
  console.log('requests outside the app (blocked):', outside);
  ok(errors.length === 0, 'no page errors ' + errors);
  await b.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
