// Renders the blurred data centre behind the app to public/art/wallpaper*.webp.
// node apps/web/scripts/art/render-wallpaper.mjs   (needs: npx esbuild, playwright, sharp)
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const sharp = require('sharp');
const esbuild = require('esbuild');

const root = resolve(import.meta.dirname, '../..');
const out = resolve(root, 'public/art');
mkdirSync(out, { recursive: true });
const bundle = await esbuild.build({ entryPoints: [resolve(root, 'scripts/art/wallpaper-entry.ts')], bundle: true, write: false, format: 'iife' });
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setContent('<body></body>');
await page.addScriptTag({ content: bundle.outputFiles[0].text });
for (const [file, light] of [['wallpaper', false], ['wallpaper-light', true]]) {
  const url = await page.evaluate((l) => window.wallpaper(l), light);
  await sharp(Buffer.from(url.split(',')[1], 'base64')).blur(13).webp({ quality: 70 }).toFile(resolve(out, `${file}.webp`));
}
await browser.close();
