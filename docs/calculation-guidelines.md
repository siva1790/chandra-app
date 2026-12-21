# Calculation implementation guardrails

Read [AGENTS.md](../AGENTS.md) first. Paths in code spans and commands are relative to the repository root unless stated otherwise.

Keep the private calculation specification local. This guide preserves the existing repository rules. Follow the [calculation release review](../AGENTS.md#required-calculation-specification-review-before-release) and never copy private specification contents into shared materials.

Use [shared Panchang calculations](shared-panchang-calculations.md) and [regional verification](calendar-festival-verification.md) with these rules. Check the affected app, public page, notification, Learn and PDF paths independently. The shared event display and the backend can apply different observance policies. Distinguish daily sunrise labels from ritual dates.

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
