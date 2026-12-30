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
- Workspace panel restyle: `apps/web/src/components/RightPanelTabs.tsx` (`seam-tabs`)
- Godu Code branding: `apps/web/src/branding.ts`, `apps/web/index.html`, related translation keys
- Composer / picker restyles: `apps/web/src/components/chat/`

Avoid drive-by edits in upstream-owned files such as the sidebar, composer chrome, and translation catalogs unless the fork feature needs them.
