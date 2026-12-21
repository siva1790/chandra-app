# Testing and regression checks

Read [AGENTS.md](../AGENTS.md) first. Paths in code spans and commands are relative to the repository root unless stated otherwise.

## Select checks by change

- UI and shared components: run `npm run check:radii`, `npm run check:typography`, the relevant browser checks and [accessibility checks](accessibility-guidelines.md). Use the approved mockup as the visual reference.
- Build the current checkout before testing rendered HTML. Run `npm run test:panchang-build` for city, routing and Learn coverage. Run `node --test tests/*.test.mjs` after the build for the full Node suite.
- Calculations: follow [calculation guardrails](calculation-guidelines.md) and the [root requirements](../AGENTS.md#required-calculation-specification-review-before-release). Validate dates across boundary cases, cities, traditions and device time zones. Always run `npm run check:calendar-pdfs` for festival engine changes. Use the [PDF release procedure](calendar-pdf-release.md) for affected editions.
- Backend: run the local tests below. Verify shared behaviour and any intentional frontend differences. Never use production sends as tests.
- Browser scripts in `tests/*.browser.mjs` run separately from Node tests. Select relevant navigation, layout, festival link, motion and page checks. Point `TEST_BASE_URL` at the preview and use the script’s supported browser settings.
- Report what ran, failures and any untested cases. Reviewers inspect evidence independently. The primary agent runs commands that modify files, updates fixtures only after checking their validity and reruns checks after fixes.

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
