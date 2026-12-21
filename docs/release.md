# Release and artifact contract

Dice follows a **release first, buttons second** contract: the README download
buttons always exist and point at stable URLs, and they start working as soon
as the first `v*` tag publishes a Release.

## Download URLs

Buttons link to:

```text
https://github.com/purysho/Dice/releases/latest/download/<asset>
```

Until a `v*` tag publishes a Release these URLs return **404**. Before the first
Release, installer builds are only available as workflow artifacts on a manual
**Build desktop installers** run. Workflow artifacts are temporary (14 days) and
are not public download links.

## Fixed asset names

Asset names are set per platform with `artifactName` in `package.json`, so they
do not contain the version number and stay stable across releases.

| Platform | Target | Asset |
| --- | --- | --- |
| Windows x64 | NSIS | `Dice-Windows-x64-Setup.exe` |
| macOS arm64 | dmg | `Dice-macOS-arm64.dmg` |
| macOS arm64 | zip | `Dice-macOS-arm64.zip` |
| macOS x64 | dmg | `Dice-macOS-x64.dmg` |
| macOS x64 | zip | `Dice-macOS-x64.zip` |
| Linux x64 | AppImage | `Dice-Linux-x64.AppImage` |
| Linux x64 | deb | `Dice-Linux-x64.deb` |
| All | checksums | `SHA256SUMS.txt` |

Electron Builder expands `${arch}` to `x64` or `arm64` and `${ext}` to the
target extension, matching the table above.

## Workflow: `.github/workflows/release.yml`

Triggers: push of a `v*` tag, or manual `workflow_dispatch`.

1. **Build matrix** (`windows-latest` `--win`, `macos-latest` `--mac`,
   `ubuntu-latest` `--linux`):
   - on a tag push, fails unless the tag equals `v` + `package.json` `"version"`;
   - installs dependencies with `npm ci`, builds the web app and runs the tests;
   - builds installers with `electron-builder --publish never` and uploads them
     as per-platform artifacts.
2. **Publish** (only on `refs/tags/v*`, and only if every build succeeded):
   - downloads all artifacts into one `assets/` folder;
   - writes `SHA256SUMS.txt` (`sha256sum *`);
   - creates a single GitHub Release with
     `gh release create "${GITHUB_REF_NAME}" assets/* --verify-tag --generate-notes`.

A Release is therefore created once, with every platform present. If any
platform fails, the publish job does not run and no Release exists.

Manual `workflow_dispatch` runs execute the build matrix only and never create
or modify a Release.

## Publishing a release

1. Make sure `"version"` in `package.json` matches the intended tag (currently
   `1.0.0`). Update `package-lock.json` by running `npm install --package-lock-only`
   if you bump it.
2. Push the commit to `main`.
3. Push the tag:

   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

4. Watch the **Build desktop installers** workflow. When the `Publish GitHub Release`
   job finishes, the README buttons resolve to the new assets and
   `SHA256SUMS.txt` lists every file.

## Verifying a release

```bash
gh release view v1.0.0 --repo purysho/Dice
gh release download v1.0.0 --repo purysho/Dice --pattern SHA256SUMS.txt
curl -sIL https://github.com/purysho/Dice/releases/latest/download/Dice-Windows-x64-Setup.exe | head -n 1
```

The `curl` request should eventually report `200` (after redirects) once a
Release is published.

## Signing

Installers are **unsigned** in v1.0.0 and will trigger SmartScreen / Gatekeeper
first-launch warnings. Signing needs a Windows code-signing certificate and an
Apple Developer ID certificate plus notarisation credentials stored as repository
secrets and wired into `electron-builder`; that is a separate step and is not
configured here.

## Local verification

- `npm run build` and `npm test` pass before packaging; the release workflow runs
  both on every platform.
- `npm run dist` (and `dist:win` / `dist:mac` / `dist:linux`) builds installers
  locally for the current OS and writes matching asset names to `release/`.
- `npx electron-builder --win --publish never` (etc.) on a matching runner is
  the exact command the workflow uses.
