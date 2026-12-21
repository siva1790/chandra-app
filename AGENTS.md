# Chandra App — Project Context for Codex

This file is the central authority for every Codex session working on this project. The linked guides carry the detailed rules for each task.
Read it at the start of every session before making any changes or answering questions.

---

## Website design workflow

For every new or revised feature, page, component or section, follow the [full design workflow](docs/design-workflow.md). Read the [design system](chandra-design-system.html) first. Show a separate mockup, revise it with the owner and obtain explicit design approval before development. Include calculation methods and examples for approval when relevant. Record approved changes in the applicable references, implement and test, then show a working preview and explicitly request separate approval for production. Repeat the relevant review if the scope changes.

## What This App Is

**Chandra** is an Indian Moon Tracker progressive web app (PWA) for Hindu users.
It shows daily moon phase, Tithi, Panchang, Nakshatra, moonrise/moonset times, and a Hindu festival calendar — all calculated for the user's local city in India.

- **App name:** Chandra — Indian Moon Tracker
- **Default location:** Bengaluru (lat: 12.9716, lon: 77.5946)
- **Calendar system:** Amavasyant (South Indian default), configurable in Settings
- **Language:** English (default), configurable

## Which guides to read

Before working, read the guides for every affected area. Follow their instructions alongside this file. Read across areas for changes with downstream effects. The guides are linked references, not automatically loaded agents. Keep approvals, privacy and cross-project guardrails here. Update detailed rules at their linked source.

| Task | Required guidance |
|---|---|
| Project structure, stack or dependencies | [Project architecture](docs/project-architecture.md) |
| Website design, mockups or feedback | [Design workflow](docs/design-workflow.md) and [design system](chandra-design-system.html) |
| UI, settings, components or motion | [Frontend](docs/frontend-guidelines.md) and [accessibility](docs/accessibility-guidelines.md) |
| Panchang, festivals, astronomy, Muhurat, Learn dates or calendar PDFs | [Calculation rules](docs/calculation-guidelines.md) and the local private specification for calculation changes |
| Firebase, notifications, subscriptions or email | [Backend](docs/backend-guidelines.md) |
| Learn, public pages, SEO or routing | [SEO and Learn](docs/seo-guidelines.md) and [accessibility](docs/accessibility-guidelines.md) |
| Any implementation, regression or release | [Testing](docs/testing-guidelines.md) and the relevant entries in [issue history](docs/issue-history.md) |
| Production, hosting, Android or Firebase deployment | [Deployment](docs/deployment-guidelines.md) and the applicable reviews below |

## Primary agent and independent reviewers

The primary agent owns planning, owner communication, implementation, tests, corrections and deployment. Handle small, low-risk changes directly. For substantial work select only the relevant reviewers below, subject to session permissions. Run independent reviews in parallel when appropriate. Use a separate review pass and disclose the limitation if a reviewer is unavailable. Never claim an independent review unless it ran.

- `calculation_reviewer` reviews proposed methods and implemented calculation changes, including regional and multi-year cases.
- `qa_reviewer` reviews significant features and releases for regressions, coverage gaps and unintended changes.
- `seo_accessibility_reviewer` reviews new public pages, routing changes and substantial UI changes for discoverability and accessibility.

The profiles live in `.codex/agents/`. Start each review with a clean context. Supply a bounded question, the relevant guide excerpts, a sanitized diff and necessary test evidence. The review profiles have shell access, apps and plugins disabled. Never pass private specification contents, credentials or user data. Reviewers report findings only. They must not edit files, deploy, contact the owner, grant approvals or delegate further. The primary agent evaluates findings, resolves blockers, reruns affected checks and presents one consolidated report. These reviews never replace owner approval.

## Deployment

