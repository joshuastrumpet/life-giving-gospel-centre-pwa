# Architecture

A static web app: no server, no accounts, no paid service. What it must do is in [PRD.md](PRD.md).

## Tools
Vite (build), Preact + TypeScript (screens), Vitest (tests), GitHub Actions (daily content, GitHub Pages). Notifications: Firebase Messaging and a Cloudflare Worker, see below.

## Folders
| Path | Holds |
|---|---|
| `src/app/` | Shell: top bar, tab bar, navigation, saved settings |
| `src/screens/` | One file or folder per tab |
| `src/data/` | Verses, church timings, and loading of the video and article lists |
| `src/pwa/` | Service worker (`sw.js`), its registration, install guide |
| `src/styles/` | `tokens.css` (theme colours), `base.css` (type scale, Tamil rules), `shell.css` |
| `public/data/` | `videos.json`, `articles.json`, `chapters.json`, `articles/<number>.html` (cleaned full text) |
| `scripts/update-content.mjs` | Adds new videos and articles to those lists (`npm run update-content`). The daily job runs it. With `YOUTUBE_API_KEY` set it also fills in real dates, lengths and chapters |
| `scripts/import-ministry-apps.mjs`, `scripts/make-calendar.mjs` | Rebuild `public/ministry_apps/` from the Android project, and `public/calendar/` |
| `scripts/make-verses.mjs` | Writes `src/data/verses.json` from the verse list and the Bibles in `public/bibles/` |
| `.github/workflows/publish.yml` | Updates content, tests, builds and publishes: on push to `main`, daily, and on Sundays after the service |
| `public/` | Files served as they are (icons, manifest, Bibles, calendar files, ministry apps) |
| `reference/` | Version 2 screenshots. Local only, not in git |

## Decisions
- **Host-agnostic:** relative asset paths and `#/tab` addresses, so any static host or sub-folder works.
- **Sizes:** 1 Android dp or sp = 1 CSS px. Text sizes multiply by `--text-scale`.
- **Colours:** screens use only the variables in `tokens.css`, copied from Android `Theme.kt`.
- **Tabs stay alive:** a visited tab stays mounted and is hidden with `visibility`, which keeps its scroll position and state.
- **Back:** as on Android, Back from any tab goes to Home, and Back from Home leaves the app.
- **Fonts:** Roboto, Noto Serif and Noto Sans Tamil come from npm packages and ship with the app.
- **Offline:** `src/pwa/sw.js` is hand-written; `vite.config.ts` puts the list of files into it at build time. It runs only in the built app, not in `npm run dev`.
- **Saved files:** everything uses the browser's Cache storage: `lggc-shell-*` (the app), `lggc-data` (lists and opened articles), `lggc-bibles` (downloaded editions), `lggc-app-<id>-<version>` (ministry apps, saved after the first opening).
- **Ministry apps** run in an iframe from the same site. Back asks the app's own `appSmartBack` first; the app's exit button closes the overlay.
- **Reminders:** a web app cannot set alarms, so each meeting has one weekly calendar file instead of the bell and clock.
- **Updates:** a new version is saved in the background when the app is opened or shown again. `UpdateBanner` then offers a refresh; otherwise it is used at the next opening.
- **Bible text is never edited.** `kjv.json` is eBible.org's published text (`scripts/import-kjv.mjs`), with its marks for italics and paragraphs; the reader shows the italics. `tam_ov.json` is the 1957 O.V. of The Bible Society of India and Ceylon, typed by The Free Bible Foundation (`scripts/import-tamil.mjs`).
- **Verse of the day:** AO Lab's list (`scripts/verse-of-the-day/`, MIT) and published picking rules (`src/data/pick-verse.ts`). `make-verses.mjs` adds the KJV and Tamil text and writes `src/data/verses.json`. English is the ESV: the daily job fetches 60 days of text into `public/data/esv.json` (secret `ESV_API_KEY`). Crossway allows at most 500 stored verses, so that file must never hold the whole list and never go into git. Without ESV text for a day, the KJV is shown and labelled KJV.

## Notifications
`helper/` is a small Cloudflare Worker (free plan). It is needed because sending requires a secret key, which must never be in the app.
- **Receiving:** `src/push/` registers the phone with Firebase, and the helper adds it to the group in `TOPIC` (`helper/wrangler.jsonc`). `src/pwa/sw.js` shows the message. The Android app joins `church_all` by itself.
- **Sending:** `src/screens/admin/`, opened by tapping the version in About 5 times. The taps only hide it. The helper requires the Firebase login of `ADMIN_UID` and a passkey (Face ID or fingerprint) for each message. It keeps the message until it is approved, and each approval works once.
- **The bell** (`src/push/messages.ts`, `src/screens/messages/`): the helper keeps the last 50 messages sent to everyone (not tests), one list per `TOPIC`. Anyone can read the list; removing one needs the admin login. "Clear all" only hides messages on that phone.
- **Setting up a phone** also needs `SETUP_CODE`. Only one phone can send; a new one replaces it.
- **Secrets** (Cloudflare only): `GOOGLE_KEY`, `ADMIN_UID`, `SETUP_CODE`.
- **`TOPIC` is `church_all`** since 30 December 2026, approved by the owner: "Send to everyone" reaches every Android and web app user. Never use it for tests; use "Send a test to my phone".
- **`FOR_EVERYONE`** in `src/push/config.ts` shows the bell and Notifications to all. Change it together with `TOPIC` (`false` and `church_test` for testing).
- **Tour:** `src/screens/tour/` opens once by itself in the installed app, and from More.
- **Asking:** the installed app asks once, after the tour. Phones may only be asked after a tap, so our own pop-up comes first.
- **Test:** `cd helper && npm test` runs the app and helper with a pretend Google. Nothing is sent to real phones.
