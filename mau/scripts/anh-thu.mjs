import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
const GOC = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const frames = process.argv.slice(2).map(Number);
const serveUrl = await bundle({ entryPoint: path.join(GOC, 'src/index.ts'), publicDir: path.join(GOC, 'public') });
const composition = await selectComposition({ serveUrl, id: 'Video', inputProps: { lop: 'tat-ca' } });
for (const f of frames) {
  await renderStill({ composition, serveUrl, frame: f, output: path.join(GOC, `out/thu/f${String(f).padStart(4,'0')}.jpg`), imageFormat: 'jpeg', jpegQuality: 85, scale: 0.5, inputProps: { lop: 'tat-ca' } });
}
console.log('xong');
fs.rmSync(serveUrl, { recursive: true, force: true });
