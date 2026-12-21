# Dice

**Customisable classroom dice that turn a roll into a spontaneous speaking, thinking or writing challenge.**

Dice replaces physical classroom dice with custom 4, 6, 8, 10, 12 and 20-sided dice. Faces can hold **words, pictures, numbers or symbols**, and several dice can be rolled together. Spotlight chooses *who* participates; Dice decides *what they respond to*.

The app is local-first: there are no accounts, no tracking and no server. Dice, collections and the current table are stored in the browser or desktop app on the device.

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

## Try it locally

Requires Node.js 20 or newer (Node 22 is used in CI).

```bash
npm install
npm run dev          # local development server
npm run build        # generates icons, type-checks and builds to dist/
npm test             # dice, lock and no-repeat logic tests
npm run desktop      # build and open the desktop app locally
```

The production build uses a relative base path, so the same `dist/` works at a domain root, on a GitHub Pages project site, in the Freecode preview, and inside Electron.

## Publish the web app on GitHub Pages

1. Create a new GitHub repository and push this project to its `main` branch (replace `YOUR-USERNAME` in `package.json` first if you want the metadata links to be exact).
2. In the repository open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. The included workflow (`.github/workflows/pages.yml`) runs on every push to `main`: it installs dependencies, generates icons, builds, tests and deploys `dist/`.
4. Your site will be available at `https://YOUR-USERNAME.github.io/<repository>/`.

No secrets are needed for hosting. Because Vite uses `base: './'`, the workflow works for both project sites (`/<repository>/`) and user sites.

## Build one-click desktop installers

The workflow `.github/workflows/release.yml` builds an installer for each operating system on GitHub's runners:

| OS | Output | Install experience |
| --- | --- | --- |
| Windows | `Dice-1.0.0-win-x64.exe` | One-click NSIS installer; creates desktop and Start Menu shortcuts and launches Dice when finished. |
| macOS | `Dice-1.0.0-mac-x64.dmg` / `arm64.dmg` (+ zip) | Standard drag-to-Applications disk image; universal-friendly separate Intel and Apple silicon builds. |
| Linux | `Dice-1.0.0-linux-x86_64.AppImage` / `.deb` | AppImage runs on double-click (after marking executable if needed); `.deb` installs through the system package installer. |

### Release a version

```bash
git tag v1.0.0
git push origin v1.0.0
```

Pushing a `v*` tag runs the release workflow, uploads the installers as workflow artifacts and attaches them to a GitHub Release. You can also run the workflow manually from the **Actions** tab to download the artifacts without creating a release.

### Local installers

```bash
npm run dist           # current operating system
npm run dist:win       # Windows (best on Windows)
npm run dist:mac       # macOS (best on macOS)
npm run dist:linux     # Linux AppImage + .deb
```

Electron Builder can only build some targets on their native OS, which is why the GitHub workflow uses a Windows, macOS and Linux matrix.

### Signing note

The generated installers are **unsigned** by default. Windows SmartScreen and macOS Gatekeeper may show a warning on first launch. For public distribution, add your code-signing certificate and notarisation credentials as repository secrets and configure `electron-builder` accordingly. macOS builds use a PNG-generated `.icns` and Windows builds use a generated `.ico`; both are created by `scripts/make-icons.mjs`.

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
scripts/make-icons.mjs     one vector source → SVG, PWA PNGs, ICO, ICNS
.github/workflows/
  pages.yml                GitHub Pages deployment
  release.yml              Windows / macOS / Linux installer builds
```

### Editing templates and starter content

Templates live in `src/data/templates.ts`. Each template defines its subject, accent colour, challenge goal, twists, suggested thinking move and dice. Add or edit entries there; keep the number of faces equal to the die's `sides` value. Built-in picture faces use keys such as `sticker:rocket` from `src/data/stickers.tsx`.

## Browser support

Latest Chrome, Edge, Firefox and Safari. Installable PWA features and offline caching work best in Chromium-based browsers. The desktop wrapper targets Electron 33.

## License

MIT — see [LICENSE](LICENSE).
