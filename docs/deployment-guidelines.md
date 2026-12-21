# Deployment and production verification

Read [AGENTS.md](../AGENTS.md) first. Paths in code spans and commands are relative to the repository root unless stated otherwise.

Only the primary agent may release, after explicit approval of the reviewed implementation. Complete the [release requirements](../AGENTS.md#deployment) and [testing checks](testing-guidelines.md) first. The Windows paths in the original examples identify one checkout. Run commands from the current project root on other machines.

### Platform: Vercel
- The app is deployed on **Vercel**.
- Vercel is connected to the **git repository** — pushing to the main branch triggers an automatic deployment.
- Vercel builds the Vite app. Review the existing `vercel.json` rewrites and redirects, which `scripts/prepare-city-pages.mjs` regenerates.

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

## Release verification

Check the staged diff against the approved scope and keep unrelated work out. Confirm deployment success and verify the affected live URLs and interactions. Review the [PDF release procedure](calendar-pdf-release.md) for calendar changes. Keep internal guides and agent configurations out of the website and the private specification out of both Git and deployment artifacts.
