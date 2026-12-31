# Catching this fork up with upstream

This repository is a fork of [pingdotgg/t3code](https://github.com/pingdotgg/t3code). Catch up with upstream `main` before release or rebrand work so later merges stay small.

## Routine

1. **Branch.** Start from the fork's `main`. Do not commit the catch-up on `main`.

   ```sh
   git checkout main
   git pull origin main
   git checkout -b catch-up-upstream-YYYYMMDD
   ```

2. **Fetch upstream.**

   ```sh
   git remote add upstream https://github.com/pingdotgg/t3code.git   # once
   git fetch upstream main
   ```

3. **Replay the fork onto upstream.** Prefer rebasing the fork commits onto `upstream/main`. If the same files conflict on many fork commits, a merge is the practical choice: resolve each file once, then keep going.

   ```sh
   git rebase --onto upstream/main "$(git merge-base HEAD upstream/main)"
   # or, if rebase is impractical:
   git merge --no-ff upstream/main
   ```

4. **Resolve.** Keep the intent of every fork change. When upstream redesigned something the fork also changed, pick a side that still builds and record the choice in the PR under **Judgement calls**. If reversing the choice would be costly, prefer the option closest to upstream. Fork-only mobile edits under `apps/mobile` and `apps/mobile-nitro` may be dropped when they conflict badly.

   For the workspace tab bar, leave `apps/web/src/components/RightPanelTabs.tsx` and its tests exactly as upstream wrote them. If a merge edits those files, take upstream's version. Keep the seam-tabs bar in the fork-owned files listed below, and keep the switch in `apps/web/src/components/rightPanelTabBar.ts`.

5. **Regenerate the lockfile.** Do not hand-merge `pnpm-lock.yaml`.

   ```sh
   vp i
   ```

   If the merge left a mixed lockfile, delete `pnpm-lock.yaml` and run `vp i` again.

6. **Test.**

   ```sh
   vp run check
   vp run check:changed
   ```

   Then start the app, open a thread, the browser preview, and the Compare page.

7. **PR.** Push the branch and open a pull request against the fork's `main`. Do not merge it from the catch-up itself.

## Where fork changes live

Keep fork work in these places so later catch-ups conflict in fewer files:

- Compare / benchmarks: `packages/contracts/src/modelBenchmarks.ts`, `apps/server/src/modelBenchmarks/`, `packages/client-runtime/src/modelComparison/`, `apps/web/src/components/models/`
- Preview tools (Pretty Capture, page colour, viewport sizes): `packages/shared/src/previewPageColor.ts`, `packages/shared/src/previewViewport.ts`, `apps/web/src/components/preview/`, `apps/desktop/src/preview/`
- Workspace panel restyle: `apps/web/src/components/SeamRightPanelTabs.tsx`, `SeamRightPanelTabs.test.tsx`, and `SeamRightPanelTabs.browser.test.tsx`. The seam-tabs stylesheet is imported from `apps/web/src/index.css`. The seam browser test stays on `oxlint-plugin-t3code/legacy-mock-soup-allowlist.json`, next to the upstream tab-bar test.
- Workspace tab bar switch: `apps/web/src/components/rightPanelTabBar.ts`. It re-exports `./SeamRightPanelTabs`. Point that file at `./RightPanelTabs` to use upstream's `@dnd-kit` bar. App call sites import the switch, not `RightPanelTabs.tsx`.
- Upstream tab bar, kept unmodified and unused by the app: `apps/web/src/components/RightPanelTabs.tsx`, `RightPanelTabs.test.tsx`, and `RightPanelTabs.browser.test.tsx`.
- Tab close button: `apps/web/src/components/ui/panel-tab-close-button.tsx` keeps the fork's always-visible close icon, and still accepts the optional icon children that upstream's unused tab bar passes.
- Caret branding: `apps/web/src/branding.ts`, `apps/web/index.html`, `apps/web/public/` icons and manifest, `apps/web/src/brand/` (logo, palettes, theme CSS, fonts), `apps/web/src/components/appLogo.ts` (re-exports the Caret marks; call sites import the switch), `apps/desktop/src/brand/caretBranding.ts`, `packages/shared/src/caretThemePalettes.ts`, and the related translation keys. Keep `SHOW_PUBLIC_STORE_LINKS` in `branding.ts` as the single switch for t3.codes download and store links.
- Dev UI gallery: `apps/web/src/gallery/`, `apps/web/src/routes/dev.gallery*.tsx`. The routes answer not found outside development.
- Composer / picker restyles: `apps/web/src/components/chat/`

Avoid drive-by edits in upstream-owned files such as the sidebar, composer chrome, and translation catalogs unless the fork feature needs them.
