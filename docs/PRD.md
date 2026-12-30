# PRD — Life Giving Gospel Centre PWA

**Status:** Approved 2026-12-28 · **Date:** 2026-12-28
**Source of truth:** Android app version 2 (1.0.0), the build in Google Play closed testing / production review.

## 1. Goal
A Progressive Web App that is an **exact replica** of the Android app (version 2), so iPhone users (and anyone else) can use it via "Add to Home Screen". It must look and behave the same, work offline, and cost ₹0.

## 2. Users
- Members and visitors of Life Giving Gospel Centre, Chennai (ECR & OMR assemblies).
- Tamil and English speaking Christians following the sermons and Pilgrim Echoes.
- Primary target: **iPhone (iOS 16.4+) Safari**. Also Android Chrome and desktop browsers.

## 3. Invariants (must never break)
1. **Zero budget:** free tools only (GitHub, Firebase Spark). No paid APIs, servers or Cloud Functions.
2. **Exact replica:** same layout, colours, text, order and behaviour as Android version 2.
3. **Hidden as in version 2:** Truth Anchor banner (Home), "About this app" row (More). Code may exist, but they stay hidden.
4. **No CDNs:** fonts, scripts and styles are bundled locally (including inside the ministry apps).
5. **Tamil safety:** `word-break: keep-all; overflow-wrap: normal; hyphens: none;` on all Tamil text.
6. **Offline first:** the app shell, catalogs, downloaded Bibles and the ministry apps work without internet.
7. **No secrets in git** (Firebase service keys, .env).

## 4. Visual identity
- Colours (from the Android `Theme.kt` / `Color.kt`; screenshots decide any doubt):
  - Light: primary violet `#6D28D9`, accent amber `#D97706`, background warm linen `#FBF9F5`, cards `#FFFFFF`, text `#19181B`.
  - Dark: primary `#A78BFA`, accent `#D97706`, background `#101116`, cards `#191A23`, text `#F4F4F6`.
  - Warm Sepia: primary `#6D28D9`, accent `#D97706`, background `#F4ECD8`, cards `#FAF4E8`, text `#382E1E`.
- Fonts (all local): Roboto and Noto Serif for the screens (Android system fonts that iPhones lack), Noto Sans Tamil for Tamil; Crimson Text, Mukta Malar and Poppins in the article reader.
- Church logo: `church_logo.png` from the Android assets.
- Themes: Light / Dark / Warm Sepia / System. Text size: Small / Default / Large.
- Layout: mobile-first; on desktop, a centred phone-width column.
- Portrait-oriented (as Android is locked to portrait).

## 5. Screens & acceptance criteria

### 5.1 App shell
- [x] Top bar 64 px high (measured from the version 2 screenshots) with 32 px church logo and two-line title. Notification bell at the right (added in web version 1.2 at the owner's request; hidden in Android version 2).
- [x] Bottom navigation, 5 tabs in this order: **Home · Resources · Media · Apps · More**, same icons and labels.
- [x] Tab switching keeps each tab's scroll position and state.
- [x] Browser/system back behaves like the Android back stack.

### 5.2 Home
- [x] 1. Greeting / editorial welcome.
- [x] 2. Verse of the Day card: English and Tamil. AO Lab's free list of 750 verses, English in ESV (changed at the user's request on 2026-12-30; Android has 24 verses in KJV).
- [x] 3. Weekly Gatherings card: ECR (Neelankarai) and OMR (Kannagi Nagar) with timings.
- [x] 4. Latest Message: newest YouTube sermon; tap opens the in-app player.
- [x] 5. Fresh from Pilgrim Echoes: latest articles; tap opens the article reader.
- [x] 6. Truth Anchor gateway banner: **hidden**.
- [x] No reminder buttons on Home. The bell and clock buttons are in More → Assemblies & Timings; there they become "Add to Calendar" (weekly repeating .ics).

### 5.3 Resources (Bible Library)
- [x] Language rows with bookshelf icon.
- [x] Editions per language: KJV, BBE (English), Tamil OV.
- [x] Download an edition for offline use (browser Cache storage), with progress and delete.
- [x] Bible Reader: book/chapter/verse picker, chapter swiping, text size respected, Tamil typography rules.

### 5.4 Media
- [x] Watch: YouTube catalog (962 videos from `youtube_catalog.json`) plus newer videos from the daily feed file.
- [x] Read: Pilgrim Echoes catalog (205 articles from `blogspot_catalog.json`) plus newer posts.
- [x] Filters: category/language, series/label, year, newest/oldest, keyword search.
- [x] In-app YouTube player (embed) with chapters and segmented progress bar.
- [x] Article reader: clean typography, Tamil/English fonts, go-to-top button.
- [x] Durations: show the real duration (do not copy the Android "45:00"/"1:00" placeholder bug).

