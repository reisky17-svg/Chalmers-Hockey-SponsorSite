// Renderar hjälmen till en bildruta var femte grad (0–110°) i out/.
// Kör: se LÄS MIG.md
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const SIZE = 1300;
  const out = path.join(__dirname, 'out');
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 800, height: 800 } });
  p.on('pageerror', e => console.log('Fel:', e.message));
  await p.goto('http://localhost:8124/render.html?size=' + SIZE);
  await p.waitForFunction('window.ready', null, { timeout: 120000 });
  for (let a = 0; a <= 110; a += 5) {
    const d = await p.evaluate(a => window.renderAt(a), a);
    fs.writeFileSync(path.join(out, String(a).padStart(3, '0') + '.png'), Buffer.from(d.split(',')[1], 'base64'));
  }
  // Kamera och märkenas hörn: klistras in i kit-zones.js (VP, CAM, MARKS) om modellen ändras
  const info = await p.evaluate(() => ({
    cam: window.camInfo(),
    marks: { panna: window.markAt(0, 16, 0.2, 0.125, 0.012), hoger: window.markAt(92, 25, 0.37, 0.125, 0.012), vanster: window.markAt(-92, 25, 0.37, 0.125, 0.012) },
  }));
  fs.writeFileSync(path.join(out, 'info.json'), JSON.stringify(info, null, 1));
  await b.close();
})();
