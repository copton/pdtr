# pdtr

A small phone web app for logging medication intake and symptom severity (leg, hand, speech, twitching, impulse; 1–5) through the day.

- Data is stored **only on the device** (IndexedDB). Nothing is sent to a server.
- Export and import CSV from the **History** tab. On a phone, export opens the share sheet so you can "Save to Files".
- Dose options, the default dose and the default symptom values are set on the **Settings** tab.

## Develop

```sh
npm install
npm run dev      # http://localhost:5173
npm run check    # type check
npm test         # unit tests
npm run build    # production build in dist/
```

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`: type check, tests, build, then deploy to GitHub Pages.
Pull requests run the same checks without deploying.

One-time setup: in the GitHub repo, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.
The app will then be at `https://<user>.github.io/<repo>/`.

## Install on the phone

Open the URL, then use **Share → Add to Home Screen** (iOS Safari) or **⋮ → Add to Home screen / Install app** (Android Chrome).
Always open the app from the home-screen icon: on iOS the installed app keeps its own storage, separate from the
browser tab, and is not subject to Safari's 7-day clearing of website data.

## CSV format

```
timestamp,type,value
2026-12-03T08:00:00+01:00,medication,1 tablet
2026-12-03T09:15:00+01:00,leg,3
```

`type` is one of `medication`, `leg`, `hand`, `speech`. `value` is the dose label or a severity from 1 to 5.
Importing skips rows that already exist, so you can safely re-import a backup.
