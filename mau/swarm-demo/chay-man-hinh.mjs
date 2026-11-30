// Mở Chrome toàn màn hình trên mini, chạy con trỏ AI dựng trang HPB Studio để quay màn hình.
// node chay-man-hinh.mjs   — tự chạy lặp liên tục (đứng 5 giây → con trỏ dựng → phát video 16 giây → lặp). Cmd+Q để thoát
import { chromium } from 'playwright';
const SWARM = process.env.HOME + '/websites/swarm-cursors/swarm-rebuild/swarm.js';
const b = await chromium.launch({ channel: 'chrome', headless: false,
  args: ['--kiosk', '--window-position=0,0', '--window-size=1920,1080', '--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', '--disable-infobars'],
  ignoreDefaultArgs: ['--enable-automation'] });
const ctx = await b.newContext({ viewport: null });
const p = ctx.pages()[0] || await ctx.newPage();
const cdp = await ctx.newCDPSession(p);
const { windowId } = await cdp.send('Browser.getWindowForTarget');
await p.goto('file://' + process.cwd() + '/index.html');
await cdp.send('Browser.setWindowBounds', { windowId, bounds: { windowState: 'fullscreen' } });
await p.bringToFront();
console.log('pid', b.process ? '' : '', 'san sang');
const chay = async () => {
  await p.goto('file://' + process.cwd() + '/index.html');
  await p.evaluate(() => { window.__lai = false; addEventListener('keydown', (e) => { if (e.key === 'r' || e.key === 'R' || e.key === ' ') window.__lai = true; }); });
  await p.waitForTimeout(5000);   // 5 giây đứng yên để bắt đầu quay
  await p.addScriptTag({ path: SWARM });
  await p.waitForTimeout(800);
  await p.evaluate(() => window.__swarmRebuild.app.view.root.querySelector('[data-a="hide"]').click());
  for (let i = 0; i < 600; i++) {
    const xong = await p.evaluate(() => { const a = window.__swarmRebuild.app; const b = a && a.view.root.querySelector('[data-a="live"]'); return !!b && !b.hidden; });
    if (xong) break; await p.waitForTimeout(500);
  }
  await p.waitForTimeout(2500);
  await p.evaluate(() => window.__swarmRebuild.app.view.root.querySelector('[data-a="live"]').click());
  await p.waitForTimeout(1500);
  // phát bản video BĐS trong ô xem trước, có tiếng
  await p.evaluate(() => { const im = document.getElementById('xem'); const v = document.createElement('video');
    v.src = 'a/final.mp4'; v.autoplay = true; v.playsInline = true; v.style.cssText = im.style.cssText; v.className = im.className;
    v.style.height = '440px'; v.style.borderRadius = '6px'; im.replaceWith(v); v.play(); });
};
// tự chạy lặp liên tục: dựng xong → phát video 16 giây → làm lại
while (true) {
  try { await chay(); await p.waitForTimeout(16000); } catch { break; }
}
await b.close().catch(() => {});