### 5.5 Apps (offline ministry apps)
- [x] Bible Maps, The Silent Christian, Kids' Bible Explorer: same HTML apps, same icons, "Open" and "Web" buttons.
- [x] Opens full screen in-app with **no top bar**, as on Android. Back moves back inside the ministry app first, then returns to the Apps tab. iPhones have no system back button, so each app's own exit must also work.
- [x] Cached for offline on first open (not downloaded on first visit).
- [x] Google Fonts links replaced with local fonts.
- [x] joshuas_trumpet is **not** shown (not referenced in version 2).

### 5.6 More
- [x] ABOUT & CONNECT: About our church (History, Vision, Mission, Commitment); Assemblies & Timings (ECR & OMR); Contact us; WhatsApp Direct (+91 8682040383); YouTube channel (@joshuagnanasekar); Website (pilgrimechoes.blogspot.com); **WhatsApp Channel** row directly under WhatsApp Direct, opening https://whatsapp.com/channel/0029Vb8tKSg3rZZVjUkr3s2M (not in version 2; added at the user's request, 2026-12-28).
- [x] APP PREFERENCES: Appearance (Light / Dark / Warm Sepia / System), Text size (Small 0.875x / Default 1.0x / Large 1.15x). Notifications row is **hidden** in version 2.
- [x] "About this app" row: **hidden**.
- [x] "© Joshua's Trumpet, 2026" appears at the end of the "About our church" pop-up, not as a footer on More.

### 5.7 PWA features
- [x] Web app manifest, icons (incl. Apple touch icons), splash/theme colours.
- [x] Service worker: offline shell, catalog caching, runtime caching of ministry apps.
- [x] Install guide screen: Android → Install button; iPhone → "Share → Add to Home Screen" steps, in English and Tamil.
- [x] Offline indicator when there is no connection.

### 5.8 Notifications
- [ ] Firebase Cloud Messaging (web), same Firebase project, sent from Firebase Console. A web app cannot join topic `church_all` by itself (that needs a server), so the plan is to target all users of the web app in the Console. **Confirm this works before Phase 9.**
- [ ] Permission asked only after a user tap (iOS requirement), from a place still to be decided (the More → Notifications row is hidden in version 2; see section 11).
- [ ] Works on iOS 16.4+ only when installed to Home Screen; explained to the user.
- [x] Daily verse: shown in-app (no local scheduled notification on iOS).

### 5.9 Content refresh
- [ ] A free scheduled GitHub Action fetches the YouTube RSS and Blogspot feeds daily and saves JSON into the site (avoids browser CORS blocks). _(Built; not yet run on GitHub.)_
- [ ] The daily job also saves the full text of articles, because the bundled catalog has summaries only. Articles then open reliably and can be read offline. _(Built; not yet run on GitHub.)_
- [x] YouTube's RSS feed has no video length or chapters. The daily job gets them another free way; if it cannot, the length is left blank (never a made-up value).
- [x] One-time catch-up: the bundled catalogs (962 videos, 205 articles) are behind the live app (1000 and 213 on 2026-12-28), and the feeds list only the newest items. Fill the gap before the daily job starts.

## 6. Differences from Android (allowed)
| Android | PWA |
|---|---|
| Local weekly meeting alarms / clock shortcut | Add to Calendar (.ics) |
| Daily 7 AM verse notification | Verse in-app; optional push from Firebase Console |
| Play Store install | Add to Home Screen + install guide |
| Live RSS fetch in app | Daily pre-fetched JSON |
| Push by topic `church_all` | Push to all web app users from Firebase Console (to confirm) |
| Article text and video chapters fetched live | Saved by the daily job |
| No WhatsApp Channel link | WhatsApp Channel row in More |

## 7. Out of scope (for now)
- Hosting choice (decided before iPhone testing; app must stay host-agnostic).
- Admin login / dashboard, in-app announcements feed, Truth Anchor section (hidden or not in version 2).
- Accounts, sign-in, analytics, ads.

## 8. Tech stack (summary)
Vite + Preact + TypeScript · own service worker · Cache storage + localStorage · Firebase Messaging (web) · GitHub Actions. Details go in `docs/ARCHITECTURE.md`.

## 9. Phases
1 Shell (setup, top bar, tabs, colours, fonts) · 2 Home · 3 Media · 4 Apps · 5 Resources · 6 More · 7 Install guide and offline · 8 Hosting, then daily feeds · 9 Push · 10 Final check.
Stop after each phase, show the user, and wait for approval.
Each phase is done only when its screens match Android side by side.

## 10. Known iPhone limits (tell users)
- Push only on iOS 16.4+ after Add to Home Screen.
- No automatic alarms; use Add to Calendar.
- Safari may clear offline data if the app is unused for weeks; Bibles can be re-downloaded.

## 11. Open questions
- Exact greeting text, verse-of-the-day source and gathering timings will be copied from the Android source during each phase.
- Where does the user turn on notifications, since the Notifications row is hidden in version 2?
