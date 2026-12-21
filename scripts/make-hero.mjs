// Generates the original README hero artwork and the GitHub social preview
// from one vector composition. Output:
//   docs/hero.jpg            (1280 x 640, used at the top of README.md)
//   docs/social-preview.png  (1280 x 640, upload in GitHub repo Settings → Social preview)
// Run with: npm run hero
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'docs');
await mkdir(outDir, { recursive: true });

const C = {
  paper: '#fff8e7',
  card: '#fffdf8',
  ink: '#172044',
  inkSoft: '#4b5474',
  inkFaint: '#7a819a',
  coral: '#ff5a36',
  coralShade: '#d93b19',
  coralSoft: '#ffe4db',
  coralInk: '#9c2c12',
  sun: '#ffc53d',
  sunShade: '#e6a514',
  sunSoft: '#fff1c9',
  sunInk: '#7a5100',
  cobalt: '#4f7cff',
  cobaltShade: '#2d59d9',
  cobaltSoft: '#dde7ff',
  cobaltInk: '#1b3fa8',
};

const FONT = "Liberation Sans, Arial, Helvetica, sans-serif";

/** A die glyph, centred on (cx, cy), drawn at `size` pixels. */
function glyph(cx, cy, size, sides, accent, shade, on, face, faceSize) {
  const s = size / 160;
  const tx = (cx - 80 * s).toFixed(1);
  const ty = (cy - 80 * s).toFixed(1);
  let shape = '';
  if (sides === 6) {
    shape = `<rect x="21" y="21" width="118" height="118" rx="29" fill="${accent}"/>
      <rect x="33" y="33" width="94" height="94" rx="19" fill="none" stroke="#ffffff" stroke-opacity="0.34" stroke-width="2.6" stroke-dasharray="2 7" stroke-linecap="round"/>`;
  } else if (sides === 10) {
    shape = `<polygon points="80,12 132,48 114,140 46,140 28,48" fill="${accent}" stroke="${shade}" stroke-width="11" stroke-linejoin="round"/>`;
  } else if (sides === 8) {
    shape = `<polygon points="80,12 146,80 80,148 14,80" fill="${accent}" stroke="${shade}" stroke-width="11" stroke-linejoin="round"/>`;
  }
  const faceText =
    faceSize > 0
      ? `<text x="${cx}" y="${(cy + faceSize * 0.35).toFixed(1)}" text-anchor="middle" font-family="${FONT}" font-weight="bold" font-size="${faceSize}" fill="${on}">${face}</text>`
      : '';
  return `<g transform="translate(${tx} ${ty}) scale(${s.toFixed(4)})">${shape}</g>${faceText}`;
}

/** A rounded die card inspired by the roll table cards. */
function card({ id, x, y, w, h, rotate, accent, shade, soft, accentInk, on, badge, sides, face, faceSize, name, result }) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const resultLines = String(result)
    .split('\n')
    .map(
      (line, index) =>
        `<text x="${x + 14}" y="${y + 217 + index * 21}" font-family="${FONT}" font-weight="bold" font-size="17.5" fill="${C.ink}">${line}</text>`,
    )
    .join('');
  return `<g transform="rotate(${rotate} ${cx} ${cy})">
    <clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22"/></clipPath>
    <rect x="${x}" y="${y + 7}" width="${w}" height="${h}" rx="22" fill="#080c22" opacity="0.42"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="${C.card}"/>
    <g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="10" fill="${accent}"/></g>
    <rect x="${x + 12}" y="${y + 21}" width="42" height="22" rx="11" fill="${soft}"/>
    <text x="${x + 33}" y="${y + 36.5}" text-anchor="middle" font-family="${FONT}" font-weight="bold" font-size="12.5" fill="${accentInk}">${badge}</text>
    ${glyph(cx, y + 107, 96, sides, accent, shade, on, face, faceSize)}
    <text x="${x + 14}" y="${y + 188}" font-family="${FONT}" font-weight="bold" font-size="12.5" fill="${C.inkSoft}">${name}</text>
    ${resultLines}
    <line x1="${x + 14}" y1="${y + 243}" x2="${x + w - 14}" y2="${y + 243}" stroke="${C.ink}" stroke-opacity="0.13" stroke-width="1.2"/>
  </g>`;
}

