# Wellness (web)

The installable web app (PWA) version of the iOS app, published with GitHub Pages.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest: ported engine, schedule, history and import tests
npm run build      # type-check, then build to dist/ with the service worker
```

## Layout

- `src/domain/`: ported from `Wellness/Data` and `Wellness/Models`. Plain TypeScript with no UI or storage code.
  Each `*.test.ts` file is a port of the matching file in `WellnessTests/`.
- `src/domain/exportData.ts`: reads and writes the iOS app's version-4 JSON export, so a file exported
  from the phone imports here unchanged.

- `src/data/`: on-device storage in IndexedDB (via Dexie), plus import, export and reset over it.
  Diary photos sit in their own table so lists never load image bytes.
- `src/screens/`: UI. Program and data tools are behind the gear on Home.

## Moving data from the iPhone app

In the iOS app, go to Program › Export Data and save the file. In the web app, tap the gear on Home, then
Import Data and choose that file. Importing the same file again adds nothing. Use Export Data regularly:
the web app can't save backups on its own the way the iOS app does.

## Deploying

`.github/workflows/pages.yml` tests, builds and publishes `web/` on every push to `main` that touches it.
One-time setup: in the repo on GitHub, go to Settings › Pages › Source and choose **GitHub Actions**.
The build uses relative paths, so it works at `https://<user>.github.io/<repo>/` without configuration.
