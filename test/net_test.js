// The catalogue tab and the choice of language, in a desktop Chromium:
//   node test/net_test.js ep128emu_roms-2.0.11.bin game.cas [screenshot folder]
// The server (tvc.homeserver.hu) is played by this test: every program is game.cas.
'use strict';
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const root = path.join(__dirname, '..');
const [roms, game, shots] = process.argv.slice(2);
const HOST = 'https://appassets.androidplatform.net';
const MIME = { html: 'text/html', js: 'text/javascript', css: 'text/css', wasm: 'application/wasm', json: 'application/json', svg: 'image/svg+xml', png: 'image/png' };
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const APP = path.join(root, 'app/src/main/assets/web/app'), JAVA = path.join(root, 'app/src/main/java/io/github/kks2003/ep128web');

// every text used is in the table, and every row has the four languages
function texts() {
  const w = {};
  new Function('window', 'localStorage', fs.readFileSync(path.join(APP, 'strings.js'), 'utf8'))(w, { getItem: () => null });
  const rows = new Map(w.EP_APP_STRINGS.map((r) => [r[0], r]));
  const used = new Set();
  for (const f of ['app.js', 'mapper.js', 'picker.js']) {
    const s = fs.readFileSync(path.join(APP, f), 'utf8');
    for (const m of s.matchAll(/\b[TF]\('((?:[^'\\]|\\.)*)'/g)) used.add(m[1]);
  }
  for (const f of fs.readdirSync(JAVA)) for (const m of fs.readFileSync(path.join(JAVA, f), 'utf8').matchAll(/Texts\.t\("([^"]*)"\)/g)) used.add(m[1]);
  const none = [...used].filter((t) => !rows.has(t));
  const holes = (t) => (t.match(/\{\d\}|%[sd]/g) || []).sort().join();
  const bad = w.EP_APP_STRINGS.filter((r) => r.length !== 4 || r.some((t) => !t || holes(t) !== holes(r[0])));
  ok(!none.length && !bad.length && used.size > 80, used.size + ' texts used, not in the table: ' + JSON.stringify(none) + ', bad rows: ' + JSON.stringify(bad));
}

(async () => {
  texts();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'net'));
  fs.copyFileSync(game, path.join(dir, 'game.cas'));
  execFileSync('python3', ['-c', 'import sys,zipfile; zipfile.ZipFile(sys.argv[1],"w",zipfile.ZIP_DEFLATED).write(sys.argv[2],"game.cas")', path.join(dir, 'g.zip'), path.join(dir, 'game.cas')]);
  const zip = fs.readFileSync(path.join(dir, 'g.zip'));
  fs.rmSync(dir, { recursive: true });

  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await b.newPage({ viewport: { width: 640, height: 480 }, deviceScaleFactor: 2, locale: 'en-US' });
  const errors = [], outside = [], asked = [];
  let net = false;
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (/no such text|not in the catalogue/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => {
    window.calls = [];
    // what Android 13's own WebView (101) does not have
    AbortSignal.timeout = undefined;
    for (const n of ['CompressionStream', 'DecompressionStream']) {
      const C = window[n];
      window[n] = class extends C { constructor(f) { if (f === 'deflate-raw') throw new TypeError('Unsupported compression format'); super(f); } };
    }
    window.Android = { info: () => '{}', menu: () => calls.push('menu'), exit: () => calls.push('exit'), pickFolder: () => {},
      texts: (l, t) => { window.sent = [l, JSON.parse(t)]; }, save: () => true,
      scan: () => setTimeout(() => window.epApp.library({ folder: 'TVC', files: [['ep128emu_roms.bin', '', '0', 555907], ['Alma.cas', '', '1', 9]] }), 50) };
  });
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.hostname === 'tvc.homeserver.hu') {
      asked.push(u.href);
      if (!net) return r.abort();
      if (u.pathname === '/dl.php') return u.searchParams.get('file').includes('roms') || net === 404 ? r.fulfill({ body: '', headers: { 'Access-Control-Allow-Origin': '*' } })
        : r.fulfill({ body: zip, contentType: 'application/zip', headers: { 'Access-Control-Allow-Origin': '*' } });
      return r.fulfill({ body: '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240" fill="#36c"/></svg>', contentType: 'image/svg+xml' });
    }
    if (u.origin !== HOST) { outside.push(u.href); return r.abort(); }
    const m = /^\/__library\/(\d+)$/.exec(u.pathname);
    const f = m ? [roms, game][m[1]] : ['app/src/main/assets/web', 'webroot/web'].map((d) => path.join(root, d, u.pathname)).find((x) => fs.existsSync(x));
    if (!f) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: MIME[f.split('.').pop()] || 'application/octet-stream' });
  });
  const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, n + '.png') }); };
  const tap = (n) => page.evaluate((n) => { epApp.key(n, true, 0, 0, 't'); epApp.key(n, false, 0, 0, 't'); }, n);
  const row = () => page.evaluate(() => (document.querySelector('#app-picker .cur .name') || {}).textContent);
  const text = (s) => page.evaluate((s) => (document.querySelector(s) || {}).textContent, s);
  const toast = async (re) => page.waitForFunction((r) => new RegExp(r).test(document.getElementById('app-toast')?.textContent), re, { timeout: 8000 }).then(() => true, () => false);
  const closed = () => page.waitForFunction(() => !document.getElementById('app-picker'), null, { timeout: 8000 }).then(() => true, () => false);
  const downloads = () => asked.filter((x) => x.includes('dl.php') && !x.includes('roms')).length;
  const runs = () => page.waitForFunction(() => ep.state().type === 'tvc' && /load|NONOGRAM|found/i.test(ep.screenText()) || !ep.screenText().includes('BASIC'), null, { timeout: 30000 }).then(() => true, () => false);

  await page.goto(HOST + '/index.html');
  await page.waitForFunction(() => window.ep && ep.state().ready && ep.state().paused, null, { timeout: 40000 });
  ok(/All/.test(await text('#app-picker .head')) && await page.evaluate(() => sent[0] === 'en' && sent[1]['Kilépés'] === 'Exit'), 'first start on an English system: ' + await text('#app-picker .head'));
  await page.reload();
  await page.waitForFunction(() => window.ep && ep.state().ready && ep.state().paused, null, { timeout: 40000 });
  ok(await page.evaluate(() => I18N.lang) === 'en', 'English after a restart too');
  // app/old.js against zlib: every kind of block
  const zlib = require('zlib'), samples = [Buffer.alloc(0), Buffer.from('a'), Buffer.alloc(300000, 'abc'), require('crypto').randomBytes(70000), fs.readFileSync(game), fs.readFileSync(roms).subarray(0, 400000), fs.readFileSync(__filename)];
  let same = 0;
  for (const s of samples) for (const o of [{ level: 0 }, { level: 1 }, { level: 9 }, { strategy: zlib.constants.Z_FIXED }, { strategy: zlib.constants.Z_HUFFMAN_ONLY }]) {
    const got = await page.evaluate(async (t) => {
      const run = async (b, S) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new S('deflate-raw'))).arrayBuffer());
      const b = await run(await (await fetch('data:;base64,' + t)).arrayBuffer(), DecompressionStream);
      const again = await run(await run(b, CompressionStream), DecompressionStream);
      const hex = async (x) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', x))].map((v) => v.toString(16).padStart(2, '0')).join('');
      return [await hex(b), await hex(again)].join();
    }, zlib.deflateRawSync(s, o).toString('base64'));
    const h = require('crypto').createHash('sha256').update(s).digest('hex');
    if (got === h + ',' + h) same++;
  }
  ok(same === samples.length * 5, 'zip data on an old WebView: ' + same + ' / ' + samples.length * 5);
  await tap('BUTTON_L1');
  await page.waitForFunction(() => document.querySelectorAll('#app-picker .row').length > 1000);
  const n = await page.locator('#app-picker .row').count();
  ok(n > 1400, 'Online tab: ' + n + ' programs, first: ' + await row());
  await tap('BUTTON_Y');
  ok(await page.locator('#app-picker .row').count() < n && /Games/.test(await text('#app-picker .foot')), 'Y: only the games: ' + await page.locator('#app-picker .row').count());
  await tap('BUTTON_R2'); await tap('BUTTON_R2'); await tap('DPAD_DOWN');
  const name = await row();
  // no network, then a missing file: the list stays
  await tap('BUTTON_A');
  ok(await toast('Is there a network') && await page.$('#app-picker'), 'no network: ' + await text('#app-toast'));
  net = 404; await tap('BUTTON_A');
  ok(await toast('does not have') && await page.$('#app-picker'), 'not on the server: ' + await text('#app-toast'));
  net = true;
  await tap('DPAD_DOWN'); await tap('DPAD_UP'); await page.waitForTimeout(700);
  ok(await page.evaluate(() => { const i = document.querySelector('.side img'); return !!i && i.naturalWidth > 0; }), 'picture of ' + name);
  await shot('net-1-list');
  const d0 = downloads();
  await tap('BUTTON_X'); await tap('BUTTON_A');
  ok(await closed() && await runs() && downloads() === d0 + 1, name + ' downloaded and started, requests: ' + (downloads() - d0));
  await page.waitForTimeout(6000); await shot('net-2-game');
  // without a network from the cache; recent and favourite
  net = false;
  await page.evaluate(() => epApp.action('picker'));
  await tap('BUTTON_X'); await tap('BUTTON_X');
  await tap('BUTTON_R1');                      // goes round: all
  await tap('BUTTON_R1'); ok(await row() === name, 'among the favourites: ' + await row());
  await tap('BUTTON_R1'); ok(await row() === name, 'among the recent ones: ' + await row());
  await page.waitForTimeout(200); await shot('net-3-recent');
  const d1 = downloads();
  await tap('BUTTON_A');
  ok(await closed() && downloads() === d1, 'started again without a network, from the kept file');
  await page.waitForTimeout(3000);
  // two titles with the same words: the right one is started
  net = true;
  const twice = await page.evaluate(async () => {
    const all = await (await fetch('catalog/programs.json')).json();
    const hay = (x) => `${x.title} ${x.description || ''} ${x.type}`.toLowerCase();
    return all.filter((x) => all.some((y) => y !== x && hay(y).includes(x.title.toLowerCase()) && all.indexOf(y) < all.indexOf(x))).length;
  });
  ok(twice > 10, twice + ' titles are found in others too');
  // the language: the running game goes on
  await page.evaluate(() => { window.mark = 1; ep.type(''); });
  await page.evaluate(() => epApp.language('uk'));
  await page.waitForFunction(() => !window.mark && window.ep && ep.state().ready && !document.getElementById('app-picker'), null, { timeout: 20000 }).catch(() => {});
  await page.waitForTimeout(3000); await shot('net-4-after-language');
  ok(await page.evaluate(() => I18N.lang === 'uk' && sent[1]['Kilépés'] === 'Вихід') && !(await page.$('#app-picker')) && await runs() && !(await page.evaluate(() => ep.state().paused)), 'Ukrainian, the game goes on');
  await page.evaluate(() => epApp.action('map')); await shot('net-5-map-uk');
  ok(/Ця гра/.test(await text('#app-map .head')), "the game's button map: " + await text('#app-map .head'));
  await tap('BUTTON_A'); await shot('net-6-choose-uk'); await tap('BUTTON_B'); await tap('BUTTON_B');
  await page.evaluate(() => epApp.action('picker'));
  await page.evaluate(() => { window.mark = 1; epApp.language('hu'); });
  await page.waitForFunction(() => !window.mark && window.ep && ep.state().ready && document.querySelector('#app-picker .row'), null, { timeout: 20000 }).catch(() => {});
  ok(/Mind/.test(await text('#app-picker .head')) && /Vissza a játékhoz/.test(await text('#app-picker .foot')), 'Hungarian, from the list: the list again: ' + await text('#app-picker .foot'));
  await page.waitForTimeout(500);
  ok(await page.evaluate(() => ep.state().paused), 'the game waits behind it');
  // an Enterprise was chosen before: TVC programs need a TVC
  await tap('BUTTON_B');
  await page.evaluate(() => { const m = document.getElementById('machine'); m.value = [...m.options].find((o) => o.parentElement.label === 'Enterprise').value; m.dispatchEvent(new Event('change')); });
  await page.waitForTimeout(500);
  const was = await page.evaluate(() => ep.state().type);
  await page.evaluate(() => epApp.action('picker')); await tap('BUTTON_L1');
  await tap('BUTTON_A'); await closed(); await page.waitForTimeout(1500);
  ok(was !== 'tvc' && await page.evaluate(() => ep.state().type) === 'tvc', 'from the ' + was + ' to the TVC');
  await page.evaluate(() => { localStorage.removeItem('ep128web.lang'); });
  await page.reload(); await page.waitForFunction(() => window.I18N && window.ep);
  ok(await page.evaluate(() => I18N.lang) === 'hu', 'used before without a chosen language: Hungarian');
  ok(errors.length === 0, 'no errors ' + errors);
  console.log('other hosts (blocked): ' + [...new Set(outside)].join(' '));
  await b.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