const pill = (x, width, label) => `
  <rect x="${x}" y="448" width="${width}" height="42" rx="21" fill="${C.card}" stroke="${C.ink}" stroke-width="2"/>
  <text x="${x + width / 2}" y="475" text-anchor="middle" font-family="${FONT}" font-weight="bold" font-size="15.5" fill="${C.ink}">${label}</text>`;

const pills = (() => {
  const items = [
    ['d4–d20', 100],
    ['Lock &amp; reroll', 134],
    ['No repeats', 104],
    ['Works offline', 130],
  ];
  let x = 64;
  let out = '';
  for (const [label, width] of items) {
    out += pill(x, width, label);
    x += width + 10;
  }
  return out;
})();

const PANEL_X = 690;
const PANEL_W = 526;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="640" viewBox="0 0 1280 640">
  <defs>
    <pattern id="pageDots" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.4" fill="${C.ink}" opacity="0.085"/>
    </pattern>
    <pattern id="matDots" width="20" height="20" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.4" fill="#ffffff" opacity="0.13"/>
    </pattern>
    <linearGradient id="mat" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#233069"/>
      <stop offset="0.55" stop-color="#141b3e"/>
      <stop offset="1" stop-color="#0f1531"/>
    </linearGradient>
    <clipPath id="panelClip"><rect x="${PANEL_X}" y="60" width="${PANEL_W}" height="520" rx="38"/></clipPath>
  </defs>

  <!-- page -->
  <rect width="1280" height="640" fill="${C.paper}"/>
  <rect width="1280" height="640" fill="url(#pageDots)"/>
  <circle cx="70" cy="6" r="230" fill="${C.sun}" opacity="0.24"/>
  <circle cx="1270" cy="640" r="250" fill="${C.cobalt}" opacity="0.12"/>
  <circle cx="1228" cy="30" r="120" fill="${C.sun}" opacity="0.2"/>

  <!-- brand -->
  <g transform="translate(64 48)">
    <rect width="46" height="46" rx="13" fill="${C.ink}"/>
    <circle cx="14" cy="15" r="4.5" fill="${C.paper}"/>
    <circle cx="32" cy="15" r="4.5" fill="${C.paper}"/>
    <circle cx="14" cy="33" r="4.5" fill="${C.paper}"/>
    <rect x="26.6" y="27.4" width="11" height="11" rx="3.4" fill="${C.coral}" transform="rotate(12 32.1 32.9)"/>
    <text x="60" y="37" font-family="${FONT}" font-weight="bold" font-size="39" letter-spacing="-1.6" fill="${C.ink}">dice<tspan fill="${C.coral}">.</tspan></text>
  </g>

  <!-- eyebrow -->
  <rect x="64" y="128" width="24" height="3.6" rx="1.8" fill="${C.coralShade}"/>
  <text x="98" y="137" font-family="${FONT}" font-weight="bold" font-size="14" letter-spacing="2.3" fill="${C.coralShade}">CUSTOM DICE FOR CURIOUS CLASSROOMS</text>

  <!-- headline -->
  <text x="62" y="250" font-family="${FONT}" font-weight="bold" font-size="79" letter-spacing="-2.4" fill="${C.ink}">What will we</text>
  <rect x="56" y="290" width="404" height="46" rx="4" fill="${C.sun}" transform="rotate(-1.1 258 313)"/>
  <text x="62" y="334" font-family="${FONT}" font-weight="bold" font-size="79" letter-spacing="-2.4" fill="${C.ink}">roll into?</text>

  <!-- supporting copy -->
  <text x="64" y="390" font-family="${FONT}" font-size="18.5" fill="${C.inkSoft}">Roll words, pictures, numbers and symbols together — then</text>
  <text x="64" y="418" font-family="${FONT}" font-size="18.5" fill="${C.inkSoft}">turn the result into a speaking, thinking or writing challenge.</text>

  ${pills}

  <text x="64" y="562" font-family="${FONT}" font-size="15" fill="${C.inkFaint}">Free forever · No accounts · No tracking · Saved on your device</text>

  <!-- table mat illustration -->
  <rect x="${PANEL_X}" y="68" width="${PANEL_W}" height="520" rx="38" fill="#0a0f2a" opacity="0.35"/>
  <rect x="${PANEL_X}" y="60" width="${PANEL_W}" height="520" rx="38" fill="url(#mat)"/>
  <g clip-path="url(#panelClip)">
    <rect x="${PANEL_X}" y="60" width="${PANEL_W}" height="520" fill="url(#matDots)"/>
    <circle cx="${PANEL_X + PANEL_W - 10}" cy="40" r="190" fill="${C.cobalt}" opacity="0.34"/>
    <circle cx="${PANEL_X + 30}" cy="600" r="170" fill="${C.coral}" opacity="0.2"/>
  </g>
  <circle cx="${PANEL_X + 38}" cy="103" r="4.4" fill="${C.coral}"/>
  <text x="${PANEL_X + 51}" y="108" font-family="${FONT}" font-weight="bold" font-size="13" letter-spacing="0.2" fill="${C.sun}">On the table</text>
  <text x="${PANEL_X + 30}" y="150" font-family="${FONT}" font-weight="bold" font-size="31" letter-spacing="-0.9" fill="#fffdf6">Number Talk</text>
  <text x="${PANEL_X + 31}" y="174" font-family="${FONT}" font-size="13" fill="#fff8e7" fill-opacity="0.62">3 dice · 22 faces in play</text>

  ${card({
    id: 'cardA',
    x: PANEL_X + 22,
    y: 212,
    w: 150,
    h: 258,
    rotate: -3.2,
    accent: C.coral,
    shade: C.coralShade,
    soft: C.coralSoft,
    accentInk: C.coralInk,
    on: '#ffffff',
    badge: 'd10',
    sides: 10,
    face: '7',
    faceSize: 46,
    name: 'Number',
    result: '7',
  })}
  ${card({
    id: 'cardB',
    x: PANEL_X + 188,
    y: 202,
    w: 150,
    h: 258,
    rotate: 0,
    accent: C.cobalt,
    shade: C.cobaltShade,
    soft: C.cobaltSoft,
    accentInk: C.cobaltInk,
    on: '#ffffff',
    badge: 'd6',
    sides: 6,
    face: '+',
    faceSize: 50,
    name: 'Operation',
    result: '+',
  })}
  ${card({
    id: 'cardC',
    x: PANEL_X + 354,
    y: 212,
    w: 150,
    h: 258,
    rotate: 3.2,
    accent: C.sun,
    shade: C.sunShade,
    soft: C.sunSoft,
    accentInk: C.sunInk,
    on: '#2a1c00',
    badge: 'd6',
    sides: 6,
    face: 'apples',
    faceSize: 17,
    name: 'Context',
    result: 'apples in a\nlunchbox',
  })}

  <text x="${PANEL_X + PANEL_W / 2}" y="536" text-anchor="middle" font-family="${FONT}" font-size="14.5" fill="#fff8e7" fill-opacity="0.66">Lock a result, reroll the rest.</text>
</svg>`;

const input = Buffer.from(svg);
await sharp(input).jpeg({ quality: 90, mozjpeg: true }).toFile(path.join(outDir, 'hero.jpg'));
await writeFile(path.join(outDir, 'social-preview.png'), await sharp(input).png({ compressionLevel: 9 }).toBuffer());
console.log('Hero artwork written to docs/hero.jpg and docs/social-preview.png');
