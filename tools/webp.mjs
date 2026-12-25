// Лёгкие копии фото: node tools/webp.mjs (нужен ffmpeg в PATH). Запускать после добавления новых фото, потом — сборку.
// Берёт фото, на которые есть ссылки в src/*.js, и делает WebP шириной 480, 960 и полного размера (до 1600)
// в assets/img/webp/. Список копий — src/webp-data.js; для фото без копий страницы показывают оригинал.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const run = promisify(execFile);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'assets/img/uploads'), to = join(root, 'assets/img/webp');
const src = (await Promise.all((await readdir(join(root, 'src'))).filter(f => f.endsWith('.js') && f !== 'webp-data.js').map(f => readFile(join(root, 'src', f), 'utf8')))).join('\n');
const files = (await readdir(from, { recursive: true })).map(f => f.replaceAll('\\', '/')).filter(f => /\.(jpe?g|png)$/i.test(f));
// часть путей в data.js собирается из папки и имени файла, поэтому сверяем по имени
const used = files.filter(f => src.includes(f.split('/').pop())).sort();
const data = {};
async function one(f) {
  const { stdout } = await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width', '-of', 'csv=p=0', join(from, f)]);
  const full = Math.min(parseInt(stdout, 10), 1600);
  const widths = [...new Set([480, 960].filter(w => w < full * 0.85).concat(full))];
  for (const w of widths) {
    const out = join(to, f.replace(/\.\w+$/, `-${w}.webp`));
    if (existsSync(out) && (await stat(out)).mtimeMs >= (await stat(join(from, f))).mtimeMs) continue;
    await mkdir(dirname(out), { recursive: true });
    await run('ffmpeg', ['-v', 'error', '-y', '-i', join(from, f), '-map_metadata', '-1', '-vf', `scale=${w}:-2`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', '76', '-compression_level', '5', out]);
  }
  data[f] = widths;
}
const queue = [...used];
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await one(queue.shift()); }));
await writeFile(join(root, 'src/webp-data.js'), `// Создаёт tools/webp.mjs, руками не править: фото → ширины WebP-копий\nexport const WEBP = ${JSON.stringify(Object.fromEntries(Object.entries(data).sort()), null, 1)};\n`);
console.log(`Фото: ${used.length} из ${files.length}`, relative(root, to));
