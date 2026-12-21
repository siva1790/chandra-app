# Project architecture

Read [AGENTS.md](../AGENTS.md) first. Paths in code spans and commands are relative to the repository root unless stated otherwise.

## Tech Stack

| Layer | Library / Tool |
|---|---|
| UI framework | React 19 |
| Build tool | Vite 5 (see `package.json` and lockfile) |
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
├── AGENTS.md                  # Root instructions and guide index
└── .gitignore
```

The tree is a navigation aid. Confirm dependency versions in the matching package manifest and lockfile. Dates and test counts in historical notes are snapshots. Check the current checkout before relying on them.

## Additional entry points

- Routing and public HTML: `src/appRoutes.js`, `scripts/prepare-city-pages.mjs`, `scripts/prerender-app-pages.mjs`, `scripts/prerender-panchang.mjs`, `vercel.json`.
- Learn: `src/pages/LearnLibrary.jsx`, `src/learnArticles.json`, `src/learnDates.js`.
- Calendar, Events and Muhurat: `src/calendarDay.js`, `src/calendarEvents.js`, `src/pages/Events.jsx`, `src/pages/Muhurat.jsx`, `src/muhurat.js`.
- Calendar downloads: [PDF release checks](calendar-pdf-release.md).
