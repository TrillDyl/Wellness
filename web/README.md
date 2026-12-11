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

## Deploying

`.github/workflows/pages.yml` tests, builds and publishes `web/` on every push to `main` that touches it.
One-time setup: in the repo on GitHub, go to Settings › Pages › Source and choose **GitHub Actions**.
The build uses relative paths, so it works at `https://<user>.github.io/<repo>/` without configuration.
