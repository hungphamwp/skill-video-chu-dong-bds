import { chromium } from 'playwright';
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
await p.goto('file://' + process.cwd() + '/index.html'); await p.waitForTimeout(800);
await p.screenshot({ path: process.argv[2] }); await b.close();