For website changes, complete the [website design workflow](#website-design-workflow) through release approval first. Use the [deployment commands](docs/deployment-guidelines.md) only after the project owner has reviewed the changes and explicitly approved the live release. This applies to pushes that trigger a Vercel deployment and to production Firebase deploys.

### Required calculation specification review before release

Before every production push or deployment that adds, changes or removes calculation logic, compare the approved implementation with the local [Chandra Calculation Specification](calculation-spec.private.html). This includes astronomy, calendar and festival rules, observance selection, city and time boundaries, precision, Muhurat, notification calculations, Learn dates and PDF data.

1. Update affected sections before release. Record source functions, inputs, formulas, time zones, boundaries, fallback and tie rules, exceptions and dated examples with city and tradition. Preserve a record of the implementation revision reviewed.
2. Trace affected outputs through the app, public city pages, backend, Learn and downloads. Document intended or observed differences explicitly. Investigate unexpected discrepancies and report them before release. Documentation review alone never authorizes changing calculation behaviour.
3. Run applicable regression tests, including relevant city, boundary and multi-year cases. For festival engine changes always run `npm run check:calendar-pdfs`. Review and regenerate affected files before accepting a new baseline. Report checks and unresolved limitations in the release summary.
4. Keep the specification local and private. Verify Git ignores it and it is absent from tracked files, staged changes, build outputs and deployment assets. Never commit, upload or publish its contents. If the private file is unavailable, report the gap before release and do not substitute a public copy.

### Required design system review for every live UI release

Before **every production push or deployment that changes the UI**, review the approved implementation against [Chandra Design System](chandra-design-system.html). Update the affected guidance and visual examples in the same release. Cover layout, breakpoints, interactions, states, accessibility and shared tokens where relevant. Replace conflicting guidance even when the change affects only one page. If the existing guidance already fully covers the change, record what was reviewed and why no edit was needed in the release summary.

Check the affected examples on mobile and desktop, including both sides of changed breakpoints. Run the applicable visual checks, `npm run check:radii` and `npm run check:typography`. Before pushing, verify that the release includes the documentation edits and any required assets. After deployment, compare the live UI with the guide and report the result. This review does not replace the owner's live-release approval.

## How Codex Should Work in This Project

1. **Read this file first** at the start of every session.
2. **Follow the Chandra design system** in [chandra-design-system.html](chandra-design-system.html) when planning and implementing features. Follow the [interaction and motion policy](docs/frontend-guidelines.md#interaction-and-motion-policy) for every new component. Apply the [mandatory release review](#required-design-system-review-for-every-live-ui-release) before every live UI push.
3. **Follow the [website design workflow](#website-design-workflow)** for every new or revised website design, including changes within a single section.
4. **Get explicit approval before editing actual project files.** Keep mockups and proposals separate. Approval to develop the reviewed design covers the corresponding implementation and documentation edits within the approved scope.
5. **Follow the [mandatory calculation specification review](#required-calculation-specification-review-before-release)** for every approved calculation change. Update the private local reference before release and keep it out of Git and deployments.
6. **Get separate approval before a live release.** Wait for the project owner to review the implementation and explicitly approve the production push or deployment.
7. **Never revert** the waning `sin` formula in `MoonVisual.jsx` — it was a deliberate fix for a real rendering bug. **Never reintroduce a noon-override** in `Home.jsx` — it caused Day View to drift from Panchang on tithi boundary days (fixed in git `6653cb6`).
8. **Never revert** the rule-based festival engine in `festivals.js` to simple masa+paksha+tithi matching — the window-based evaluation is required for correct dates.
9. **Never reintroduce fixed Gregorian festival dates** — all festival logic must stay rule-based and work for any year.
10. **Never compare `getMasaForDate()` directly against Purnimant masa names for Krishna Paksha** — `getMasaForDate()` always returns Amavasyant; for Purnimant + Krishna Paksha, use `getCalendarMasaForRule()` which advances by one masa. Bypassing this causes Diwali and Vat Savitri to drift by a full lunar month.
11. **Before changing any festival rule, verify the affected festival across 2026–2030** — the multi-year sweep has already caught a 2029 Dhanteras regression. Any new rule change should be checked for at least 5 years.
12. **Update the [Known Issues Fixed table](docs/issue-history.md)** whenever a new bug is fixed.
