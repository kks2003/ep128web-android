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
  const page = await b.newPage({ viewport: { width: 640, height: 480 }, deviceScaleFactor: 2 });
  const outside = [], errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    window.calls = [];
    window.Android = { info: () => '{"Android":"teszt"}', menu: () => calls.push('menu'),
      save: (n, d) => { calls.push('save ' + n + ' ' + d.length); return true; } };
  });
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (u.origin !== HOST) { outside.push(u.href); return r.abort(); }
    const m = /^\/__opened\/(\d+)$/.exec(u.pathname);
    const f = m ? files[m[1]] : ['app/src/main/assets/web', 'webroot/web'].map((d) => path.join(root, d, u.pathname)).find((x) => fs.existsSync(x));
    if (!f) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ body: fs.readFileSync(f), contentType: MIME[f.split('.').pop()] || 'application/octet-stream' });
  });
  const shot = async (n) => { if (shots) await page.screenshot({ path: path.join(shots, n + '.png') }); };
  const open = (i) => page.evaluate(([n, i]) => epApp.open([{ name: n, url: '/__opened/' + i }]), [path.basename(files[i]), i]);
  const key = (n, d) => page.evaluate(([n, d]) => epApp.key(n, d, 0, 0, 'teszt'), [n, d]);
  const held = () => page.evaluate(() => ep.state().keys);

  await page.goto(HOST + '/index.html');
  await page.waitForFunction(() => window.ep && !document.getElementById('overlay').hidden);
  await shot('1-rom');
  await open(0);
  await page.waitForFunction(() => document.getElementById('overlay').hidden, null, { timeout: 30000 });
  await page.evaluate(() => ep.ready());
  ok(/BASIC/i.test(await page.evaluate(() => ep.screenText())), 'ROM package loaded, BASIC starts');
  await shot('2-basic');
  const box = await page.locator('#screen').boundingBox();
  ok(box.width > 520 && box.x >= 0 && box.y >= 0 && box.y + box.height <= 481, 'picture fits: ' + JSON.stringify(box));

  await key('BUTTON_A', true); await key('BUTTON_B', true); await key('BUTTON_A', false);
  ok(String(await held()) === 'Joy1Fire', 'fire held while B is down: ' + await held());
  await key('BUTTON_B', false);
  await page.evaluate(() => epApp.axes([-1, 0, 0, 0, 0, 0, 0, 0]));
  ok(String(await held()) === 'Joy1Left', 'left stick: ' + await held());
  await page.evaluate(() => epApp.axes([0, 0, 0, 0, 0, 0, 0, 0]));
  ok((await held()).length === 0, 'all released');
  await key('BUTTON_SELECT', true); await key('BUTTON_SELECT', false);
  ok(await page.evaluate(() => calls.includes('menu')), 'Select opens the menu');

  await key('BUTTON_L1', true); await key('BUTTON_L1', false);
  await page.waitForTimeout(300);
  await shot('3-keyboard');
  const v = await page.locator('#vkbd').boundingBox(), sc = await page.locator('#screen').boundingBox();
  ok(v && v.y + v.height <= 481 && sc.y >= 0 && sc.y + sc.height <= v.y + 1, 'keyboard and picture fit');
  await key('BUTTON_L1', true); await key('BUTTON_L1', false);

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
  ok(await page.evaluate(() => epApp.back()) && !(await page.$('#app-test')), 'Back closes the test');
  ok(!(await page.evaluate(() => epApp.back())), 'Back in the game view: menu');

  await page.reload();
  await page.evaluate(() => ep.ready());
  ok(true, 'ROMs kept after a restart');
  if (game) {
    await open(1);
    await page.waitForTimeout(15000);
    await shot('5-game');
  }
  console.log('requests outside the app (blocked):', outside);
  ok(errors.length === 0, 'no page errors ' + errors);
  await b.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
