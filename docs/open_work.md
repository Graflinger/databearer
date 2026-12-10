# Open work tracker

This file lists every unfinished topic (story, dashboard change, infrastructure or
chore) and links it to its branch and PR. It is an index, not a spec. Details belong
in the PR description or the topic's own `docs/` file.

Maintain it with the `work-tracking` skill (`.opencode/skills/work-tracking/`).
GitHub is the source of truth for PR state. When this file and GitHub disagree,
reconcile this file.

**Last reconciled:** 2026-12-10 (against `gh pr list` and `origin/*`)

## Status values

| Status | Meaning |
| --- | --- |
| `idea` | Worth doing, no branch yet. |
| `in progress` | Branch exists, no PR yet or PR still a draft. |
| `in review` | PR open and ready for review. |
| `blocked` | Waiting on something external. Say what in *Next step*. |
| `awaiting release` | Merged to `main`, not yet promoted to `releases/cloudflare`, so not live. Used only by the `release-promotion` row, which collects all such PRs. |
| `parked` | Deliberately paused. Keep the branch, and say why. |

Remove a topic row when its PR is merged. If the change is public-facing, add the
PR number to `release-promotion`. That row loses the PR once it's live on
`releases/cloudflare`. Also remove a row when the topic is dropped (PR closed
without replacement). The PR and Git history are the permanent record.

## Open topics

Rows are sorted by ID so that parallel branches edit different lines.

