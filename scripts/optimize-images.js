// 將 src/assets/material 的原始 PNG 轉成網頁用的 WebP，輸出到 src/assets/optimized。
// 新增或更換素材後執行：npm run images
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const materialDir = path.join(__dirname, '../src/assets/material');
const outputDir = path.join(__dirname, '../src/assets/optimized');

// 課程圖會被裁成正方形顯示，所以限制的是短邊長度
const COURSE_SHORT_SIDE = 720;

const ILLUSTRATION_WIDTHS = {
  'img_home-about-bg-lg': 2400,
  'img_home-review-bg-lg': 2400,
  'img_home-banner-1-lg': 1000,
  'img_home-recommand-lg': 800,
};
const THEME_ICON_WIDTH = 160;

const listPng = (dir) =>
  fs.readdirSync(dir).filter((file) => file.endsWith('.png')).map((file) => path.join(dir, file));

async function convert(source, target, resize) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  await sharp(source)
    .resize({ ...resize, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(target);
  return [fs.statSync(source).size, fs.statSync(target).size];
}

const jobs = [];

const courseRoot = path.join(materialDir, 'img_recraft');
for (const folder of fs.readdirSync(courseRoot)) {
  for (const source of listPng(path.join(courseRoot, folder))) {
    const name = path.basename(source, '.png').trim().replace(/^img-/, '');
    jobs.push(
      convert(source, path.join(outputDir, 'courses', `${name}.webp`), {
        width: COURSE_SHORT_SIDE,
        height: COURSE_SHORT_SIDE,
        fit: 'outside',
      })
    );
  }
}

for (const source of listPng(path.join(materialDir, 'img_illustration'))) {
  const name = path.basename(source, '.png');
  const width = name.startsWith('img_course-') ? THEME_ICON_WIDTH : ILLUSTRATION_WIDTHS[name];
  if (!width) continue;
  jobs.push(convert(source, path.join(outputDir, 'illustration', `${name}.webp`), { width }));
}

const sizes = await Promise.all(jobs);
const toMb = (index) => (sizes.reduce((sum, size) => sum + size[index], 0) / 1024 / 1024).toFixed(1);
console.log(`Optimized ${sizes.length} images: ${toMb(0)} MB → ${toMb(1)} MB`);
