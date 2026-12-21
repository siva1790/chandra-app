# Chandra App — Project Context for Codex

This file is the single source of truth for every Codex session working on this project.
Read it at the start of every session before making any changes or answering questions.

---

## Website design workflow

Follow this sequence for **every new or revised website feature, page, component or section**, including small layout and interaction changes. Use two distinct owner approvals.

1. **Show a separate mockup.** Read the [design system](chandra-design-system.html) first. Show the proposed change in page context before editing application files. Include mobile and desktop views and relevant tablet layouts. Make interactions testable when behaviour matters. Explain the primary action, expected result, important edge cases and any proposed departures from existing patterns. Identify simulated data.
2. **Review and revise.** Invite the owner to review usability, functionality and logic. Apply feedback to the mockup and show each revision with a short description of what changed. Repeat until the owner explicitly approves the current design for development. If calculations are affected, include the proposed rule, affected outputs and dated examples in this review and obtain explicit approval of the method. This can be part of the same approval.
3. **Record approved decisions.** After approval, add new or changed patterns and examples to the [design system](chandra-design-system.html) before using them in the app. For approved calculation changes, update the [private specification](calculation-spec.private.html) with the method and expected results. Keep unapproved proposals in the mockup. Reuse existing guidance when it already covers the design.
4. **Implement and verify.** Develop only the approved scope. If implementation requires a material design, behaviour or calculation change, return to the mockup and review the difference first. Compare the result with the approved mockup, check responsive layouts and accessibility, run relevant regression tests and reconcile the documentation with the implementation.
5. **Request release approval.** Give the owner a working preview link, a concise change summary, test results, any known limitations and instructions for seeing time-sensitive or uncommon states. Explicitly ask whether to publish this reviewed version. Wait for approval. Design approval alone never authorizes production. If the owner requests revisions, show the revised preview and request release approval for that version.
6. **Publish and verify.** Follow the [deployment rules](#deployment) and applicable documentation reviews. Release only the approved changes. Check the affected live pages and interactions, then report the live links and verification results.

## What This App Is

**Chandra** is an Indian Moon Tracker progressive web app (PWA) for Hindu users.
It shows daily moon phase, Tithi, Panchang, Nakshatra, moonrise/moonset times, and a Hindu festival calendar — all calculated for the user's local city in India.

- **App name:** Chandra — Indian Moon Tracker
- **Default location:** Bengaluru (lat: 12.9716, lon: 77.5946)
- **Calendar system:** Amavasyant (South Indian default), configurable in Settings
- **Language:** English (default), configurable

---

## Tech Stack

| Layer | Library / Tool |
|---|---|
| UI framework | React 19 |
| Build tool | Vite 8 |
| Styling | Tailwind CSS 3 |
| Astronomy calculations | astronomy-engine 2.x |
| PWA | vite-plugin-pwa |
| Package manager | npm |
| Subscriber database | Firebase Firestore |
| Email delivery | Resend (Cloud Function deployed; subscription UI hidden by feature flag) |
| Scheduled jobs | Firebase Cloud Functions + Cloud Scheduler (live; last deployed 2026-05-19) |

---

## Project Structure

```
chandra-app/
├── src/
│   ├── main.jsx               # React entry point, wraps app in SettingsProvider
│   ├── App.jsx                # Root component; Panchang homepage; responsive navigation (see design system #navigation)
│   ├── SettingsContext.jsx    # Global settings state (city, lat, lon, language, calendarSystem)
│   ├── moonUtils.js           # Core astronomy helpers (tithi, nakshatra, sunrise, festivals)
│   ├── festivals.js           # Festival rule engine (window-based tithi evaluation, Amanta/Purnimanta masa)
│   ├── ayanamsha.js           # Date-sensitive Lahiri ayanamsha helper; toSiderealLongitude(tropicalLon, date)
│   ├── cities.js              # Indian city list with lat/lon
│   ├── notifications.js       # FCM device registration — initDevice(calendarSystem), updateDevice(), deactivateDevice(); writes to Firestore `devices` collection with notifPrefs (festivals/eclipses/moonrise/ekadashi), calendarSystem, notifPrefsVersion:2; uses merge:true to avoid wiping backend dedupe fields
│   ├── sw.js                  # Service worker — push handler supports both root payload fields and nested FCM notification payloads (payload.notification || {}, payload.data || notification.data || {})
│   ├── pages/
│   │   ├── Home.jsx           # Retained legacy Day View; no longer mounted (personalization hidden)
│   │   ├── Calendar.jsx       # Monthly calendar with tithi + festivals
│   │   ├── Panchang.jsx       # Merged homepage: highlights, moon/timings within Pancha Anga, full Panchang, city links
│   │   ├── Learn.jsx          # Panchang terminology learning guide; section-level BookOpen entry points and #learn/<section> deep links
│   │   └── Settings.jsx       # City picker, language, calendar system, notifications; default notif prefs: { festivals:true, eclipses:true, moonrise:true, ekadashi:true }; passes calendarSystem to initDevice(); syncs moonrise + ekadashi + notifPrefsVersion:2 on toggle
│   └── components/
│       ├── MoonVisual.jsx     # SVG moon phase renderer (waxing/waning terminator)
│       ├── InstallPrompt.jsx  # PWA install banner
│       └── SubscribeSheet.jsx # Bottom sheet for email subscription (subscribe / manage / unsubscribe)
├── functions/
│   ├── index.js               # Cloud Functions: daily festival/observance/eclipse push scheduler; moonrise push scheduler (every 15 min, Asia/Kolkata); sendMulticastNotification() helper; fixed FCM batching (sends tokens:batch not full list); observanceAlertsEnabled() migrates legacy ekadashi:false docs; deviceCalendarSystem() helper; groups devices by lat,lon,calendarSystem
│   ├── astroUtils.js          # Server-side astronomy helpers: getDayInfo(date, calendarSystem), getFestivalsForDate with calendarSystem forwarding, moonrise calculation per city
│   ├── ayanamsha.js           # Backend mirror of date-sensitive Lahiri ayanamsha helper
│   └── test-local.js          # Local test runner — 23 tests, 0 failures (as of 2026-05-19); covers Ekadashi, Diwali 2027/2037, Akshaya duplicate prevention, Adhik Vat Purnima, Makar Sankranti next-day observance, moonrise
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── vite.config.js             # Vite + PWA plugin config
├── firestore.rules            # Firestore security rules (allow public create/update, block reads); devices create/update allows calendarSystem (Amavasyant|Purnimant) and notifPrefsVersion (currently only 2)
├── package.json
├── AGENTS.md                  # ← this file
└── .gitignore
```

---

## Key Logic Rules (Critical — Do Not Break)

### Tithi Calculation Convention
- Tithi is sampled at **local sunrise** (Drik Panchang convention) for display in the UI (Panchang tab, Home/Day View highlight strip).
- Panchang, Home, Calendar summaries and public city pages use `getPanchaAngaAtSunrise()` from `panchangAnga.js`, which delegates Tithi to `getTithiAtSunrise(date, lat, lon)` from `moonUtils.js` — this remains the single source of truth for which tithi belongs to a civil day.
- **Do NOT revert to midnight sampling** — it was the original bug.
- **Do NOT reintroduce a noon-override** in `Home.jsx` — a previous version overrode sunrise tithi with noon tithi when they differed, causing Day View to drift from Panchang on tithi boundary days (e.g. May 17 showed Amavasya instead of Pratipada). This was removed in git `6653cb6`.
- **For festival detection, sunrise sampling is NOT used** — the festival engine uses per-festival ritual windows instead (see Festival Engine section below).

### Festival Engine (`src/festivals.js`)
The festival engine was fully rewritten (git commit `67509fb`) to use rule-based, window-aware evaluation. Do not revert to simple masa+paksha+tithi matching.

**Architecture:**
- Each festival is defined as a rule object with `masa`, `paksha`, `tithi`, and a `window` field.
- `getFestivalsForDate(date, options)` accepts an options object with `{ tithiNumber, paksha, lat, lon, calendarSystem }`. The old positional form `(date, tithiNumber, paksha)` still works for backward compat.
- **Call sites** (`Calendar.jsx`, `Home.jsx`) pass `lat`/`lon` from settings — required for window calculations.

**Window types** (ritual period the target tithi must be active during):
- `sunrise` — tithi at local sunrise
- `madhyahna` — midday window (±2h around solar noon)
- `aparahna` — afternoon (noon to sunset)
- `pradosh` — ~2.4h after sunset
- `pradoshOrSunrise` — prefer pradosh window; fall back to sunrise if tithi is not present during pradosh (used by Dhanteras to handle the 2029 edge case where Trayodashi ends before pradosh)
- `nishita` — midnight window (±1h around civil midnight)
- `moonrise` — tithi at moonrise
- `day` — anywhere within the calendar day

**Dual masa for Amanta/Purnimanta boundary festivals:**
Festivals in the October/November Krishna Paksha (Diwali cluster) have different masa names in the two systems. These use `amantaMasa` + `purnimantaMasa` fields instead of a single `masa`. The engine uses `getMasaForDate()` (always Amavasyant internally) and selects the correct target masa based on `calendarSystem`:
- Amanta: Ashwin Krishna (Karwa Chauth, Dhanteras, Naraka Chaturdashi, Diwali)
- Purnimanta: Kartika Krishna (same dates, different name)

**Critical: Purnimant masa derivation for Krishna Paksha — do NOT compare `getMasaForDate()` directly against Purnimant masa names.** `getMasaForDate()` always returns the Amavasyant masa. For Purnimant users viewing a Krishna Paksha date, the display masa must be derived by advancing the Amavasyant result by one (`nextMasa(amantaMasa)`). This is handled by `getCalendarMasaForRule()` in `festivals.js`. Bypassing this causes Diwali to drift to December and Vat Savitri to drift to June (regression that occurred in commit `67509fb` and was fixed in `7a11a21`).

**Special rule flags:**
- `firstOccurrence: true` — suppresses the festival if an identical rule matched in the previous 2 days (prevents double-showing when a tithi spans two civil days). Used by Ugadi, Chaitra Navratri, Dussehra.
- `suppressDuplicateWithinDays: N` — suppresses if the same rule matched within N days. Used by Vat Savitri / Vat Purnima (45 days) to prevent both variants appearing in the same season.
- `preferFirstAfter: { paksha, tithi }` — festival only fires on the first matching day after the given tithi was seen in the preceding 16 days. Used by Govardhan Puja (must follow the Diwali Amavasya).

**2026 verified output (Bengaluru, Amavasyant):**
```
2026-01-14  Makar Sankranti / Pongal
2026-02-15  Maha Shivaratri
2026-03-19  Ugadi / Gudi Padwa ; Chaitra Navratri Begins
2026-03-26  Ram Navami
2026-04-20  Akshaya Tritiya
2026-05-16  Vat Savitri Vrat
2026-05-31  Adhik Vat Purnima Vrat   ← intercalary month; labeled separately
2026-06-29  Vat Purnima Vrat
2026-09-14  Ganesh Chaturthi
2026-10-11  Sharad Navratri Begins
2026-10-20  Dussehra (Vijayadashami)
2026-10-29  Karwa Chauth
2026-11-06  Dhanteras
2026-11-08  Diwali (Deepavali)
2026-11-10  Govardhan Puja
2026-11-24  Dev Diwali / Kartik Purnima
```

**Multi-year sweep (key affected festivals, Amavasyant):**
```
2027: Vat Savitri Jun 4 · Karwa Chauth Oct 18 · Dhanteras Oct 27 · Diwali Oct 29
2028: Vat Savitri May 24 · Karwa Chauth Oct 7  · Dhanteras Oct 15 · Diwali Oct 17
2029: Vat Savitri Jun 12 · Karwa Chauth Oct 26 · Dhanteras Nov 4  · Diwali Nov 5
2030: Vat Savitri Jun 1  · Karwa Chauth Oct 15 · Dhanteras Oct 24 · Diwali Oct 26
```
Note: 2029 Dhanteras was missing under strict `pradosh` window; fixed by `pradoshOrSunrise` + `firstOccurrence: true`.

**Known technical debt in the engine:**
- Lahiri ayanamsha is now date/time-sensitive via `ayanamsha.js`; do not reintroduce fixed `23.15°` subtraction.
- Window evaluation uses 20-minute interval sampling, not exact tithi-transition solving.
- Full app Panchang calculations live in `src/panchangCalculations.js`; Home, Calendar, full Panchang and public cities share the sunrise snapshot in `src/panchangAnga.js`. Display Masa remains separate from the festival engine's ritual-window Masa path; do not unify these by changing festival rules during a refactor. See `docs/shared-panchang-calculations.md`.

### Moon Phase Visual
- `MoonVisual.jsx` renders a textured SVG moon using a **shadow-overlay approach** — NOT a formula that draws the lit shape directly.
- Rendering order: (1) full lit disc with radial gradient → (2) lunar maria (dark ellipses at real positions) → (3) dark shadow lune drawn ON TOP to cover the unlit portion.
- The shadow lune = one semicircle arc (dark side) + one terminator ellipse arc.
- `termCos = cos(phase × 2π)` drives the terminator x-radius. The sweep flags on both arcs flip at the quarter-moon boundary (phase 0.25/0.75) to correctly handle crescent vs gibbous shapes.
- **Do NOT revert** to the old approach of drawing the lit shape directly — it had incurable edge-case bugs at every quarter boundary.
- The component covers all 30 Hindu tithis correctly for any input phase (0–1).

### Ayanamsha
- Lahiri ayanamsha is calculated by exact sample date/time in `src/ayanamsha.js` and mirrored in `functions/ayanamsha.js`.
- Use `toSiderealLongitude(tropicalLongitude, date)` for sidereal conversion. Do **not** directly subtract `23.15` anywhere.
- Current helper is calibrated at J2000 (`23.853055°`) and advances by `50.290966 arcseconds/year`; keep full precision internally and round only for display.
- Tithi is unaffected in practice because it is Moon-Sun angular separation; Nakshatra, Yoga, Rashi/Navagraha, Masa, and solar ingress rules are affected.
- The live 2026-05-19 deployment also fixed Akshaya duplicate suppression, Adhik Vat Purnima labeling, Diwali 2037 fallback, and Makar Sankranti next-day observance after post-sunset ingress.

### Timing Precision
- Keep original event timestamps, including seconds/milliseconds, throughout calculations. `getDailyTimingRanges()` accepts and returns epoch milliseconds; full Panchang exposes raw ranges in `dailyTimings`.
- Round only a display copy to the nearest minute (30 seconds rounds forward), using `src/timeFormatting.js` and the tested backend mirror `functions/timeFormatting.js`. Display times explicitly in IST and derive accompanying event dates from the same rounded copy so midnight rollover is consistent.
- Never use display-rounded events for sunrise sampling, festival decisions, notification scheduling, or deduplication. Moonrise search/pairing and personalized birth-time handling are separate work.

### Personalized Birth Time
- The supported birthplaces are Indian cities. Interpret profile `dob` + `birthTime` as IST (`+05:30`) through `getBirthInstant()` in `src/profileMessages.js`, regardless of the device timezone.
- Existing stored values are entered clock dates/times; recompute their instant without rewriting or shifting the saved fields. Do not round birth instants for calculation. Settings labels the birth time as IST.
- Birth Rashi, Nakshatra and Pada remain geocentric calculations. The timezone fix does not add location-based chart calculations or change message templates.

### Moon Events On A Selected Date
- Home and public city pages use `src/moonEvents.js`: moonrise must be within the selected midnight-to-midnight IST day, excluding the next midnight. Never borrow tomorrow's moonrise to fill an absent event.
- If there is no moonrise, display “No moonrise on this date” and still show any moonset within that same civil day. If there is a moonrise, preserve the following-moonset pair and show its actual date, including next-day sets.
- Search errors must not be presented as a genuine absent event. This display policy does not change backend scheduler searches or festival moonrise-window rules.

---

## Deployment

For website changes, complete the [website design workflow](#website-design-workflow) through release approval first. Use the deployment commands below only after the project owner has reviewed the changes and explicitly approved the live release. This applies to pushes that trigger a Vercel deployment and to production Firebase deploys.

### Required calculation specification review before release

Before every production push or deployment that adds, changes or removes calculation logic, compare the approved implementation with the local [Chandra Calculation Specification](calculation-spec.private.html). This includes astronomy, calendar and festival rules, observance selection, city and time boundaries, precision, Muhurat, notification calculations, Learn dates and PDF data.

1. Update affected sections before release. Record source functions, inputs, formulas, time zones, boundaries, fallback and tie rules, exceptions and dated examples with city and tradition. Preserve a record of the implementation revision reviewed.
2. Trace affected outputs through the app, public city pages, backend, Learn and downloads. Document intended or observed differences explicitly. Investigate unexpected discrepancies and report them before release. Documentation review alone never authorizes changing calculation behaviour.
3. Run applicable regression tests, including relevant city, boundary and multi-year cases. For festival engine changes always run `npm run check:calendar-pdfs`. Review and regenerate affected files before accepting a new baseline. Report checks and unresolved limitations in the release summary.
4. Keep the specification local and private. Verify Git ignores it and it is absent from tracked files, staged changes, build outputs and deployment assets. Never commit, upload or publish its contents. If the private file is unavailable, report the gap before release and do not substitute a public copy.

### Required design system review for every live UI release

Before **every production push or deployment that changes the UI**, review the approved implementation against [Chandra Design System](chandra-design-system.html). Update the affected guidance and visual examples in the same release. Cover layout, breakpoints, interactions, states, accessibility and shared tokens where relevant. Replace conflicting guidance even when the change affects only one page. If the existing guidance already fully covers the change, record what was reviewed and why no edit was needed in the release summary.

Check the affected examples on mobile and desktop, including both sides of changed breakpoints. Run the applicable visual checks, `npm run check:radii` and `npm run check:typography`. Before pushing, verify that the release includes the documentation edits and any required assets. After deployment, compare the live UI with the guide and report the result. This review does not replace the owner's live-release approval.

### Platform: Vercel
- The app is deployed on **Vercel**.
- Vercel is connected to the **git repository** — pushing to the main branch triggers an automatic deployment.
- There is no `vercel.json` in the project (Vercel auto-detects Vite).

### Git Workflow
- The project uses **Git** for version control.
- The git remote is connected to Vercel for CI/CD.
- VS Code is the primary editor used by the developer.

### Deploy Steps (Frontend — Vercel)
After making and saving code changes:

```bash
# 1. Navigate to the project folder
cd "C:\Users\Shiv\OneDrive\Desktop\chandra-app"

# 2. Stage the changed files
git add <changed files>
# e.g. git add src/pages/Home.jsx src/components/MoonVisual.jsx

# 3. Commit with a descriptive message
git commit -m "Fix: <brief description of what changed>"

# 4. Push to trigger Vercel auto-deploy
git push
```

Vercel will automatically pick up the push and deploy to the live app within ~1 minute.

### Google Play / Trusted Web Activity
- Android package name: `app.chandrapanchang.chandra`.
- TWA verification is hosted at `https://chandrapanchang.app/.well-known/assetlinks.json`.
- The live `assetlinks.json` was added in git `832d343` using the Play App Signing SHA-256 fingerprint:
  `6F:A6:66:FB:48:A7:C4:B0:BF:88:51:2E:9E:9E:22:4A:9C:C1:71:3D:F7:24:82:C0:78:6B:82:E5:B8:89:D8:78`.
- Keep `public/.well-known/assetlinks.template.json` as the reusable template for future key rotations.
- For TWA verification, use the **Play App Signing key certificate SHA-256** from Play Console > Setup > App integrity. Do not use only the local upload-key fingerprint unless also verifying sideloaded/internal builds signed by that key.
- The live URL was verified after Vercel deployment and returned HTTP 200 with the expected package name and SHA-256.

### Deploy Steps (Backend — Firebase)
Required whenever `functions/index.js`, `functions/astroUtils.js`, or `firestore.rules` change:

```bash
cd "C:\Users\Shiv\OneDrive\Desktop\chandra-app"

# Deploy Cloud Functions + Firestore rules
firebase deploy --only functions,firestore:rules
```

**Both deploys are needed** whenever frontend and backend calculation logic change together. If only the frontend is pushed, moonrise reminders and observance/festival/eclipse sends may still use old backend logic.

### Running Backend Tests Locally
```bash
cd "C:\Users\Shiv\OneDrive\Desktop\chandra-app"
node functions/test-local.js
# Expected: 23 passed, 0 failed
```

### Build Command (Vite)
If a manual build is ever needed (e.g. to test the production bundle locally):
```bash
npm run build      # outputs to dist/
npm run preview    # preview the dist/ build locally
```

---

## Settings & State

- All user settings (city, lat, lon, language, calendarSystem, notifications) are persisted in **localStorage** under the key `chandra-settings`.
- Settings are managed via `SettingsContext.jsx` and accessed anywhere via `useSettings()`.
- Default city: **Bengaluru** (lat: 12.9716, lon: 77.5946).

## Subscription & Notifications

### Email Subscriptions (live)
- Subscriber data is stored in **Firebase Firestore** (`subscribers` collection).
- Each subscriber document contains: `id` (UUID), `name`, `email`, `city`, `lat`, `lon`, `calendarSystem`, `emailFrequency`, `active`, `subscribedAt`.
- `emailFrequency` values: `'all'` (default) | `'major'` | `'monthly'`.
- Unsubscribes are **soft-deletes** — document stays in Firestore with `active: false` and `unsubscribedAt` timestamp.
- Local state is mirrored in **localStorage** under `chandra-subscription` as the local source of truth.
- Security rules in `firestore.rules`: public creates + self-updates allowed; all reads and deletes blocked from client.
- `SubscriptionContext.jsx` exposes: `subscribe()`, `update()`, `updateFrequency()`, `unsubscribe()`.
- UI entry point: bell icon in top bar → `SubscribeSheet.jsx` bottom sheet.

### Push Notifications (frontend + backend live)
- Permission state managed in `Settings.jsx` via `Notification.requestPermission()`.
- Toggle prefs persisted in localStorage under `chandra-notif-prefs` and `chandra-notif-enabled`.
- FCM device registration in `notifications.js` — `initDevice(calendarSystem)`, `updateDevice()`, `deactivateDevice()` write to Firestore `devices` collection.
- In-app preview notification fires on permission grant — **no OS notification API used** (Chrome blocks `new Notification()` when a SW is registered).
- **Firebase Blaze plan is already active.**

**Device document schema (v2):**
```
{
  token, city, lat, lon,
  calendarSystem,           // "Amavasyant" | "Purnimant"
  notifPrefsVersion: 2,
  notifPrefs: {
    festivals: true,
    eclipses: true,
    moonrise: true,
    ekadashi: true
  },
  lastMoonriseNotificationKey,   // dedupe field written by backend
  lastMoonriseNotificationAt
}
```
- `setDoc(..., { merge: true })` is used — backend-written dedupe fields are never wiped by the frontend.

**Backend Cloud Functions (live — deployed 2026-05-19):**
- **Daily push** (`sendDailyPushNotifications`): groups devices by `lat,lon,calendarSystem`; calls `getDayInfo(calendarSystem)` per group; sends festival / observance / eclipse notifications. Uses `observanceAlertsEnabled()` to respect v2 opt-outs and migrate legacy `ekadashi:false` docs (treated as old default → notify).
- **Moonrise push** (`sendMoonrisePushNotifications`): runs every 15 minutes (`Asia/Kolkata`, `asia-south1` region); filters devices where `notifPrefs.moonrise !== false`; calculates moonrise per city group; fires if scheduler window is within 30 min before moonrise; deduplicates via `lastMoonriseNotificationKey`.
- **FCM batching fix**: batches now correctly send `tokens: batch` (was incorrectly re-sending the full token list on every slice).
- **Service worker payload fix** (`sw.js`): push handler now handles both flat and nested FCM payloads: `payload.notification || {}`, `payload.data || notification.data || {}`.

**To redeploy the backend after future backend/rules changes:**
```bash
firebase deploy --only functions,firestore:rules
```
Then deploy frontend/SW via normal git push (Vercel auto-deploys).

**Important**: Frontend changes go live through Vercel after pushing `main`; backend notification/date-calculation changes require the Firebase deploy command above.

### Automated Email (backend deployed — UI hidden)
- Subscriber data model is fully live in Firestore (`subscribers` collection).
- Subscription UI (bell button + Settings section) is **intentionally hidden** behind `ENABLE_SUBSCRIPTIONS = false` in `App.jsx` — all code retained, flip to `true` to re-enable.
- `sendDailyEmails` Cloud Function is deployed in `asia-south1`; it reads active subscribers, groups by city, filters by `emailFrequency`, and sends through Resend batch API.
- **Still gated**: subscription UI remains hidden until `ENABLE_SUBSCRIPTIONS` is flipped to `true`; verify Resend domain/API configuration before enabling public email alerts.
- Strategy: hybrid — pre-written festival stories + dynamically injected city-specific timing data.

### Analytics (live)
- GA4 analytics implemented in `analytics.js` — tracks page views and key events (subscribe, unsubscribe, notification_enabled, notification_disabled, city_changed).

### Panchang Timings (all live)
- Rahu Kaal, Yamagandam, Abhijit Muhurta, and Brahma Muhurta are all calculated and displayed in `Panchang.jsx`.

### Learn Page / Terminology Guide (live)
- `src/pages/LearnLibrary.jsx` provides the Topics panel, festival directory and articles. `src/pages/Learn.jsx` provides Panchang basics. Preserve the pre-rendered HTML, shareable article URLs and existing section links. See [Learn](chandra-design-system.html#learn-library) and [festival actions](chandra-design-system.html#festival-actions).
- Keep article references on HTTPS Indian government sites under `.gov.in`. Validate the rendered source lists with `npm run test:panchang-build` after building.
- It is reachable through hash deep links such as `#learn/pancha-anga`, `#learn/daily-timings`, `#learn/nakshatra`, `#learn/month-year`, `#learn/navagraha`, `#learn/festivals-events`, and `#learn/calendar-system`.
- Section-level `BookOpen` icon buttons are used instead of help icons beside every term:
  - Panchang accordions: Pancha Anga, Daily Timings, Nakshatra Details, Month & Year, Planetary Positions.
  - Calendar: Events in the viewed month.
  - Settings: Calendar System.
  - Settings resources and the shared header About modal: general "Learn Panchang basics" entry.
- The page includes collapsed reference accordions for 15 Tithi names (repeated across both Pakshas), 11 Karanas, 12 Rashis with English zodiac equivalents, 27 Nakshatras, and key monthly observances.
- Keep `calculation-spec.private.html` private. Update it when an approved change adds or revises a calculation. Use it as a source reference for Learn content, which should stay narrative, concise, and app-styled.

---

## Known Issues Fixed (History)

Merged homepage (2026-11): Day View and Panchang are now one Panchang landing page.
The current [navigation rules](chandra-design-system.html#navigation) apply across the app and public city and Learn pages. Legacy `#panchang`, `#home` and `#today` links open the merged page. My Day and
Personalize are hidden; saved profiles remain untouched. `PanchangMoon.jsx` places
the sunrise moon image, moonrise and moonset at the top of Pancha Anga with uniform
column gaps. The separate Cosmos card, visible phase text and illumination are removed;
the shared moon-event helper and dated IST presentation are preserved.

`PanchangPreferences.jsx` changes city and calendar system on-page. Apply uses
`updateSettings({ city, lat, lon, calendarSystem, usingGps })` as one atomic update;
the original `(key, value)` form remains supported. Cancel/Escape discards drafts and
the selected date is preserved. Settings stays mounted with its existing feature-gated
notification sync. All six accordions default open; subsequent choices persist as
`{ version: 2, sections }` under `chandra-panchang-accordion`. Pre-merge saved closed
states do not override this release's defaults. Approved layout/card-height rules
are in the design system. Public city/Learn URLs and sitemap entries are retained.

| Date Fixed | Issue | File(s) Changed |
|---|---|---|
| 2026-12 | The Events month-and-year picker uses a 12px caret inset on the Year dropdown. The Year field sits above the scrolling month list with clearance below the dialog header for the full focus outline. | `src/components/DatePickerSheet.jsx`, `tests/events-layout.browser.mjs` |
| 2026-12 | Inline accordions, the city editor and sliding selection highlights use 200ms transitions. Upcoming events, responsive filters and date pickers use 300ms. Reduce Motion makes these state changes immediate. | `src/index.css`, `src/components/ui/Disclosure.jsx`, `src/components/ui/BottomSheet.jsx`, `chandra-design-system.html` |
| 2026-12 | Panchang groups the next six distinct dates with events from today in IST across month boundaries. Selecting a date keeps the list stable. A passed date drops out and the next event date is added at the bottom. Upcoming events sits at the left on desktop, below the date navigator on smaller screens, and starts collapsed on mobile. The Panchang and Muhurat header edges align with their shared centered 1120px page shell. | `src/components/PanchangUpcoming.jsx`, `src/pages/Panchang.jsx`, `src/pages/Panchang.css`, `src/pages/Muhurat.css`, `src/pages/Calendar.css`, `chandra-design-system.html` |
| 2026-12 | Events uses 16px from the month controls to the filters and 24px before results or the empty state. Expanded observances form a separate row and retain 8px chip gaps. Enlarged text gets a full-width month control and stacked date and event details. Events shares Calendar’s dropdown caret and date-summary spacing. | `src/pages/Events.css`, `src/pages/Calendar.css`, `src/components/DateStrip.jsx`, `src/index.css`, `tests/events-layout.browser.mjs` |
| 2026-12 | Calendar Grid/List, Muhurat Year/List, and the three Calendar PDF option groups share the segmented-control track, selected treatment, and 44px tap targets. Calendar and PDF selects use a 12px caret inset. Calendar results align with the header, and PDF option rows stack at enlarged text sizes. The Interactive Controls design system section documents action, field, and selection patterns. | `src/index.css`, `src/pages/Calendar.jsx`, `src/pages/Calendar.css`, `src/pages/Muhurat.jsx`, `src/pages/Muhurat.css`, `src/components/CalendarDownloads.jsx`, `src/components/CalendarDownloads.css`, `chandra-design-system.html` |
| 2026-12 | Calendar uses 16px between the month bar and toolbar, 24px before Grid or List results, 8px inside List date groups, and 32px before the PDF section. Calendar uses List when the seven-column Grid cannot fit readable 44px date targets, retaining the preferred view and keyboard focus on resize. The Calendar date summary uses 24px between groups. | `src/pages/Calendar.jsx`, `src/pages/Calendar.css`, `src/components/CalendarDaySummary.jsx`, `src/components/CalendarDownloads.css`, `tests/calendar-layout.browser.mjs` |
| 2026-12 | Panchang uses 24px from the date strip to the first content group, 32px between major groups, 16px between cards and 24px between desktop columns. At enlarged text sizes the city selector can move onto its own row. Today stays aligned with the date and day arrows, with a compact date label when space is tight. Accordion headings and icon actions retain 44px tap targets. | `src/pages/Panchang.jsx`, `src/pages/Panchang.css`, `src/components/DateStrip.jsx` |
| 2026-12 | Muhurat Year and List use 32px between stacked Filters and results, 24px between desktop columns, and 24px between the results summary and the first card or row. Date details use 8px between timings and source, 16px between ceremonies and 24px before closing guidance. The responsive calendar keeps full date tap targets. | `src/pages/Muhurat.css` |
| 2026-12 | Muhurat uses the primary white title color and an underlined, borderless Clear dates button with a 44px tap target. The date controls and Clear dates form one group, with 8px inside filter groups and 24px between groups. Mobile navigation uses the same 4px tab gap as desktop across the app, public city pages and public Learn. | `src/pages/Muhurat.jsx`, `src/pages/Muhurat.css`, `src/pages/Calendar.css`, `src/pages/CityPanchang.css`, `src/pages/PublicLearn.css` |
| 2026-12 | Muhurat dropdown carets share a 12px right inset, and the fields fit long city and calendar names from compact mobile to wide desktop. Filters show Date range, Calendar type, and Occasion type in that order, with a single active Tamil Solar option. Apply filters sits below Occasion type and accepts an empty date range. Date fields, the Year/List toolbar, and highlighted calendar dates use consistent spacing. Verified in Chrome at 22 viewport sizes. | `src/pages/Muhurat.jsx`, `src/pages/Muhurat.css`, `tests/muhurat.browser.mjs` |
| 2026-12 | Calendar and Events use the same dark loading screen as Panchang. Their monthly snapshots and Calendar PDF links remain available with JavaScript disabled. | `scripts/prerender-app-pages.mjs`, `tests/bengaluru-build.test.mjs` |
| 2026-12 | The homepage and `/panchang` display Chandra’s dark background until React mounts. The build-time Panchang snapshot remains available when JavaScript is disabled. | `index.html`, `scripts/prerender-app-pages.mjs`, `tests/bengaluru-build.test.mjs` |
| 2026-11 | Events adds one Gregorian month of festivals, vrats and eclipses. Calendar, its date summary and Panchang highlights use the same display-tradition records. Festival and vrat entries can share a date, local sunset determines Pradosh, and Smarta Ekadashi accounts for skipped or repeated tithis. | `src/calendarEvents.js`, `src/pages/Events.jsx`, `src/pages/Calendar.jsx`, `src/pages/Panchang.jsx`, `tests/shared-panchang.test.mjs` |
| 2026-11 | Calendar day summaries show tithi end times in IST from one local sunrise to the next, including tithis that occur entirely between sunrises and end times after midnight. Grid and List retain the sunrise label. Every supported city is covered by regression tests for the November and December sequences. | `src/pages/Calendar.jsx`, `src/pages/Calendar.css`, `src/panchangCalculations.js`, `tests/shared-panchang.test.mjs` |
| 2026-11 | Added Aadi Perukku, Rama Navami, Raksha Bandhan and regional Ganesh Chaturthi names to the regional calendar catalogs. Tamil solar month starts pair mean Lahiri with mean solar longitude and use local sunset. Regional lunar festivals use exact tithi and ritual-window overlap. The audit includes 2026–2036 and verifies all Tamil month starts in Chennai and Madurai against Swiss Ephemeris. | `src/tamilSolarCalendar.js`, `src/regionalFestivalDates.js`, `src/regionalCalendar.js`, `tests/shared-panchang.test.mjs`, `docs/calendar-festival-verification.md` |
| 2026-11 | Calendar Grid and List show regional months and festival entries on the dates. Shared festivals remains the default. Tamil Solar, Telugu Amavasyant and Ujjain Purnimant select month boundaries and a regional festival catalog while retaining the selected calculation city. Reference coverage and deferred festival rules are recorded in `docs/calendar-festival-verification.md`. | `src/regionalCalendar.js`, `src/pages/Calendar.jsx`, `src/pages/Calendar.css`, `src/pages/Panchang.jsx` |
| 2026-11 | Made the Panchang homepage common to both lunar systems. The city editor retains search and GPS, and Month & Year shows separate Amavasyant and Purnimant rows with Adhik Masa identified from consecutive new moons. Day’s Highlight uses the shared festival catalog. | `src/pages/Panchang.jsx`, `src/components/PanchangPreferences.jsx`, `src/components/PanchangPreferences.css`, `src/panchangCalculations.js`, `tests/shared-panchang.test.mjs` |
| 2026-11 | Corrected Calendar List’s gold date highlight to follow lunar month starts. Comparing consecutive sunrise Pakshas marks the first day of the new Masa in Amavasyant or Purnimant, including starts after skipped Pratipada or on the first Gregorian date shown. | `src/pages/Calendar.jsx`, `src/pages/Calendar.css`, `chandra-design-system.html` |
| 2026-11 | Calendar List uses Mist Grey for completed dates, bold gold for the first date of the month, and bold blue for Amavasya and Purnima. Day status follows IST and refreshes with the app’s daily rollover. | `src/App.jsx`, `src/pages/Calendar.jsx`, `src/pages/Calendar.css`, `chandra-design-system.html` |
| 2026-11 | Fixed incorrect Chaitra fallback around Purnima. Panchang, Calendar List and legacy Day View use the same local sunrise snapshot for displayed Tithi and Masa. If the phase search fails, Masa is unavailable. Verified both calendar systems, including Bengaluru on 2027-02-21 (Magha in Amavasyant, Phalguna in Purnimant). | `src/panchangCalculations.js`, `src/pages/Panchang.jsx`, `src/pages/Calendar.jsx`, `src/pages/Home.jsx`, `tests/shared-panchang.test.mjs` |
| 2026-11 | Added Use my location as the tenth homepage city-selector option after the nine featured cities. GPS selects the nearest supported city into the draft; Apply atomically saves city/coordinates/system/GPS source, while Cancel/Escape discards it. Loading, permission/unavailable/timeout errors and stale callbacks are handled without changing saved settings. Manual city choices cancel pending detection. Non-featured selected cities appear in a separate full-width row, keeping the main grid balanced. | `src/components/PanchangPreferences.jsx`, `src/components/PanchangPreferences.css`, `src/locationUtils.js` |
| 2026-11 | Hid Settings from app and public city/Learn navigation behind `ENABLE_SETTINGS = false`. Navigation now shows Panchang and Calendar; legacy `#settings` links return to Panchang. Settings/profile code and saved preferences remain intact for future features. City/system selectors and header About/Privacy remain available; GPS detection is retained in the hidden Settings screen. | `src/featureFlags.js`, `src/App.jsx`, `src/pages/CityPanchang.jsx`, `src/pages/PublicLearn.jsx` |
| 2026-11 | Added the approved vertical-ellipsis header menu to the app, all public city pages and public Learn. About opens a centered, scrollable native dialog with app/version/data-source/calculation details, a close button, keyboard focus loop and focus restoration. Privacy continues to open `/privacy.html` in the same tab. Settings now keeps city links and Learn/Privacy shortcuts without duplicate About facts. Date/Calendar scroll state and public-page rendering are preserved. | `src/components/HeaderMenu.jsx`, `src/components/HeaderMenu.css`, `src/App.jsx`, `src/pages/CityPanchang.jsx`, `src/pages/CityPanchang.css`, `src/pages/PublicLearn.jsx`, `src/pages/Settings.jsx`, `src/pages/Settings.css`, `chandra-design-system.html` |
| 2026-11 | Replaced Panchang identity icons with the approved shared book-and-swastika mark in app navigation, Calendar date actions, public city/Learn navigation, Panchang loading/error presentation and the retained legacy Day View heading. Shared 24px grid and normalized book bounds match the standard Calendar icon; existing per-context sizes, inherited colors, 1.75 outline and lighter 1.25 symbol are preserved. | `src/components/PanchangIcon.jsx`, `src/App.jsx`, `src/pages/Calendar.jsx`, `src/pages/CityPanchang.jsx`, `src/pages/PublicLearn.jsx`, `src/pages/Panchang.jsx`, `src/pages/Home.jsx`, `chandra-design-system.html` |
| 2026-11 | Calendar events now open the existing Panchang summary modal in both Grid and List instead of jumping to a list date. Each list row includes a 44px Panchang clock-icon action with a date-specific accessible label, opening the full Panchang for that date directly. Event selections preserve the active tab and list scroll position; compact rows and independent scrolling are retained. | `src/pages/Calendar.jsx`, `src/pages/Calendar.css`, `chandra-design-system.html` |
| 2026-11 | Month & Year now expands when the right Panchang column is shorter, aligning its bottom with the left column. Sunrise & Sunset continues to fill a shorter left column; Pancha Anga, Daily Timings and Nakshatra Details retain content height. Collapsed cards and mobile cards stay at natural height. | `src/pages/Panchang.css`, `chandra-design-system.html` |
| 2026-11 | Fixed stretched Daily Timings and Nakshatra Details cards on tablet/desktop. Both Panchang columns now stack independently with content-height cards; only expanded Sunrise & Sunset grows if needed to fill a shorter left column. Collapsed cards and the mobile reading order retain their natural height. | `src/pages/Panchang.css`, `chandra-design-system.html` |
| 2026-11 | Integrated the moon image, moonrise and moonset at the top of Pancha Anga before the five limbs. Removed the separate Cosmos card, phase text and illumination. Uniform compact spacing, existing moon rendering, IST event dates, absent-rise handling, following-moonset pairing and accordion controls are preserved. Approved for production deployment. | `src/components/PanchangMoon.jsx`, `src/pages/Panchang.jsx`, `src/pages/Panchang.css`, `chandra-design-system.html` |
| 2026-11 | Added Calendar Grid/List switching with compact daily sunrise Pancha Anga and Masa rows. Selecting List starts at today for the current month and the 1st for other months. Dates and Events scroll independently; mobile tabs retain their scroll positions, and selecting an event in List jumps to its date. Short windows and enlarged text fall back to natural page scrolling. Build, shared-calculation regressions and responsive browser checks passed, including month-end positioning. Approved for production deployment. | `src/pages/Calendar.jsx`, `src/pages/Calendar.css`, `src/App.jsx` |
| 2026-11 | Day's highlight now shows event descriptions, eclipse timings and observance guidance upfront. Removed the details dropdown and duplicate event headings/monthly observance guidance. | `src/pages/Panchang.jsx`, `src/pages/Panchang.css` |
| 2026-11 | Moved Cosmos below the main Panchang grid (ending with Month & Year) and immediately above Planetary Positions on every screen size. | `src/pages/Panchang.jsx` |
| 2026-11 | Fixed the Panchang city-search focus ring outlining only the inner input. The shared blue focus ring now follows the entire search control, including its icon, through focus-within; the redundant inner outline is suppressed only for this field. | `src/components/PanchangPreferences.css` |
| 2026-11 | Merged Day View and Panchang into the Panchang landing page with three-item navigation, larger evenly spaced Cosmos, coordinated highlights, all-expanded accordions, matched two-column card heights and an inline city/calendar editor. Apply saves shared settings atomically; Cancel/Escape discards drafts. Profiles and astronomy rules are preserved. | `src/App.jsx`, `src/pages/Panchang.jsx`, `src/pages/Panchang.css`, `src/components/PanchangCosmos.jsx`, `src/components/PanchangPreferences.jsx`, `src/SettingsContext.jsx` |
| 2026-11 | Added a Sunrise & Sunset accordion immediately after Pancha Anga in Panchang, using existing raw sunrise/sunset events and shared nearest-minute IST presentation. At 768px and above, Pancha Anga and solar timings stack on the left; Daily Timings, Nakshatra Details and Month & Year stack on the right; Navagraha remains below both. New accordion state participates in saved settings and Expand/Collapse All. Responsive browser review completed at eight widths from 320px to 1440px; no horizontal overflow and the requested column grouping is preserved. | `src/pages/Panchang.jsx`, `src/pages/Panchang.css`, `src/panchangCalculations.js`, `chandra-design-system.html` |
| 2026-11 | Fixed no-moonrise dates borrowing the following day's rise in Home and hiding the same-day moonset on public pages. Shared IST moon-event helper now keeps the rise absent, displays the selected day's moonset independently, and preserves dated following-moonset pairing when a rise exists. Bengaluru 2026-12-01 shows no moonrise and moonset 12:27 PM IST. | `src/moonEvents.js`, `src/pages/Home.jsx`, `src/pages/CityPanchang.jsx`, `src/cityPanchang.js`, `tests/moon-events.test.mjs` |
| 2026-11 | Fixed birth profiles changing with the device timezone: interpret entered Indian birth dates/times explicitly as IST, reject invalid dates/times, preserve stored profile fields, and label birth time as IST in Settings. Tested exact UTC instants, existing IST behavior and identical Moon profiles/messages across six device timezones. | `src/profileMessages.js`, `src/pages/Settings.jsx`, `tests/profile-timezone.test.mjs` |
| 2026-11 | Removed premature whole-minute truncation from daily timings; keep full timestamps through slot calculations and round only at presentation. Standardized app/city sunrise, sunset, moon events, transition windows, eclipse peaks and notification/email text to nearest-minute IST display with matching event dates at midnight rollover. Updated the private calculation reference locally without publishing it. | `src/panchangAnga.js`, `src/panchangCalculations.js`, `src/timeFormatting.js`, `src/pages/Home.jsx`, `src/pages/Panchang.jsx`, `src/pages/CityPanchang.jsx`, `src/cityPanchang.js`, `functions/timeFormatting.js`, `functions/index.js`, `functions/emailTemplates.js`, `tests/timing-precision.test.mjs` |
| 2026-11 | Extracted full Panchang calculations into a reusable module and connected Home, Calendar and public city pages to shared sunrise Pancha Anga and daily timing rules. Calendar day summaries now use the established Karana sequence instead of their incorrect modulo-11 formula. Existing full Panchang outputs, sunrise Tithi, display Masa and festival rules are preserved; added regression fixtures and shared-calculation tests. | `src/panchangCalculations.js`, `src/panchangAnga.js`, `src/cityPanchang.js`, `src/pages/Home.jsx`, `src/pages/Calendar.jsx`, `src/pages/Panchang.jsx`, `tests/shared-panchang.test.mjs`, `docs/shared-panchang-calculations.md` |
| 2026-05 | Sep 14 showing Tritiya instead of Chaturthi — tithi was sampled at midnight instead of sunrise/noon | `Home.jsx`, `moonUtils.js` |
| 2026-05 | Full moon visual rendering as new moon — waning phase used `cos` instead of `sin` for terminator rx | `MoonVisual.jsx` |
| 2026-05 | Full moon rendering as half moon (and other phase errors) — entire MoonVisual rewritten with shadow-overlay approach; adds lunar maria texture, radial gradient, earthshine hint, and glow | `MoonVisual.jsx` |
| 2026-05 | Moon always appeared dark — SVG gradient attributes had invalid "px" suffix in userSpaceOnUse mode; browsers silently fall back to black fill | `MoonVisual.jsx` |
| 2026-05 | All 30 moon phase shapes wrong — terminator arc sweep flags were inverted for all four phase types (waxing/waning × crescent/gibbous); fixed by swapping 0↔1 in terminatorSweep logic | `MoonVisual.jsx` |
| 2026-05 | Added Pratipada alternate name: now shown as "Pratipada (Prathama)" in all tithi arrays | `moonUtils.js`, `Panchang.jsx` |
| 2026-05 | Added Yamagandam to Panchang Daily Timings (slot order [Sun–Sat]: 5,4,3,2,1,6,7; same 8-slot day division as Rahu Kaal) | `Panchang.jsx` |
| 2026-05 | Tab switch preserved scroll position — added window.scrollTo(0,0) to all four nav buttons | `App.jsx` |
| 2026-05 | Empty calendar leading tiles had yellow border/bg — null day cells now render as transparent divs with no styling | `Calendar.jsx` |
| 2026-05 | "Coming Soon" language buttons were focusable/clickable — added disabled + aria-disabled attributes | `Settings.jsx` |
| 2026-05 | Fixed bottom nav obscuring page content — added pb-28 to all four page root containers | `Home.jsx`, `Calendar.jsx`, `Panchang.jsx`, `Settings.jsx` |
| 2026-05 | Added persistent top bar (🌙 Chandra logo + bell icon) and subscription system — SubscriptionContext, SubscribeSheet, Google Apps Script backend | `App.jsx`, `main.jsx`, `SubscriptionContext.jsx`, `SubscribeSheet.jsx`, `Settings.jsx` |
| 2026-05 | Added lunar and solar eclipse support — eclipseUtils.js calculates all eclipses for a year using astronomy-engine; EclipseIcons.jsx has blood moon + corona SVG icons; Calendar and Panchang both show eclipse details | `eclipseUtils.js`, `EclipseIcons.jsx`, `Calendar.jsx`, `Panchang.jsx` |
| 2026-05 | Restructured three-tab navigation to eliminate overlap — Today is now purely the moon screen (visual + moonrise/moonset + tappable Today's Highlight strip); Calendar is now a pure planning grid (tapping any day navigates directly to Panchang with that date pre-selected); Panchang is the single source of truth for any date | `App.jsx`, `Home.jsx`, `Calendar.jsx`, `Panchang.jsx` |
| 2026-05 | Home highlight strip now always visible — shows eclipse → festival → tithi/paksha fallback on plain days; Calendar day tap now opens a bottom-sheet modal with Pancha Anga summary + "View Full Panchang" CTA instead of navigating directly | `Home.jsx`, `Calendar.jsx` |
| 2026-05 | Migrated subscription backend from Google Apps Script to Firebase Firestore — subscribers now stored as individual documents with full data model; soft-delete unsubscribe; security rules block client reads | `src/firebase.js` (new), `src/SubscriptionContext.jsx`, `firestore.rules` (new) |
| 2026-05 | WCAG 2.1 AA accessibility + design system token migration — removed user-scalable=no viewport restriction; added Tailwind chandra colour tokens + CSS custom properties; global :focus-visible ring (#8EA8FF); skip-to-content link; prefers-reduced-motion rule; ARIA roles/labels/live regions across all pages; keyboard trap fixes (Escape key + focus-on-open) for all bottom sheets and modals; min 44×44px touch targets on all interactive elements; role="switch"+aria-checked on all toggles; role="dialog"+aria-modal on DatePickerSheet, SubscribeSheet, Calendar day modal | `index.html`, `tailwind.config.js`, `src/index.css`, `src/App.jsx`, `src/pages/Home.jsx`, `src/pages/Calendar.jsx`, `src/pages/Panchang.jsx`, `src/pages/Settings.jsx`, `src/components/MoonVisual.jsx`, `src/components/DatePickerSheet.jsx`, `src/components/SubscribeSheet.jsx`, `src/components/InstallPrompt.jsx` |
| 2026-05 | UI chrome emoji replaced with Lucide React icons throughout — Bell (notifications), MapPin (location), Globe (language), CalendarIcon (calendar system/vara), Clock (panchang), Moon (tithi), Star (nakshatra), Sun (sun longitude), Sunrise, Sparkles (auspicious), AlertTriangle (inauspicious), Timer (durations), SettingsIcon (settings heading), CalendarDays (date picker); moon phase emoji 🌑🌒🌓🌔🌕🌖🌗🌘 intentionally retained (no Lucide equivalents); Karana "½" string retained | `src/App.jsx`, `src/pages/Home.jsx`, `src/pages/Calendar.jsx`, `src/pages/Panchang.jsx`, `src/pages/Settings.jsx`, `src/components/DatePickerSheet.jsx` |
| 2026-05 | Toggle redesigned to standard pill+thumb pattern — 44×26px track, 20×20px circular thumb, gold #DDBB6A active colour, spring easing cubic-bezier(0.34,1.56,0.64,1); SubToggle at 36×20px; design system HTML updated with anatomy diagram and emoji/icon policy rules | `src/pages/Settings.jsx`, `chandra-design-system.html` |
| 2026-05 | Fixed Rahu Kaal slot order — was off by 1 for every weekday; corrected to Drik Panchang order `[8,2,7,5,6,4,3]` | `Panchang.jsx` |
| 2026-05 | Fixed Yamagandam slot order — Friday/Saturday were swapped; corrected to `[5,4,3,2,1,7,6]` | `Panchang.jsx` |
| 2026-05 | Fixed hardcoded 6AM/6PM sunrise/sunset — all timings now use actual calculated values via `getSunsetForDate()` | `moonUtils.js`, `Panchang.jsx` |
| 2026-05 | Nakshatra transition times now show actual datetime (date + time) including real end time for nakshatras continuing past midnight (30h secondary scan) | `Panchang.jsx` |
| 2026-05 | Home moonrise/moonset now shows date alongside time (for cases where event falls on next day) | `Home.jsx` |
| 2026-05 | Panchang tab kept mounted with CSS display:none — eliminates loading flash on tab switch | `App.jsx` |
| 2026-05 | Calendar + DatePickerSheet: swipe left/right to navigate months; tap month/year heading opens jump picker (201-year range 1926–2126); Calendar day modal Lucide icons | `Calendar.jsx`, `DatePickerSheet.jsx` |
| 2026-05 | Panchang tab restructured as 5 collapsible accordion sections — Pancha Anga, Daily Timings, Nakshatra Details, Month & Year, Planetary Positions; all expanded by default; state persisted in localStorage under `chandra-panchang-accordion`; Collapse All / Expand All toggle | `Panchang.jsx` |
| 2026-05 | Added Samvatsara (60-year Jupiter cycle) to Month & Year section — calculated from Ugadi anchor (Krodhi=38th, 2024); current year (post-Ugadi 2026) = Parabhava | `Panchang.jsx` |
| 2026-05 | Added Masa (lunar month name), Ritu (6 Hindu seasons), and Ayana (Uttarayana/Dakshinayana) to Month & Year section; Masa differentiates Amavasyant vs Purnimant during Krishna Paksha | `Panchang.jsx` |
| 2026-05 | Expanded Planetary Positions to all 9 Navagraha — Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn, Rahu (mean ascending node), Ketu (South Node); sidereal longitudes with Rashi name | `Panchang.jsx` |
| 2026-05 | WCAG accessibility pass — hidden overlays exposed to AT (inert + aria-hidden on inactive sheets); focus trap in SubscribeSheet + DatePickerSheet; full ARIA combobox/listbox/keyboard-nav on all city search inputs; form semantics (id/htmlFor, autocomplete, aria-invalid, aria-describedby); date picker day button labels + close buttons; triggerRef focus restoration on all bottom sheets | `App.jsx`, `SubscribeSheet.jsx`, `DatePickerSheet.jsx`, `DateStrip.jsx`, `Settings.jsx` |
| 2026-05 | Contrast pass — all text-gray-500/gray-600 (failing 4.5:1 WCAG AA) upgraded to text-gray-400 across all pages and components | `Home.jsx`, `Calendar.jsx`, `Panchang.jsx`, `Settings.jsx`, `InstallPrompt.jsx`, `SubscribeSheet.jsx`, `DatePickerSheet.jsx` |
| 2026-05 | GPS location flow — "Use my location" button in Settings snaps to nearest city via haversine; usingGps flag stored in settings; GPS active banner shown in Settings City section; Home header shows blue LocateFixed icon + "GPS — CityName" indicator when usingGps is true; selecting any city manually clears usingGps | `SettingsContext.jsx`, `Settings.jsx`, `Home.jsx` |
| 2026-05 | Offline banner — `OfflineBanner.jsx` slides in below the top bar when device goes offline; reassures user that all calculations work without internet; shows brief "Back online" green flash on reconnect; hidden when subscribe sheet is open | `src/components/OfflineBanner.jsx`, `App.jsx` |
| 2026-05 | Home moon calc error state — replaced bare red text with a friendly card (🌑, explanation text, "Try again" button that resets loading state and retries calculation) | `Home.jsx` |
| 2026-05 | Calendar + DatePickerSheet: swipe left/right to navigate months; tap month/year heading opens jump picker (201-year range 1926–2126); Calendar day modal Lucide icons | `Calendar.jsx`, `DatePickerSheet.jsx` |
| 2026-05 | Calendar selection behaviour overhauled — today always shows amber/gold highlight; swiping or using month arrows clears any selection (no ghost indigo carry-over); indigo selection only appears after explicit tap; festival list renamed "Festivals in [Month]" and now shows all festivals of the viewed month (no >= today filter, no slice cap) | `Calendar.jsx` |
| 2026-05 | Festival data migration — replaced hard-coded DATED_FESTIVALS_2026 with ANNUAL_FESTIVALS (27 major festivals defined by masa+paksha+tithi rules, works for any year); added getMasaForDate() to moonUtils.js using Amavasyant ending-Amavasya convention; added getSolarFestivalsForDate() for Makar Sankranti; added type:'major'/'observance' field; calendar grid shows emoji for major festivals, amber dot for observances; added missing festivals: Janmashtami, Raksha Bandhan, Akshaya Tritiya, Dhanteras, Govardhan Puja, Bhai Dooj, Chhath Puja, Nag Panchami, Sharad Purnima, Dev Diwali, Guru Purnima, and more; corrected Maha Shivaratri masa to Magha (Amavasyant); Janmashtami masa corrected to Shravana (Amavasyant); added Chaitra Navratri Begins and Maha Navami | `moonUtils.js`, `festivals.js`, `Calendar.jsx`, `Home.jsx` |
| 2026-05 | Festival engine rewritten with window-based ritual evaluation (git `67509fb`) — fixed multiple date offsets caused by simple sunrise-tithi matching; each festival now declares its traditional decision window (sunrise/madhyahna/aparahna/pradosh/nishita/moonrise/day); Diwali cluster (Karwa Chauth, Dhanteras, Diwali) now uses amantaMasa+purnimantaMasa dual field to correctly place these festivals in the October/November Krishna Paksha boundary; Calendar.jsx and Home.jsx updated to pass lat/lon to getFestivalsForDate; all 2026 dates verified against drikpanchang for Bengaluru/Amavasyant | `festivals.js`, `Calendar.jsx`, `Home.jsx` |
| 2026-05 | Adhik Vat Purnima labeled separately (git `dc5b600`) — intercalary Jyeshtha in 2026 produces two Purnima candidates; May 31 now labeled "Adhik Vat Purnima Vrat", Jun 29 is the principal "Vat Purnima Vrat" | `festivals.js` |
| 2026-05 | Purnimant Krishna Paksha regression fix (git `7a11a21`) — festival engine was comparing getMasaForDate() (always Amavasyant) directly against Purnimant masa names, causing Diwali to shift to Dec 8 and Vat Savitri to Jun 15; fixed by adding getCalendarMasaForRule() which advances Amavasyant masa by one for Purnimant users during Krishna Paksha; Dhanteras changed to pradoshOrSunrise + firstOccurrence:true to handle 2029 edge case where Trayodashi ends before Pradosh; 2026–2030 multi-year sweep verified | `festivals.js` |
| 2026-05 | Day View tithi mismatch fixed (git `6653cb6`) — Home.jsx previously overrode sunrise tithi with noon tithi when they differed, causing Day View to show the wrong tithi on boundary days (e.g. May 17 showed Amavasya instead of Pratipada); fixed by replacing the divergent logic with a direct call to the shared `getTithiAtSunrise()` helper from `moonUtils.js`; Panchang and Day View now always agree | `src/pages/Home.jsx` |
| 2026-05 | Day View/Panchang Amavasya boundary fix shipped live — Day View moon phase and illumination now sample at local sunrise instead of midnight; Panchang display uses shared `getTithiAtSunrise()`; MoonVisual labels Amavasya only on the waning-side 30th tithi boundary so May 16 2026 remains Amavasya and May 17 2026 shows Pratipada/Waxing Crescent. Deployed to production via Vercel (`chandrapanchang.app`) after preview approval. | `src/pages/Home.jsx`, `src/pages/Panchang.jsx`, `src/components/MoonVisual.jsx` |
| 2026-05 | Subscription UI hidden-state fix shipped live — moved `ENABLE_SUBSCRIPTIONS` to shared `featureFlags.js`; App no longer mounts `SubscribeSheet` while subscriptions are disabled; Settings uses the same flag so existing local subscriber state no longer surfaces "Subscribed", "Manage", or Email Alerts UI. Subscriber data is preserved; no localStorage clearing or Firestore unsubscribe writes. Deployed to production via Vercel (`chandrapanchang.app`) after preview approval. | `src/featureFlags.js`, `src/App.jsx`, `src/pages/Settings.jsx` |
| 2026-05 | Push notification system completed and deployed — (1) `initDevice()` now accepts and stores `calendarSystem`; device docs upgraded to schema v2 with `notifPrefs.moonrise`, `notifPrefs.ekadashi`, `notifPrefsVersion:2`; (2) Settings default prefs changed to all-true; `calendarSystem` passed to `initDevice()`; moonrise + ekadashi synced on toggle; (3) Service worker push handler fixed to support both flat and nested FCM payloads; (4) FCM batching bug fixed (was re-sending full token list instead of current batch); (5) Added `sendMoonrisePushNotifications` Cloud Function (every 15 min, 30-min lookahead, deduped); (6) Daily push now groups by `lat,lon,calendarSystem` and uses `observanceAlertsEnabled()` to migrate legacy `ekadashi:false` documents; (7) `astroUtils.js` `getDayInfo()` now forwards `calendarSystem` to festival resolution; (8) Firestore rules updated to allow `calendarSystem` and `notifPrefsVersion` fields on device docs. Backend deployed live on 2026-05-19 with `firebase deploy --only functions,firestore:rules`. | `src/notifications.js`, `src/pages/Settings.jsx`, `src/sw.js`, `functions/index.js`, `functions/astroUtils.js`, `firestore.rules` |
| 2026-05 | Date-sensitive Lahiri ayanamsha shipped live (git `0642982`) — replaced fixed `23.15°` sidereal subtraction with `toSiderealLongitude(tropicalLon, date)` helpers in frontend/backend; fixed Akshaya Tritiya duplicate on 2026-05-19, restored Adhik Vat Purnima Vrat on 2026-05-31, restored Diwali on 2037-11-07, and moved Makar Sankranti to the next sunrise day when Makara ingress occurs after local sunset (e.g. 2027-01-15). Verified `node functions/test-local.js` = 23 passed, `npm.cmd run build` passed, frontend/backend 2027-2037 parity sweep passed; pushed to `main`, Vercel live bundle `assets/index-XaBaFMa8-r2.js` served HTTP 200, and Firebase Functions + Firestore rules deployed on 2026-05-19. | `src/ayanamsha.js`, `functions/ayanamsha.js`, `src/moonUtils.js`, `src/festivals.js`, `src/pages/Calendar.jsx`, `src/pages/Panchang.jsx`, `functions/astroUtils.js`, `functions/test-local.js` |
| 2026-05 | Google Play TWA Digital Asset Links shipped live — added `public/.well-known/assetlinks.json` and reusable template for package `app.chandrapanchang.chandra`, using the Play App Signing SHA-256 fingerprint `6F:A6:66:FB:48:A7:C4:B0:BF:88:51:2E:9E:9E:22:4A:9C:C1:71:3D:F7:24:82:C0:78:6B:82:E5:B8:89:D8:78`; committed as git `832d343`, pushed to `main`, and verified `https://chandrapanchang.app/.well-known/assetlinks.json` returns HTTP 200 with the expected package and fingerprint. | `public/.well-known/assetlinks.json`, `public/.well-known/assetlinks.template.json` |
| 2026-05 | Top-bar Chandra logo/icon was static on the live app and did not return users to Day View; changed it to an accessible button that calls the existing home navigation handler. | `src/App.jsx` |
| 2026-05 | Closed-testing Android install/splash logo mismatch fixed — synced the Bubblewrap/TWA wrapper to the new logo system by regenerating native launcher, maskable, notification, and splash PNG resources from `public/icons`; updated embedded Android web manifest maskable icon paths; updated `twa-manifest.json` maskable/monochrome icon URLs; bumped Android version to `1.0.1` / version code `2` so Play can deliver the corrected build to testers. | `android/twa-manifest.json`, `android/app/build.gradle`, `android/app/src/main/res/raw/web_app_manifest.json`, `android/app/src/main/res/mipmap-*/*`, `android/app/src/main/res/drawable-*/*` |
| 2026-05 | Play upload artifact signing note — `./gradlew :app:bundleRelease` can produce `app-release.aab` without an explicit Gradle signing config; Google Play rejects unsigned AABs. For closed testing uploads, use the signed artifact generated with the local upload keystore, currently `android/app/build/outputs/bundle/release/chandra-1.0.1-code2-signed.aab`, and verify with `jarsigner -verify -verbose -certs`. Do not upload the unsigned `app-release.aab`. | `android/app/build/outputs/bundle/release/chandra-1.0.1-code2-signed.aab`, `AGENTS.md` |
| 2026-05 | Restored Day View message and Calendar picker changes that were present locally but not yet deployed — removed the Instagram Story action from today's message sheet; DatePickerSheet month/year jump picker now shows a 12-month grid plus year choices; Calendar date picker selections now open the existing day detail bottom sheet instead of only changing the viewed month. | `src/components/TodayMessageModal.jsx`, `src/components/DatePickerSheet.jsx`, `src/components/DateStrip.jsx`, `src/pages/Calendar.jsx` |
| 2026-05 | Forced a Vite asset URL bump (`-r2` output suffix) after the service worker kept serving an older cached JS file at the same `/assets/index-D_MdjkXA.js` URL, which made recently restored UI changes appear to disappear for existing users. | `vite.config.js` |
| 2026-05 | Panchang terminology learning guide shipped live — added `Learn.jsx` with narrative explanations, local visual explainers, floating scroll-to-top button, hash deep links (`#learn/<section>`), and collapsed reference accordions for Tithis, Karanas, Rashis, Nakshatras, and monthly observances; added section-level `BookOpen` entry points in Panchang, Calendar Events, and Settings Calendar System/About. | `src/pages/Learn.jsx`, `src/App.jsx`, `src/pages/Panchang.jsx`, `src/pages/Calendar.jsx`, `src/pages/Settings.jsx` |
| 2026-06 | Home moonset pairing fixed — Day View now shows the selected civil day's moonrise and the moonset that follows that moonrise event, so evening rises can correctly show next-morning moonset (e.g. Bengaluru Jun 2 2026 moonrise 8:33 PM, moonset Jun 3 8:02 AM). | `src/pages/Home.jsx` |
| 2026-11 | Bengaluru public page — `/panchang/bengaluru` has prerendered dated HTML, unique metadata, sunrise-based Pancha Anga, explicit IST calculations and browser date refresh. Saved app settings are preserved. Added Vercel/Vite route mapping and a separate service-worker navigation handler. Static HTML refreshes on build only; see `docs/bengaluru-pilot.md` for snapshot freshness and rollout notes. Deployment uses Vercel via main. | `src/pages/BengaluruPanchang.jsx`, `src/bengaluruPanchang.js`, `src/civilDate.js`, `src/panchangAnga.js`, `scripts/prerender-panchang.mjs`, `vite.config.js`, `vercel.json`, `src/sw.js` |
| 2026-11 | Bengaluru pilot review adjustment — Today is disabled when the selected date is the current IST date and enabled for other dates; the bottom homepage link now reads “Go to homepage”. | `src/pages/BengaluruPanchang.jsx` |

| 2026-11 | Expanded public city Panchang pages to Chennai, Pune, Hyderabad and Bhopal using shared `CityPanchang` UI and calculations. The rollout registry reuses existing city coordinates; Vite/Vercel routing, per-city HTML, cross-city links, sitemap and robots are generated for the five enabled cities. Existing saved settings and Today behavior are preserved. Mumbai, Delhi and Kolkata remain deferred. | `src/publicPanchangCities.js`, `src/cityPanchang.js`, `src/pages/CityPanchang.jsx`, `scripts/prepare-city-pages.mjs`, `scripts/prerender-panchang.mjs`, `vercel.json`, `src/sw.js` |

| 2026-11 | Added Patna, Delhi, Kolkata and Mumbai to the shared public-city registry (nine city pages total). Per-city HTML, sitemap, redirects and navigation are generated from the registry; visitors load one city page with shared assets and calculate only that city. | `src/publicPanchangCities.js`, `scripts/prepare-city-pages.mjs`, `vercel.json` |

| 2026-11 | Sorted Panchang by city links alphabetically through the shared registry and removed extra spacing between wrapped rows in `CityPageLinks`. Applies to the homepage, Settings and all public city pages; 44px touch targets are preserved. | `src/publicPanchangCities.js`, `src/components/CityPageLinks.jsx` |

| 2026-11 | Applied approved responsive design to all public city pages: mobile single column/bottom navigation below 768px; tablet two columns/compact top navigation at 768px; desktop spacing at 1024px with 1000px maximum container. Festivals and city links form a second row, with about/homepage CTA below. CSS is scoped to city pages; app layout and calculations are preserved. | `src/pages/CityPanchang.jsx`, `src/pages/CityPanchang.css` |
| 2026-11 | Applied approved responsive Calendar layout: calendar and monthly events side by side from 768px, top navigation on tablet/desktop, mobile view switch and bottom navigation, centred desktop dialogs, and month/year label centred between navigation arrows. | `src/pages/Calendar.jsx`, `src/pages/Calendar.css`, `src/components/DateStrip.jsx`, `src/App.jsx` |
| 2026-11 | Applied approved responsive Day View: full-width My Day, Cosmos and Panchanga in two columns from 768px, shared desktop navigation, centred date bar, single-column mobile layout, larger desktop moon and wrapping Panchanga values. Sunrise calculations, moon renderer and personalization are preserved. | `src/pages/Home.jsx`, `src/pages/Home.css`, `src/pages/Calendar.css`, `src/components/DateStrip.jsx`, `src/App.jsx` |
| 2026-11 | Applied approved responsive Panchang: Pancha Anga matches the combined height of Daily Timings, Nakshatra Details and Month & Year in two columns from 768px; Navagraha uses three columns below. Collapse/Expand All is hidden from 1024px and retained on tablet/mobile; individual accordions, saved preferences, calculation logic and learning links are preserved. | `src/pages/Panchang.jsx`, `src/pages/Panchang.css`, `src/App.jsx` |
| 2026-11 | Applied approved responsive Settings: full-width Current Settings, two-column tablet/desktop layout, matching Personal Details/Your City and Language/Calendar System heights from 768px, aligned About/Panchang by city headings, shared desktop navigation and mobile single-column layout. Profile, city, calendar and notification feature-flag logic is preserved. | `src/pages/Settings.jsx`, `src/pages/Settings.css`, `src/App.jsx` |

| 2026-11 | Standardized corner radii across Day View, Calendar, Panchang, Settings, Learn, public city pages and Privacy. Shared semantic tokens use 8px icons, 12px controls/insets, 16px cards and 24px dialogs, with pills/circles for geometry. Removed breakpoint radius drift, updated components/design guide, and added build/lint policy checks and offline token caching. Approved for production deployment. | `public/radius-tokens.css`, `src/components/`, `src/pages/`, `scripts/check-radii.mjs`, `docs/corner-radius-system.md` |

| 2026-11 | Prepared responsive Learn layout for review: one continuous 760px reading column like Privacy, 16px tablet/desktop reading text, shared top navigation from 768px, matching sticky Back-bar offsets and existing mobile layout. Hash links, references and return navigation are preserved. Approved for production deployment. | `src/pages/Learn.jsx`, `src/pages/Learn.css`, `src/App.jsx`, `docs/learn-responsive-review.md` |

| 2026-11 | Corrected Learn's legacy yellow/grey/white palette and hard-coded illustration colors to use the Chandra design-system tokens, including card/inset backgrounds, primary/secondary text, gold accents, borders and pressed states. Approved for production deployment. | `src/pages/Learn.jsx`, `src/pages/Learn.css`, `docs/learn-responsive-review.md` |

| 2026-11 | Prepared dedicated prerendered Learn guide at `/learn/panchang-basics` with independent metadata/canonical, sitemap and Vercel/Vite/SW routing. Eight main topics use native accordions with multi-open, Expand/Collapse All and topic-fragment opening/focus. Old `/#learn/<topic>` links preserve in-app return context; public city links use the new guide. Approved for production deployment. | `src/pages/Learn.jsx`, `src/pages/PublicLearn.jsx`, `src/entry-learn*`, `src/publicLearn.js`, `learn/panchang-basics/index.html`, `scripts/`, `tests/learn-build.test.mjs` |

| 2026-11 | Added a compact What you'll learn overview, 01–08 topic numbering and visible outcome descriptions to the Learn accordion preview. Topics start collapsed unless opened through a direct topic link. Approved for production deployment. | `src/pages/Learn.jsx`, `src/pages/Learn.css`, `docs/learn-responsive-review.md` |

| 2026-11 | Applied approved typography roles across Day View, Calendar, Panchang, Settings, Learn, public city pages and Privacy: shared rem tokens, consistent heading weights, readable values/prose/fields, semantic accordion headings, stable diagram captions and Calendar compact-label exceptions. Simplified calendar-system choices with expandable regional guidance; added typography build/lint policy checks. Approved for production deployment. | `public/typography-tokens.css`, `src/pages/`, `src/components/`, `scripts/check-typography.mjs`, `chandra-design-system.html` |

| 2026-11 | Implemented approved Planetary Positions grouping: horizontal mobile rows preserved; tablet uses two columns and desktop three, with each longitude left-aligned beneath its planet name, 8px internal spacing and 32px column gaps. Calculation data and accordion behavior are unchanged. Approved for production deployment. | `src/pages/Panchang.css`, `chandra-design-system.html` |

---

## Corner Radius Policy (2026-11)

- Before creating or changing a design or mockup, read [Chandra Design System](chandra-design-system.html), including its [Border Radius section](chandra-design-system.html#radius).
- That section is the authoritative reference for corner-radius values, component usage, responsive/state rules and review checks. Update it when an approved pattern changes; keep other documents as pointers rather than duplicate policies.
- `public/radius-tokens.css` implements the values. Follow the design system's implementation and validation instructions before sharing work for review.

## Typography Policy (2026-11)

- Follow [Chandra Design System — Typography](chandra-design-system.html#typography) for approved text roles, responsive exceptions, font loading and validation. It is the single reference; `public/typography-tokens.css` implements the sizes.
- Run `npm run check:typography` and the documented responsive visual review whenever typography or page design changes. The source guard runs before builds/lint; it does not replace a rendered review.

## Interaction and Motion Policy

- **Before implementing any new or changed interactive component**, review [Interaction & Motion Guidelines](chandra-design-system.html#motion). Reuse the closest shared primitive, interaction pattern, duration and easing tokens from `src/index.css`. Do not introduce component-specific timing values or easing curves.
- **For new interactions**, demonstrate the proposed behaviour and any new tokens in the separate mockup. After owner approval and before implementation, add the working demonstration, trigger, states, animated properties, direction, duration, easing, interruption, keyboard and focus behaviour, and reduced-motion fallback to the design system. Then add any approved tokens to the shared implementation.
- Apply state and accessibility updates immediately. Respect `prefers-reduced-motion: reduce` with instant state changes. Test keyboard, touch, rapid reversal and reduced motion on mobile and desktop. Keep the examples synchronized during the [required live UI release review](#required-design-system-review-for-every-live-ui-release).

## Iconography Policy (Established 2026-05)

- **Panchang identity icon:** Use `src/components/PanchangIcon.jsx` (closed book with simple upright swastika) in navigation and Panchang date actions. It matches the standard Calendar icon's 24px grid and visual bounds, inherits currentColor and the caller's existing size, and uses a 1.75 outline with a lighter 1.25 inner symbol. Timing, Yoga and birth-time icons keep their existing meaning.
- **UI chrome emoji → Lucide React**: All emoji used as UI icons (navigation, labels, status) are replaced with Lucide components at `size={22} strokeWidth={1.75}` for nav, `size={16} strokeWidth={1.75}` for inline row icons.
- **Moon phase emoji → KEEP**: 🌑🌒🌓🌔🌕🌖🌗🌘 have no Lucide equivalents and carry semantic meaning for Hindu users. Always retain them in content contexts.
- **Decorative emoji** (e.g. 🌙 in InstallPrompt): add `aria-hidden="true"`.

## Design Token Colours (Established 2026-05)

| Token | Value | Usage |
|---|---|---|
| `bg-primary` | `#0B1020` | App background |
| `gold` | `#DDBB6A` | Primary accent, toggle active, selected states |
| `indigo-cta` | `#3D4ECC` | CTA buttons |
| `focus` | `#8EA8FF` | Focus rings (`:focus-visible`) |
| `text-primary` | `#F5F7FA` | Body text |
| `text-secondary` | `#B5BDD1` | Secondary/muted text |

---

## How Codex Should Work in This Project

1. **Read this file first** at the start of every session.
2. **Follow the Chandra design system** in [chandra-design-system.html](chandra-design-system.html) when planning and implementing features. Follow the [interaction and motion policy](#interaction-and-motion-policy) for every new component. Apply the [mandatory release review](#required-design-system-review-for-every-live-ui-release) before every live UI push.
3. **Follow the [website design workflow](#website-design-workflow)** for every new or revised website design, including changes within a single section.
4. **Get explicit approval before editing actual project files.** Keep mockups and proposals separate. Approval to develop the reviewed design covers the corresponding implementation and documentation edits within the approved scope.
5. **Follow the [mandatory calculation specification review](#required-calculation-specification-review-before-release)** for every approved calculation change. Update the private local reference before release and keep it out of Git and deployments.
6. **Get separate approval before a live release.** Wait for the project owner to review the implementation and explicitly approve the production push or deployment.
7. **Never revert** the waning `sin` formula in `MoonVisual.jsx` — it was a deliberate fix for a real rendering bug. **Never reintroduce a noon-override** in `Home.jsx` — it caused Day View to drift from Panchang on tithi boundary days (fixed in git `6653cb6`).
8. **Never revert** the rule-based festival engine in `festivals.js` to simple masa+paksha+tithi matching — the window-based evaluation is required for correct dates.
9. **Never reintroduce fixed Gregorian festival dates** — all festival logic must stay rule-based and work for any year.
10. **Never compare `getMasaForDate()` directly against Purnimant masa names for Krishna Paksha** — `getMasaForDate()` always returns Amavasyant; for Purnimant + Krishna Paksha, use `getCalendarMasaForRule()` which advances by one masa. Bypassing this causes Diwali and Vat Savitri to drift by a full lunar month.
11. **Before changing any festival rule, verify the affected festival across 2026–2030** — the multi-year sweep has already caught a 2029 Dhanteras regression. Any new rule change should be checked for at least 5 years.
12. **Update the "Known Issues Fixed" table** above whenever a new bug is fixed.
