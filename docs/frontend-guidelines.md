# Frontend and design system

Read [AGENTS.md](../AGENTS.md) first. Paths in code spans and commands are relative to the repository root unless stated otherwise.

## Settings & State

- All user settings (city, lat, lon, language, calendarSystem, notifications) are persisted in **localStorage** under the key `chandra-settings`.
- Settings are managed via `SettingsContext.jsx` and accessed anywhere via `useSettings()`.
- Default city: **Bengaluru** (lat: 12.9716, lon: 77.5946).

## App features

### Analytics (live)
- GA4 analytics implemented in `analytics.js` — tracks page views and key events (subscribe, unsubscribe, notification_enabled, notification_disabled, city_changed).

### Panchang Timings (all live)
- Rahu Kaal, Yamagandam, Abhijit Muhurta, and Brahma Muhurta are all calculated and displayed in `Panchang.jsx`.

## Corner Radius Policy (2026-11)

- Before creating or changing a design or mockup, read [Chandra Design System](../chandra-design-system.html), including its [Border Radius section](../chandra-design-system.html#radius).
- That section is the authoritative reference for corner-radius values, component usage, responsive/state rules and review checks. Update it when an approved pattern changes; keep other documents as pointers rather than duplicate policies.
- `public/radius-tokens.css` implements the values. Follow the design system's implementation and validation instructions before sharing work for review.

## Typography Policy (2026-11)

- Follow [Chandra Design System — Typography](../chandra-design-system.html#typography) for approved text roles, responsive exceptions, font loading and validation. It is the single reference; `public/typography-tokens.css` implements the sizes.
- Run `npm run check:typography` and the documented responsive visual review whenever typography or page design changes. The source guard runs before builds/lint; it does not replace a rendered review.

## Interaction and Motion Policy

- **Before implementing any new or changed interactive component**, review [Interaction & Motion Guidelines](../chandra-design-system.html#motion). Reuse the closest shared primitive, interaction pattern, duration and easing tokens from `src/index.css`. Do not introduce component-specific timing values or easing curves.
- **For new interactions**, demonstrate the proposed behaviour and any new tokens in the separate mockup. After owner approval and before implementation, add the working demonstration, trigger, states, animated properties, direction, duration, easing, interruption, keyboard and focus behaviour, and reduced-motion fallback to the design system. Then add any approved tokens to the shared implementation.
- Apply state and accessibility updates immediately. Respect `prefers-reduced-motion: reduce` with instant state changes. Test keyboard, touch, rapid reversal and reduced motion on mobile and desktop. Keep the examples synchronized during the [required live UI release review](../AGENTS.md#required-design-system-review-for-every-live-ui-release).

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

See [Learn and SEO](seo-guidelines.md) for public content, [accessibility](accessibility-guidelines.md) for interaction tests and [project architecture](project-architecture.md) for component locations.
