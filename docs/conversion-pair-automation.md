# Conversion Pair Automation Script

The `scripts/automation/add-conversion-pair.mjs` helper keeps the work required for a “please add unit X to category Y” request consistent. It applies all of the edits we typically touch (unit data, presets, parser aliases, finder hints, and conversion-source metadata), runs lint, and prints a manual follow-up checklist.

## 1. Prepare a config file

Use `scripts/automation/examples/add-wh-pair.json` as a template. Key fields:

- `category`: Matches an entry in `UnitCategory`.
- `units`: Each object needs `name`, `symbol`, `factorExpression` (raw TS expression that evaluates to the base-unit factor), and `unitType`.
- `presets`: Optional preset tiles that should surface once the units exist.
- `keywordAdditions`: Category-level keywords that make the finder/category filter understand new vocabulary.
- `synonyms`: Extra alias strings per symbol for the conversion parser.
- `unitTargets`: Optional overrides so “single unit” queries jump to a logical counterpart (e.g., `Wh/km → Wh/mi`).
- `tooltipExamples`: Finder tooltip tags to showcase the new conversions.
- `conversionSourceUpdates`: Which `ConversionSource` constant should list the new units in its `appliesToUnits`.
- `references`: An array of `{ description, url }` entries. These are shown before any files change so the reviewer can confirm the source material.

## 2. Run the script

```
node scripts/automation/add-conversion-pair.mjs path/to/config.json
```

Add `--yes` if you need to skip the interactive “type YES to confirm references” prompt (useful for CI or scripted workflows).

The script updates these files when needed:

- `src/lib/unit-data.ts`
- `src/lib/category-keywords.ts`
- `src/lib/conversion-query-parser.ts`
- `src/lib/conversion-sources.ts`
- `src/components/unit-converter.tsx`

After the edits it automatically runs `npm run lint`. If lint fails, the script stops so you can fix issues before continuing. When everything passes, the tool prints:

1. A log of which files were touched.
2. A manual follow-up checklist (category copy, formula descriptions, testing reminders, etc.).

## 3. Verify

After the script runs:

1. Inspect the git diff to confirm the generated edits look correct.
2. (Optional) Run any additional tests beyond `npm run lint`.
3. Work through the printed checklist—update category copy, add parser tests, capture release notes, etc.
4. Manually exercise the new pair in the app (finder, dropdowns, category page, pair subpage).

This workflow is forward-compatible with a future admin interface: the admin tool can collect the same JSON payload the script expects and call it server-side or translate the automation logic into back-end code.

## Adding a whole category

`scripts/automation/add-category.mjs` adds a new category in one pass. Units for an existing category still go through `add-conversion-pair.mjs`.

```
node scripts/automation/add-category.mjs path/to/config.json [--yes]
```

Use `scripts/automation/examples/add-category-luminance.json` as the template. Fields:

- `category`: the new `UnitCategory` name ("Luminance", "Mass Flow Rate"); its slug becomes `luminance-conversion`.
- `name`: display name, if different from `category`.
- `section`: the menu section (`CATEGORY_SECTIONS` in `unit-data.ts`). An existing name appends the category; a new one adds a section after `sectionAfter` (an existing section's name) or, without it, before Money.
- `icon`: a `lucide-react` icon name (no emoji icons).
- `units`: `{ name, symbol, factorExpression, unitType? }`, where `factorExpression` is a TS expression for the factor to the base unit. One unit has `"1"`: the base unit the others are defined in. When another unit is the same size (Δ°C next to ΔK), set `baseUnit` to the base and list it first. Use exact definitions (`1 / (0.3048 * 0.3048)`, `Math.PI / 180`, or the constants at the top of `unit-data.ts` such as `FOOT_TO_M`, `BTU_IT_TO_JOULE`), not rounded table values.
- `defaultPair`, `presets`: the pair the converter opens with and the popular pairs.
- `keywords`: finder words for the category.
- `unitTargets`: optional default targets for "5 <unit>" queries, only where the default pair isn't the right answer (a unit falls back to the default pair's other side; the script leaves out a target that equals that fallback).
- `sources`: required. Each `{ id, title, organization, url, summary, appliesToUnits? }` must have been read on the cited page, and its summary says only what that page states. A NIST source can name its builder instead of the title, organization and URL: `{ "builder": "sp811B9", "quantity": "Thermal Conductivity", id, summary }` (also `sp811B8`, `sp330Table2`, `sp330Table4`, `sp330Table5`, `sp330Table7` and `sp330Table8`, without `quantity`; the script reads the builders from `conversion-sources.ts`). `appliesToUnits` limits a source to pairs that use those units. The script prints the sources and asks for YES before changing anything (`--yes` skips the prompt).
- `copy`: optional `CategoryInfo` fields (title, heroTagline, description, intro, quickTips, useCases, seo, faq). Missing fields are written as `TODO:` placeholders, which `unit-data.test.ts` rejects until they are replaced.

The script edits `src/types/index.ts`, `src/lib/unit-data.ts` (units, `categoryDisplayOrder`, `CATEGORY_SECTIONS`, `allPresets`), `src/lib/category-defaults.ts`, `src/lib/category-keywords.ts`, `src/lib/conversion-query-parser.ts` (`UNIT_SPECIFIC_TARGETS`), `src/components/unit-icon.tsx`, `src/lib/category-info.ts` and `src/lib/conversion-sources.ts`, runs lint and prints the follow-up checklist: exact-value tests in `unit-values.test.ts`, the base unit in the reference list of `unit-pages.test.ts`, names without a plural in `unit-label.ts`, finder rules for symbols that clash with existing ones, the finder snapshot against the previous code, and a browser check. New categories go after every existing one, so a shared symbol keeps its current meaning and the new unit is picked by context.
