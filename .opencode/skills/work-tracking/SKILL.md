---
name: work-tracking
description: Use when creating a new branch, opening/updating/merging/closing a PR, starting a new story or topic, promoting main to releases/cloudflare, or when the user asks what is open or unfinished. Keeps the private GitHub Project "databearer" in sync with branches and PRs.
---

# Databearer work-tracking skill

Unfinished work is tracked in the **private** GitHub Project `databearer`
(owner `Graflinger`). This repository is public, so the tracker lives outside it.

- Project: `gh project view 4 --owner Graflinger`
- Use only project #4. The owner's other projects (#1 technical tasks, #2 content
  ideas, #3 potential data sources) are personal: never read, edit or add to them
  unless the user asks.
- Never copy project contents (next steps, ideas, notes, plans) into repository
  files, PR titles/bodies, comments or commit messages.
- GitHub is the source of truth for PR state; the project adds what PRs don't show:
  type, whether it is live, and the next step.

`gh` needs the `project` token scope. If a command fails with a scope error, ask the
user to run `gh auth refresh -s project` (it opens a browser login); never ask for a token.

## Item model

One item per topic:

- **PR item** when a PR exists (add the PR URL). Its title is the PR title.
- **Draft item** for ideas and work without a PR (`gh project item-create`).
  Draft items are private; PRs and issues of the public repo stay public.

Fields (`Type` is reserved by GitHub, hence `Kind`):

| Field | Values |
| --- | --- |
| Status | `Idea`, `In progress`, `In review`, `Blocked`, `Awaiting release`, `Parked`, `Done` |
| Kind | `story`, `dashboard`, `infra`, `pipeline`, `chore`, `docs` |
| Topic | stable kebab-case ID, e.g. `strom-ytd` |
| Branch | branch name |
| Next step | one or two short sentences |

Keep `Next step` short; details belong in the topic's `docs/` file or the PR.

## Commands

```bash
# Field and option IDs (needed for item-edit)
gh project field-list 4 --owner Graflinger --format json
# Items
gh project item-list 4 --owner Graflinger --format json --limit 200
# Add a PR / create a draft
gh project item-add 4 --owner Graflinger --url https://github.com/Graflinger/databearer/pull/<n>
gh project item-create 4 --owner Graflinger --title "<title>" --body "<private notes>"
# Set fields (single-select: --single-select-option-id, text: --text)
gh project item-edit --project-id <PROJECT_ID> --id <ITEM_ID> --field-id <FIELD_ID> --single-select-option-id <OPTION_ID>
gh project item-edit --project-id <PROJECT_ID> --id <ITEM_ID> --field-id <FIELD_ID> --text "<value>"
```

Look up `PROJECT_ID`, field IDs and option IDs with `field-list`/`gh project view
--format json` each time; do not hard-code them in public files.

## Always reconcile first

```bash
git fetch --prune
gh pr list --state open --json number,title,headRefName,isDraft,updatedAt
gh pr list --state merged --limit 15 --json number,headRefName,mergedAt
git log --no-merges --oneline origin/releases/cloudflare..origin/main | grep -v 'data: refresh'
```

Then fix drift:

- An open PR is not in the project → add it with Status, Type, Topic, Branch, Next step.
- A draft PR → `In progress`; ready for review → `In review`.
- A merged PR that changes the public site (`frontend/`, public data, released
  workflow/scripts) and is not yet in `origin/releases/cloudflare` → `Awaiting release`.
  Otherwise → `Done`.
- After promotion, every item whose merge commit is an ancestor of
  `origin/releases/cloudflare` → `Done` (check with `git merge-base --is-ancestor`).
- A PR closed without merging → `Done`, or `Parked` with the reason in Next step.

## When creating a branch / opening a PR / merging / promoting

- **Branch:** reconcile; add a draft item (or update the existing topic) with Status
  `In progress`, Branch and Next step. Prefer `feature/<id>`, `fix/<id>`, `docs/<id>`
  or `chore/<id>`.
- **PR:** add the PR to the project (convert/archive the draft item for the same
  topic). PR descriptions contain no tracker IDs or next steps.
- **Merge:** set `Awaiting release` if public-facing, else `Done`.
- **Promotion to `releases/cloudflare`** (manual, see `docs/dashboard_publication.md`):
  after checking the live site, set the promoted items to `Done`.
- Follow-up ideas go into a new draft item with Status `Idea`, not into the repo.

## Answering "what's open?"

Reconcile, then summarise items grouped by Status. Mention `Awaiting release` items
and anything stale (no update for more than 2 weeks, or far behind `main`).

## Guardrails

- Project edits never authorize commits, pushes, merges or promotion.
- Never mark something `Done` because it is merged if it isn't live yet.
