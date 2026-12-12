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

## Switching over from the iPhone app

The web app keeps its data on the phone (IndexedDB) and works offline once it has opened once.
Nothing syncs between the two apps, so move over in one go:

1. **Export from iOS.** In the iOS app, go to Program › Export Data and save the file to Files.
2. **Install the web app.** Open https://trilldyl.github.io/Wellness/ in Safari, then Share › Add to Home Screen.
   From now on, open it from the Home Screen icon. On iOS the Home Screen app keeps its own storage,
   separate from Safari tabs, so data imported in a Safari tab won't be in the app.
3. **Import.** In the Home Screen app, tap the gear on Home › Import Data and choose the export. Check
   that the counts under Data Management (workouts, weigh-ins, notes, doses) match the iOS app.
4. **Check on the phone** (these couldn't be tested on a computer):
   - Turn on Airplane Mode, then close and reopen the app. It should open normally.
   - Log a weigh-in and a few sets, and check the number keyboard appears.
   - Add a diary photo, and check it offers your photo library and camera.
   - Export Data, and check the share sheet opens and the file saves.
   - In Dupixent › History, delete a test dose, and check the confirmation appears.
5. **Switch.** Log everything in the web app from here on. If you log something in the iOS app by mistake,
   export again and import: records already imported are skipped, so only the new ones are added.
6. **Retire the iOS build.** Stop running `scripts/reinstall.sh`. The free-account install
   expires on its own. The Swift code stays in this repo.

After the switch:

- **Back up.** The web app can't save backups automatically the way the iOS app does. Home shows a
  reminder when your last export is over a week old. Keep the exported files somewhere safe.
- **Updates.** A new version downloads in the background. Close and reopen the app to start using it.
- **Reminders.** Reminder times save, but the web app can't send notifications yet. That needs a push
  server (phase 4).

## Deploying

`.github/workflows/pages.yml` tests, builds and publishes `web/` on every push to `main` that touches it.
One-time setup: in the repo on GitHub, go to Settings › Pages › Source and choose **GitHub Actions**.
The build uses relative paths, so it works at `https://<user>.github.io/<repo>/` without configuration.
