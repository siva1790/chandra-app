# Backend, subscriptions and notifications

Read [AGENTS.md](../AGENTS.md) first. Paths in code spans and commands are relative to the repository root unless stated otherwise.

Follow the [deployment approval requirement](../AGENTS.md#deployment) before running any production command below. Use [testing guidelines](testing-guidelines.md) for local validation. Check both client and server consumers when changing schemas or calculations.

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