| ID | Type | Status | Branch | PR | Docs | Next step |
| --- | --- | --- | --- | --- | --- | --- |
| `blog-image-metaphors` | chore | in review | `chore/blog-image-metaphors` | [#63](https://github.com/Graflinger/databearer/pull/63) | — | Review updated `image-generation` skill and refreshed hero image for `/posts/2026/strompreis-gaspreis-erneuerbare/`, then merge and promote. |
| `energieintensive-industrie` | story | in progress | `feature/energieintensive-industrie` | [#55](https://github.com/Graflinger/databearer/pull/55) (draft) | — | Finish the draft, then mark the PR ready for review. |
| `erneuerbare-wachstum` | story | in review | `feature/dashboard-erneuerbare-wachstum` | [#34](https://github.com/Graflinger/databearer/pull/34) | `docs/erneuerbare_wachstum.md` (on branch) | Review the article `/posts/2026/solar-boomt-wind-waechst/`. Merge `main` in, then merge. |
| `gas-importabhaengigkeit` | story | in progress | `feature/gas-importabhaengigkeit` | [#54](https://github.com/Graflinger/databearer/pull/54) (draft) | — | Finish the draft, then mark the PR ready for review. |
| `haushaltsstrompreis` | story | in progress | `feature/haushaltsstrompreis` | [#57](https://github.com/Graflinger/databearer/pull/57) (draft) | — | Finish the draft, then mark the PR ready for review. |
| `image-caption-ai-label` | chore | in review | `chore/image-caption-ai-label` | [#50](https://github.com/Graflinger/databearer/pull/50) | — | Review and merge. Captions are public, so add the PR to `release-promotion` after merging. |
| `negative-strompreise` | story | in progress | `feature/negative-strompreise` | [#58](https://github.com/Graflinger/databearer/pull/58) (draft) | — | Finish the draft, then mark the PR ready for review. |
| `netzeingriffe` | story | in review | `feature/dashboard-netzeingriffe-stabilitaet` | [#33](https://github.com/Graflinger/databearer/pull/33) | `docs/netzeingriffe.md` (on branch) | Review the article `/posts/2026/netzeingriffe-netzstabilitaet/`. Merge `main` in. Follow-up idea: the documented BNetzA SAIDI route. |
| `photo-credits` | chore | in review | `feature/photo-credits` | [#61](https://github.com/Graflinger/databearer/pull/61) | — | Review and merge optional photo credits for article header images. |
| `pr-public-text-policy` | docs | in review | `chore/pr-public-text-policy` | [#59](https://github.com/Graflinger/databearer/pull/59) | — | Review and merge. |
| `pv-lernkurve` | story | in progress | `feature/pv-lernkurve-deutschland` | [#60](https://github.com/Graflinger/databearer/pull/60) (draft) | `docs/pv_lernkurve.md` (on branch) | Editorial review of `/posts/2026/deutschland-solarstrom-lernkurve/` (`draft: true`), then remove the draft flag and mark the PR ready. |
| `release-promotion` | infra | awaiting release | `main` → `releases/cloudflare` | — | [dashboard publication](dashboard_publication.md) | Nothing pending. Last promotion: fast-forward to `51cd785` on 2026-11-01 (#44, #47, #52 now in release ancestry; live checks passed). |
| `strom-ytd` | story | in review | `feature/dashboard-strom-ytd` | [#31](https://github.com/Graflinger/databearer/pull/31) | `docs/strom_ytd.md` (on branch) | Review the article `/posts/2026/strom-2026-ytd-zahlen/`. The January–September 9 window is time-sensitive, so decide soon whether to publish as-is or refresh. Merge `main` in. |
| `stromhandel` | story | in review | `feature/dashboard-stromhandel-jahre` | [#32](https://github.com/Graflinger/databearer/pull/32) | `docs/stromhandel_post.md` (on branch) | Review the article `/posts/2026/stromimporte-exporte-deutschland/`. Merge `main` in, then merge. |
| `waermepumpen-absatz` | story | in progress | `feature/waermepumpen-absatz` | [#56](https://github.com/Graflinger/databearer/pull/56) (draft) | — | Finish the draft, then mark the PR ready for review. |
| `weekly-release-promotion` | infra | in review | `feature/weekly-release-promotion` | [#49](https://github.com/Graflinger/databearer/pull/49) | — | Review. Merging enables automatic promotion of `main` to production every Sunday. |
| `windkraftausschreibungen-2026-bilanz` | story | in review | `feature/windkraftausschreibungen-2026-bilanz` | [#62](https://github.com/Graflinger/databearer/pull/62) | — | Review and merge Jahresbilanz der Windkraftausschreibungen 2026. |

## Ideas without a branch

Add `idea` rows to the table above, or list rough ideas here until they get an ID.

- **SEO owner tasks** (no branch needed): `www` → `blog` 301 and apex 307 → 301 via
  Porkbun URL forwarding, Search Console sitemap check, Bing Webmaster Tools import,
  then the editorial items. Step-by-step table: [seo.md → Recommendations](seo.md#crawler-access-and-hosting).

## Branch cleanup candidates

These are local-only branches (no `origin/` counterpart). Most probably
belong to posts that were already published through squash merges. Check each one,
then delete it, or add a topic row if work remains.

| Branch | Last commit | Note |
| --- | --- | --- |
| `bugfix/fixing_wrong_windengergy_awarded_calculation` | 2026-01-16 | Wind tender average fix. Check whether `main` already has it. |
| `chore/migrate-claude-to-agents` | 2026-06-09 | Likely superseded by the current `.opencode/` setup. |
| `feature/Industirepolitik` | 2025-12-11 | `Industriepolitik.md` is published. |
| `feature/dunkelflaute_der_atomkraft` | 2025-07-05 | No commits beyond `main`. |
| `feature/eeg_anteil` | 2025-07-09 | Check whether the EEG share models are needed. |
| `feature/eeg_anteil_article` | 2025-07-09 | Check whether the EEG article is published. |
| `feature/generationsgerechtigkeit` | 2025-05-27 | No commits beyond `main`. |
| `feature/germany-batteries-mastr` | 2026-06-29 | Early battery work, likely superseded by `battery-storage`. |
| `feature/opencode-tooling` | 2026-06-09 | Likely superseded. |
| `feature/windkrafauschreibungen2025` | 2025-12-12 | Post published. |
| `feature/windkraft_gebotswerte` | 2026-01-15 | Check whether `Windenergiezukunft.md` covers it. |
| `feature/windkraftauschreibungen2` | 2025-06-25 | No commits beyond `main`. |
| `release/dashboard-production` | 2026-09-10 | Old release branch name. Production is now `releases/cloudflare`. |

Remote branches whose PRs are already merged (for example
`feature/first_dashboard`, `feature/cleanup`, `feature/dashboard-partial-refresh`,
`feature/seo-hardening`, `feature/dashboard-quiet-text`) can be deleted on GitHub.
Their unreleased changes are tracked in `release-promotion`, not in the branches.
