// The Google Play listing's 512 x 512 icon: the SwapUnits logo (../public/swapunits-logo.svg,
// lucide's refresh-cw) in the primary blue on white, the same as the launcher icon in the APK
// (android/app/src/main/res/drawable/ic_launcher_foreground.xml). Run: node scripts/store-icon.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const glyph =
  'M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5';
// Play crops the icon to a rounded square itself; the glyph fills the middle 60 %.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#FFFFFF"/>
  <g transform="translate(256 256) scale(14) translate(-12 -12)" fill="none" stroke="#2563EB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="${glyph}"/>
  </g>
</svg>`;

await sharp(Buffer.from(svg)).png().toFile(path.join(appDir, 'store/icon-512.png'));
console.log('store/icon-512.png');
