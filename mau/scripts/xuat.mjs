// Xuất video + từng lớp cho HPB Studio.
//   node scripts/xuat.mjs            → out/video.mp4 (bản hoàn chỉnh) + out/nen.mp4 + out/lop/chu-XX.mov (ProRes 4444 trong suốt)
//   node scripts/xuat.mjs video      → chỉ bản hoàn chỉnh
//   node scripts/xuat.mjs lop 3 5    → chỉ xuất lại lớp chữ số 3 và 5
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';

const GOC = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const kb = JSON.parse(fs.readFileSync(path.join(GOC, 'src/kich-ban.json'), 'utf8'));
const [, , viec = 'tat-ca', ...so] = process.argv;
fs.mkdirSync(path.join(GOC, 'out/lop'), { recursive: true });

const serveUrl = await bundle({ entryPoint: path.join(GOC, 'src/index.ts'), publicDir: path.join(GOC, 'public') });
// dọn bản đóng gói tạm (chứa cả video nguồn, ~100MB) khi xong hoặc bị dừng
const don = () => { try { fs.rmSync(serveUrl, { recursive: true, force: true }); } catch {} };
process.on('exit', don); process.on('SIGTERM', () => process.exit(1)); process.on('SIGINT', () => process.exit(1));
const chay = async (id, inputProps, outputLocation, opt = {}) => {
  const composition = await selectComposition({ serveUrl, id, inputProps });
  const t = Date.now();
  await renderMedia({ composition, serveUrl, inputProps, outputLocation, concurrency: 3, ...opt });
  console.log(`✓ ${path.relative(GOC, outputLocation)} (${((Date.now() - t) / 1000).toFixed(0)}s)`);
};
const trongSuot = { codec: 'prores', proResProfile: '4444', pixelFormat: 'yuva444p10le', imageFormat: 'png' };

if (viec === 'tat-ca' || viec === 'video') {
  await chay('Video', { lop: 'tat-ca' }, path.join(GOC, 'out/video.mp4'), { codec: 'h264', crf: 18, audioBitrate: '192k' });
}
if (viec === 'tat-ca' || viec === 'nen') {
  await chay('Video', { lop: 'nen' }, path.join(GOC, 'out/nen.mp4'), { codec: 'h264', crf: 16, muted: true });
}
if (viec === 'tat-ca' || viec === 'lop') {
  const ds = so.length ? so.map(Number) : kb.chu.map((_, i) => i);
  for (const i of ds) {
    const c = kb.chu[i];
    const ra = path.join(GOC, `out/lop/chu-${String(i).padStart(2, '0')}-${c.kieu}.mov`);
    if (!so.length && fs.existsSync(ra)) continue; // đã có thì bỏ qua (xuất tiếp được khi bị ngắt)
    await chay('LopChu', { lop: 'chu', chiMuc: i }, path.join(GOC, `out/lop/chu-${String(i).padStart(2, '0')}-${c.kieu}.mov`), trongSuot);
  }
}
