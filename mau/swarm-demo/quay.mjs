// Quay swarm-cursors dựng lại trang trình chỉnh sửa: node quay.mjs <thư mục khung>
import { chromium } from 'playwright';
import fs from 'node:fs';
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const SWARM = process.env.HOME + '/websites/swarm-cursors/swarm-rebuild/swarm.js';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto('file://' + process.cwd() + '/index.html'); await p.waitForTimeout(1000);
await p.mouse.move(1900, 30);
const cdp = await p.context().newCDPSession(p);
const khung = []; let n = 0;
cdp.on('Page.screencastFrame', async (f) => {
  const ten = `${OUT}/f${String(n++).padStart(5, '0')}.jpg`;
  fs.writeFileSync(ten, Buffer.from(f.data, 'base64'));
  khung.push([ten, f.metadata.timestamp]);
  try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch {}
});
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 90, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
const moc = {}; const t0 = Date.now(); const ghi = (k) => (moc[k] = (Date.now() - t0) / 1000);
await p.waitForTimeout(1500); ghi('batDau');
await p.addScriptTag({ path: SWARM });
await p.waitForTimeout(800);
await p.evaluate(() => { const r = window.__swarmRebuild.app.view.root; r.querySelector('[data-a="hide"]').click(); });
// chờ dựng xong (nút Go live hiện)
const han = Date.now() + 300000;
while (Date.now() < han) {
  const xong = await p.evaluate(() => { const a = window.__swarmRebuild.app; const b = a && a.view.root.querySelector('[data-a="live"]'); return !!b && !b.hidden; });
  if (xong) break; await p.waitForTimeout(500);
}
ghi('dungXong');
await p.mouse.move(1040, 330, { steps: 25 }); await p.waitForTimeout(2500);
await p.evaluate(() => window.__swarmRebuild.app.view.root.querySelector('[data-a="live"]').click());
await p.waitForTimeout(1800); ghi('hienThat');
const r = await p.evaluate(() => { const e = document.getElementById('xem').getBoundingClientRect(); return { x: e.x, y: e.y, w: e.width, h: e.height }; });
await p.waitForTimeout(500);
await cdp.send('Page.stopScreencast'); await b.close();
fs.writeFileSync(OUT + '/khung.json', JSON.stringify({ khung, moc, xem: r }));
console.log('khung', khung.length, JSON.stringify(moc), JSON.stringify(r));
