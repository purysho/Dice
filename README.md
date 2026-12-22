# Dice

**Custom dice for curious classrooms — roll words, pictures, numbers and symbols into a speaking, thinking or writing challenge.**

Dice replaces physical classroom dice with custom 4, 6, 8, 10, 12 and 20-sided dice. Faces can hold **words, pictures, numbers or symbols**, and several dice can be rolled together. Spotlight chooses *who* participates; Dice decides *what they respond to*. It runs in the browser, installs as a PWA, or ships as a Windows, macOS or Linux desktop app. No accounts, no tracking, no server — everything is saved on your device.

▶ [Open the live app](https://purysho.github.io/Dice/)

[![Download for Windows](https://img.shields.io/badge/Download%20for%20Windows-%E2%96%BC-0067c0?style=for-the-badge)](https://github.com/purysho/Dice/releases/latest/download/Dice-Windows-x64-Setup.exe)
[![Download for macOS](https://img.shields.io/badge/Download%20for%20macOS-%E2%96%BC-2f2f2f?style=for-the-badge&logo=apple)](https://github.com/purysho/Dice/releases/latest/download/Dice-macOS-arm64.dmg)
[![macOS Intel](https://img.shields.io/badge/macOS%20Intel-%E2%96%BC-2f2f2f?style=for-the-badge&logo=apple)](https://github.com/purysho/Dice/releases/latest/download/Dice-macOS-x64.dmg)
[![Download for Linux AppImage](https://img.shields.io/badge/Download%20for%20Linux%20(AppImage)-%E2%96%BC-fcc624?style=for-the-badge&logo=linux&logoColor=black)](https://github.com/purysho/Dice/releases/latest/download/Dice-Linux-x64.AppImage)
[![Download for Debian / Ubuntu](https://img.shields.io/badge/Download%20for%20Debian%20%2F%20Ubuntu-%E2%96%BC-a80030?style=for-the-badge&logo=debian)](https://github.com/purysho/Dice/releases/latest/download/Dice-Linux-x64.deb)

> **Downloads:** the buttons above always point to the newest published Release. If a button returns 404, no Release has been published yet — check the [Releases](https://github.com/purysho/Dice/releases) page or the **Actions** tab. Every Release includes `SHA256SUMS.txt` with checksums for all installers. Full contract: [docs/release.md](docs/release.md).

![Dice hero — original artwork: "What will we roll into?" beside a Number Talk table with three dice](docs/hero.jpg "Dice — What will we roll into?")

## Screenshots

Screenshots are captured from the real production build by `npm run capture:screenshots` (Playwright) and refreshed automatically by the **Refresh app screenshots** workflow, which commits them to `docs/screenshots/`.

| Roll table | Templates |
| --- | --- |
| <img src="docs/screenshots/roll-table.jpg" alt="Roll table with rolled dice, a twist and the challenge card" width="480"> | <img src="docs/screenshots/templates.jpg" alt="Subject templates library" width="480"> |
| **Die editor** | **Picture faces** |
| <img src="docs/screenshots/die-editor.jpg" alt="Custom die editor with word faces" width="480"> | <img src="docs/screenshots/picture-faces.jpg" alt="Picture-face picker with built-in illustrations" width="480"> |
| **My dice** | **Mobile** |
| <img src="docs/screenshots/dice-bag.jpg" alt="My dice bag with saved dice and collections" width="480"> | <img src="docs/screenshots/mobile.jpg" alt="Dice on a phone-sized screen" width="240"> |

## What is included

- **Roll table** — combine several dice, lock individual results and reroll the rest, clear the table, and use the optional **No repeats** mode (each face appears once per cycle before reshuffling).
- **Challenge card** — joins each die's result with the table's goal, an optional twist and six optional thinking moves (describe, tell a story, explain, persuade, ask a question, make a link).
- **Custom die editor** — d4 to d20, four face types, seven colours, a live preview, auto-captions for picture faces, 30 built-in illustrations and image upload (resized and stored locally).
- **My dice** — edit, duplicate, delete and add saved dice to the table. Starter dice are included so the app works immediately.
- **Templates** — nine subject-specific sets: Story Sparks, Explain It, Number Talk, Revision Roulette, Source Detectives, Big Debate, Word Wizards, Icebreaker and Poetry Lab.
- **Collections** — save the current table as a reusable set with its own challenge goal, then load and roll it again.
- **Keyboard and accessibility** — press `R` to roll, full keyboard focus styles, labelled controls, live status messages, and reduced-motion support.
- **PWA** — installable from a supported browser and works offline after the first load.
- **Desktop app** — a thin Electron wrapper ships the same web build as a Windows, macOS or Linux application.
- **Local-only saves** — every change is written to `localStorage` on that device straight away; if storage is full or blocked, the header shows **Storage full** and a warning appears, so nothing fails silently.

## Downloads and releases

The download buttons are **release-first**: they always point at `https://github.com/purysho/Dice/releases/latest/download/<asset>` with fixed, predictable asset names.

| Platform | Asset | Notes |
| --- | --- | --- |
| Windows (x64) | `Dice-Windows-x64-Setup.exe` | One-click NSIS installer; creates desktop and Start Menu shortcuts and launches Dice when finished. |
| macOS (Apple silicon) | `Dice-macOS-arm64.dmg` (+ `.zip`) | Drag-to-Applications disk image. |
| macOS (Intel) | `Dice-macOS-x64.dmg` (+ `.zip`) | Drag-to-Applications disk image. |
| Linux (x64) | `Dice-Linux-x64.AppImage` | Runs on double-click after `chmod +x` if needed. |
| Debian / Ubuntu (x64) | `Dice-Linux-x64.deb` | Installs through the system package installer. |
| All | `SHA256SUMS.txt` | SHA-256 checksum for every asset in the release. |

### Publish a release

The version in `package.json` is currently `1.0.0`, so the first release is `v1.0.0`:

```bash
git tag v1.0.0
git push origin v1.0.0
```

Pushing a `v*` tag runs `.github/workflows/release.yml`, which:

1. checks that the tag matches `package.json` `"version"`;
2. builds the web app, runs the tests and builds the installers on Windows, macOS and Linux runners in parallel;
3. **only if every platform succeeds**, downloads all artifacts into one `publish` job, writes `SHA256SUMS.txt` and creates the GitHub Release with `gh release create --verify-tag --generate-notes`.

Because the Release is created once, from a single job, a partial release cannot happen. If any platform fails, nothing is published. You can also run **Build desktop installers** manually from the **Actions** tab; manual runs only produce candidate workflow artifacts and never create or change a Release.

For the next version, bump `"version"` in `package.json` first, then push the matching tag (for example `v1.1.0`). The download buttons keep working without any README change because they use `/releases/latest/download/`.

### First-launch notes (unsigned installers)

Desktop installers are **unsigned** in v1.0.0. Windows SmartScreen / macOS Gatekeeper may warn on first launch — use “More info → Run anyway” / right-click → Open only for downloads from the official Purysho GitHub release. Linux AppImages may need `chmod +x`. Do not disable system security globally. For signed public distribution, add your code-signing certificate and notarisation credentials as repository secrets and configure `electron-builder` accordingly.

### Local installers

```bash
npm run dist           # current operating system
npm run dist:win       # Windows (best on Windows)
npm run dist:mac       # macOS (best on macOS)
npm run dist:linux     # Linux AppImage + .deb
```

Electron Builder can only build some targets on their native OS, which is why the GitHub workflow uses a Windows, macOS and Linux matrix. macOS builds use a PNG-generated `.icns` and Windows builds use a generated `.ico`; both are created by `scripts/make-icons.mjs`.

## Try it locally

Requires Node.js 20 or newer (Node 22 is used in CI).

```bash
npm ci
npm run dev                  # local development server
npm run build                # generates icons, type-checks and builds to dist/
npm test                     # rolling/lock/no-repeat and local-save tests
npm run desktop              # build and open the desktop app locally
npm run hero                 # regenerate docs/hero.jpg and docs/social-preview.png
npm run build && npm run capture:screenshots   # refresh docs/screenshots/*.jpg
```

The production build uses a relative base path, so the same `dist/` works at a domain root, on a GitHub Pages project site, in the Freecode preview, and inside Electron.

## Publish the web app on GitHub Pages

1. Push this project to `https://github.com/purysho/Dice` on the `main` branch.
2. In the repository open **Settings → Pages** and set **Source** to **GitHub Actions** (already enabled for this repository).
3. The included workflow (`.github/workflows/pages.yml`) runs on every push to `main`: it installs dependencies, generates icons, builds, tests and deploys `dist/`.
4. The live site is available at [https://purysho.github.io/Dice/](https://purysho.github.io/Dice/).

No secrets are needed for hosting. Because Vite uses `base: './'`, the workflow works for both project sites (`/<repository>/`) and user sites.

### Optional repository polish

- **Settings → Social preview**: upload `docs/social-preview.png` (generated by `npm run hero`) as the repo link preview image.
- **About**: paste the one-line tagline into the repository description and keep the website field set to `https://purysho.github.io/Dice/`.

## How it works

### Rolling and locking

- Each die's result is an index into its faces. Locking stores that index and skips the die on the next roll.
- A die can only be locked after it has a result; before the first roll the lock control is disabled.
- **No repeats** keeps a per-die `seen` list. A roll picks uniformly from unseen faces. Once all faces have appeared, the next roll starts a fresh cycle and shows a short status message.
- Random values come from `crypto.getRandomValues` where available, falling back to `Math.random` in non-browser tests.
- Rolling animations are skipped when the operating system requests reduced motion.

### Data and privacy

- Everything is stored **only on the teacher's device**, under `dice.classroom.v1` in that browser's `localStorage` (web/PWA) or in the Electron app's local profile. Dice makes no network requests at runtime, has no analytics, no accounts and no server-side storage; fonts and illustrations are bundled with the app.
- Uploaded pictures are downscaled to at most 384 px and stored as compressed data URLs in the same local state. They are never uploaded anywhere.
- An emptied bag or emptied roll table stays empty after a reload; starter content is only used on a genuine first launch or when no valid save exists.
- Collections store snapshots of their dice, so deleting or editing a die in My dice does not break a saved collection. Editing a die that is also on the roll table resets that table die's result and keeps it in sync.
- `localStorage` is limited (typically about 5 MB per browser origin). If a write fails because the device storage is full or blocked, the header changes to **Storage full** and a warning explains how to recover. The session keeps working in memory until then.
- Clearing browser site data or resetting the desktop app removes local dice and collections. There is no cloud sync or account recovery, so avoid clearing site data on a shared classroom device mid-term.

### Project structure

```text
src/
  App.tsx                 app state, rolling, navigation, dialogs
  components/
    DiceTable.tsx          roll mat, die cards, lock/remove/edit controls
    ResultCard.tsx         challenge card, twist, thinking moves
    DieEditor.tsx          custom die and picture picker/upload editor
    BagView.tsx            My dice and Collections
    TemplatesView.tsx      subject-filtered templates
    Dialogs.tsx            add-die, save-collection and confirm sheets
    DieGlyph.tsx           SVG polyhedron silhouettes and face rendering
    Logo.tsx
  data/
    templates.ts           9 templates, lenses, generic twists
    stickers.tsx           30 illustrated picture faces
    seeds.ts               starter dice and collection
  lib/
    dice.ts                random rolls, face conversion, no-repeat logic
    dice.test.ts           rolling, lock and no-repeat tests
    storage.ts             local-only load/save with defensive parsing
    storage.test.ts        local-save round-trip, repair and empty-state tests
  styles.css               design system and responsive layout
electron/main.cjs          Electron desktop wrapper
scripts/
  make-icons.mjs           one vector source → SVG, PWA PNGs, ICO, ICNS
  make-hero.mjs            README hero + GitHub social preview artwork
  capture-screenshots.mjs  Playwright screenshots of the production build
docs/
  hero.jpg                 README hero banner
  social-preview.png       GitHub social preview (upload in repo settings)
  release.md               release & artifact contract
  screenshots/             app screenshots (committed by the workflow)
.github/workflows/
  pages.yml                GitHub Pages deployment
  release.yml              installer builds + single-job Release publish
  screenshots.yml          refreshes docs/screenshots on push to main
```

### Editing templates and starter content

Templates live in `src/data/templates.ts`. Each template defines its subject, accent colour, challenge goal, twists, suggested thinking move and dice. Add or edit entries there; keep the number of faces equal to the die's `sides` value. Built-in picture faces use keys such as `sticker:rocket` from `src/data/stickers.tsx`.

## Browser support

Latest Chrome, Edge, Firefox and Safari. Installable PWA features and offline caching work best in Chromium-based browsers. The desktop wrapper targets Electron 33.

## License

MIT — see [LICENSE](LICENSE).

<!-- purysho-education-collection -->
## Purysho education collection

Explore the [classroom tool catalogue](https://purysho.github.io/#tools) and [developer portfolio](https://github.com/purysho). Consult this repository's licence, release notes and limitations before deployment.
