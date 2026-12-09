---
name: build-feature
description: The end-to-end workflow for any new SwapUnits feature: calculators, categories, units, pages, converter or finder features. Use whenever the user asks to build, add or make something new on the site ("build the X calculators", "add a category for Y", "make a page for Z"), and follow it to the end without being asked for each step: plan, gather every source, build, verify, translate into every language, /simplify, verify again, commit on dev.
---

# Build a feature, start to finish

Run every step in order without asking the user to start the next one. Stop to ask only for a
decision that is really theirs (scope, naming the user would care about, anything public), and
at the end ask about pushing. Give a one-line status as each step starts.

CLAUDE.md describes the architecture and the checks; this file is the order to do them in.

## 1. Plan
- Read the code the feature touches and the existing feature it most resembles (a new calculator:
  an existing calculator's lib, component, page and test).
- Write the plan in a few lines in chat: what gets built, where, which surfaces it reaches
  (homepage, footer, sitemap, category pages, `/units`, widget). Check whether the widget needs it.
- Ask only if the request leaves a real choice open; otherwise go on.

## 2. Gather everything before writing code
- Every figure, constant and citation the feature needs, read on its source page
  (`web-fetch` agent). A summary says only what that page states.
- Prefer NIST, standards bodies, universities, government agencies, then the maker of the product
  (bag yields, coverage rates). Never another converter or calculator site.
- List what was gathered with the source for each value. If something has no source, decide now
  (leave it out, or make it a field the visitor sets with no claimed default).
- Recheck the plan against what was found. No research once building starts.

## 3. Build, in English only
- One pass: lib (plain functions, structured messages for visible English), tests, components,
  pages, registry entries, icons, links.
- All visible text through `msg('…')`, `t('…')` or `<T>`, so step 5 can find it. No translating yet.
- Numbers shown on pages (worked examples, tables) are computed by the same lib functions.

## 4. Verify
- `npx tsc --noEmit`, `npm run lint`, `npm test`. Zero errors and warnings. The only allowed
  failure at this point is `i18n-catalog.test.ts` listing the new messages.
- Run the app (`npm run dev`) and use the feature in a browser: the main flows, a phone width, dark
  mode, the empty and invalid inputs. Close the browser tabs afterwards.
- Fix what's found, then re-run the checks.

## 5. Translate into every language
- For each language in `LOCALES` (`src/i18n/config.ts`) other than English:
  `node scripts/i18n/language.mjs export <code> <scratchpad dir>`, translate the files following
  `docs/translations.md` (style table, terms, units' names from `units.json`), `merge`, then
  `status <code>` until nothing is left.
- New pages that belong in the launch set go into `LAUNCH_PATHS` (`src/i18n/rollout.ts`).
- `npx vitest run src/lib/__tests__/i18n-catalog.test.ts src/lib/__tests__/i18n-finder.test.ts`
  passes. Look at one new page in each language for English left over.

## 6. Simplify
- Invoke the `simplify` skill on the change and apply its fixes.

## 7. Verify again
- `npx tsc --noEmit`, `npm run lint`, `npm test`: all clean, catalog included.
- `npm run smoke`.
- `npm run build && npm run start`, then `npm run check:pages http://localhost:3000`.

## 8. Record
- Update CLAUDE.md's Architecture section where the feature changes what it describes (new files,
  rules, counts such as page totals).
- Update the project memory for the feature (what was built, the commit, what's left).

## 9. Commit on dev
- On `dev` only. Short message per the commit memory: `+` or `~` subject, a few lines at most, no
  test logs, no competitor names. Don't commit `.vscode/settings.json` or other unrelated changes.
- Then show it on a local server before any push, even if the user already said "push when done":
  `npm run start` (the build from step 7, rebuilt if anything changed since) in the background, and
  give the URLs of the changed pages, English and one other language. Leave it running.
- Push `dev` (deploys unitswap.xyz) only after the user has looked and says so. Pushing to
  `master` (production) is a separate yes, asked after dev is checked with
  `npm run check:pages https://unitswap.xyz`.
