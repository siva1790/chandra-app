# SEO, public pages and Learn

Read [AGENTS.md](../AGENTS.md) first. Paths in code spans and commands are relative to the repository root unless stated otherwise.

## Public routes

Preserve crawlable links, existing URL variants and deep links. Check pre-rendered content with JavaScript disabled, distinct titles and descriptions, canonical URLs, social metadata, robots directives and sitemap membership. Verify route generation and direct page loads. Keep private documentation out of generated HTML, downloads and indexes. Use [build checks](testing-guidelines.md) and [accessibility checks](accessibility-guidelines.md).

### Learn Page / Terminology Guide (live)
- `src/pages/LearnLibrary.jsx` provides the Topics panel, festival directory and articles. `src/pages/Learn.jsx` provides Panchang basics. Preserve the pre-rendered HTML, shareable article URLs and existing section links. See [Learn](../chandra-design-system.html#learn-library) and [festival actions](../chandra-design-system.html#festival-actions).
- Keep article references on HTTPS Indian government sites under `.gov.in`. Validate the rendered source lists with `npm run test:panchang-build` after building.
- It is reachable through hash deep links such as `#learn/pancha-anga`, `#learn/daily-timings`, `#learn/nakshatra`, `#learn/month-year`, `#learn/navagraha`, `#learn/festivals-events`, and `#learn/calendar-system`.
- Section-level `BookOpen` icon buttons are used instead of help icons beside every term:
  - Panchang accordions: Pancha Anga, Daily Timings, Nakshatra Details, Month & Year, Planetary Positions.
  - Calendar: Events in the viewed month.
  - Settings: Calendar System.
  - Settings resources and the shared header About modal: general "Learn Panchang basics" entry.
- The page includes collapsed reference accordions for 15 Tithi names (repeated across both Pakshas), 11 Karanas, 12 Rashis with English zodiac equivalents, 27 Nakshatras, and key monthly observances.
- Keep `calculation-spec.private.html` private. Update it when an approved change adds or revises a calculation. Use it as a source reference for Learn content, which should stay narrative, concise, and app-styled.
