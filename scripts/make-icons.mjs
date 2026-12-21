/**
 * Generates every Dice icon from one vector source:
 *  - public/favicon.svg + PWA PNGs (192, 512, maskable, apple-touch)
 *  - build/icon.png (1024) for Electron / Linux
 *  - build/icons/icon.ico (Windows)
 *  - build/icons/icon.icns (macOS, PNG-based ICNS container)
 *  - build/icons/png/<size>x<size>.png (Linux)
 *
 * Run with: npm run icons
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const iconSvg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffd25f"/>
      <stop offset="1" stop-color="#ffc53d"/>
    </linearGradient>
    <linearGradient id="tile" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#24306a"/>
      <stop offset="1" stop-color="#121938"/>
    </linearGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <circle cx="870" cy="150" r="210" fill="#ffe29a" opacity="0.55"/>
  <circle cx="140" cy="890" r="240" fill="#ffb52e" opacity="0.5"/>
  <g transform="rotate(-5 512 512)">
    <rect x="172" y="188" width="680" height="696" rx="172" fill="#b57b08" opacity="0.55"/>
    <rect x="160" y="150" width="704" height="704" rx="176" fill="url(#tile)"/>
    <rect x="196" y="186" width="632" height="632" rx="148" fill="none" stroke="#fff8e7" stroke-opacity="0.16" stroke-width="10" stroke-dasharray="10 34" stroke-linecap="round"/>
    <circle cx="364" cy="372" r="76" fill="#fff8e7"/>
    <circle cx="660" cy="372" r="76" fill="#fff8e7"/>
    <circle cx="364" cy="632" r="76" fill="#fff8e7"/>
    <rect x="578" y="552" width="166" height="166" rx="48" fill="#ff5a36" transform="rotate(11 661 635)"/>
    <rect x="600" y="574" width="122" height="122" rx="33" fill="none" stroke="#fff8e7" stroke-opacity="0.32" stroke-width="7" transform="rotate(11 661 635)"/>
  </g>
</svg>`;

const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="15" fill="#ffc53d"/>
  <rect x="9" y="8" width="46" height="48" rx="13" fill="#172044"/>
  <circle cx="23" cy="23" r="5" fill="#fff8e7"/>
  <circle cx="41" cy="23" r="5" fill="#fff8e7"/>
  <circle cx="23" cy="41" r="5" fill="#fff8e7"/>
  <rect x="36" y="36" width="11" height="11" rx="3.5" fill="#ff5a36" transform="rotate(11 41.5 41.5)"/>
</svg>`;

const pngAt = (size) => sharp(Buffer.from(iconSvg)).resize(size, size).png({ compressionLevel: 9 }).toBuffer();

function buildIco(entries) {
  // entries: [{ size, png }], PNG-compressed ICO (supported since Windows Vista).
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);
  const directory = Buffer.alloc(16 * entries.length);
  let offset = 6 + directory.length;
  entries.forEach(({ size, png }, index) => {
    const base = index * 16;
    directory.writeUInt8(size >= 256 ? 0 : size, base);
    directory.writeUInt8(size >= 256 ? 0 : size, base + 1);
    directory.writeUInt8(0, base + 2);
    directory.writeUInt8(0, base + 3);
    directory.writeUInt16LE(1, base + 4);
    directory.writeUInt16LE(32, base + 6);
    directory.writeUInt32LE(png.length, base + 8);
    directory.writeUInt32LE(offset, base + 12);
    offset += png.length;
  });
  return Buffer.concat([header, directory, ...entries.map((entry) => entry.png)]);
}

function buildIcns(entries) {
  // entries: [{ type: 'ic10', png }]. Modern PNG-based ICNS chunks.
  const chunks = entries.map(({ type, png }) => {
    const header = Buffer.alloc(8);
    header.write(type, 0, 4, 'ascii');
    header.writeUInt32BE(png.length + 8, 4);
    return Buffer.concat([header, png]);
  });
  const body = Buffer.concat(chunks);
  const header = Buffer.alloc(8);
  header.write('icns', 0, 4, 'ascii');
  header.writeUInt32BE(body.length + 8, 4);
  return Buffer.concat([header, body]);
}

async function main() {
  await mkdir(path.join(root, 'public'), { recursive: true });
  await mkdir(path.join(root, 'build', 'icons', 'png'), { recursive: true });

  await writeFile(path.join(root, 'public', 'favicon.svg'), `${faviconSvg}\n`, 'utf8');

  const sizes = [16, 32, 48, 64, 128, 192, 256, 512, 1024];
  const pngs = new Map();
  for (const size of sizes) {
    pngs.set(size, await pngAt(size));
  }

  await writeFile(path.join(root, 'public', 'pwa-192.png'), pngs.get(192));
  await writeFile(path.join(root, 'public', 'pwa-512.png'), pngs.get(512));
  await writeFile(path.join(root, 'public', 'pwa-maskable-512.png'), pngs.get(512));
  await writeFile(path.join(root, 'public', 'apple-touch-icon.png'), pngs.get(192));
  await writeFile(path.join(root, 'build', 'icon.png'), pngs.get(1024));

  for (const size of [16, 32, 48, 64, 128, 256, 512, 1024]) {
    await writeFile(path.join(root, 'build', 'icons', 'png', `${size}x${size}.png`), pngs.get(size));
  }

  const icoEntries = [16, 32, 48, 64, 128, 256].map((size) => ({ size, png: pngs.get(size) }));
  await writeFile(path.join(root, 'build', 'icons', 'icon.ico'), buildIco(icoEntries));

  const icnsEntries = [
    ['icp4', 16],
    ['icp5', 32],
    ['icp6', 64],
    ['ic07', 128],
    ['ic08', 256],
    ['ic09', 512],
    ['ic10', 1024],
  ].map(([type, size]) => ({ type, png: pngs.get(size) }));
  await writeFile(path.join(root, 'build', 'icons', 'icon.icns'), buildIcns(icnsEntries));

  console.log('Dice icons written to public/ and build/icons/.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
