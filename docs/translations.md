# Translations

SwapUnits is written in English and translated on the client. Every language uses the same URLs.
The server always renders English (pages are static, and search engines index English). A visitor
who picks a language in the top bar's menu has the choice stored in `localStorage`. On every page
after that, an inline script hides the page until that language's bundle has loaded, and the page
re-renders in that language. The widget takes `?lang=<code>` instead, without storing it.

Languages (`src/i18n/config.ts`): English (the source) and Polski `pl`. Planned, one at a time:
Deutsch `de`, Français `fr`, Español `es`, Italiano `it`, 中文 `zh`. Their style is set in the
tables below.

## Adding a language

```
node scripts/i18n/language.mjs add <code> --name <own name> [--intl <BCP 47>] [--date-fns <export>]
node scripts/i18n/language.mjs export <code> <work dir>
#   translate the files in <work dir> in place: fill the values, keep the keys
node scripts/i18n/language.mjs merge <code> <work dir>
node scripts/i18n/language.mjs status <code>
npx vitest run src/lib/__tests__/i18n-catalog.test.ts src/lib/__tests__/i18n-finder.test.ts
```

- **`add`** puts the language into `LOCALES` and `LOCALE_INFO` in `src/i18n/config.ts`. Intl decides
  the decimal separator, and `--intl` defaults to the language's main region. It also creates
  `src/i18n/locales/<code>/`, holding:
  - `index.ts`, the bundle, with the date-fns locale;
  - empty `ui.json`, `units.json`, `categories.json` and `finder.json`;
  - an empty `category-copy/`.

  From then on the language is in the menu, and English shows wherever it lacks a translation.
  Its flag in the menu comes from `src/components/language-flag.tsx`. The planned languages' flags
  are there already; a new one needs its own drawn there.
- **`export`** writes the English of everything the language lacks:
  - `ui.json`: interface messages;
  - `units.<section>.json`: unit names, one file per menu section;
  - `categories.json`: category and section names;
  - `category-copy/<slug>.json`: each category page's text;
  - `finder.json`: the words the finder reads.

  Keys starting with `_` are notes for the translator. `_forms` says what each unit form is used for
  in this language's plural rules. `merge` drops these keys.
- **`merge`** reads files by name (`ui*`, `units*`, `categories*`, `finder*`, `category-copy/*`), so
  parallel translators can each return part of a file. Entries with an empty value are skipped, so
  a half-done file can be merged and exported again for the rest.
- **`status`** counts what's left. The catalog test fails until nothing is.
- **Work split.** Polish was done by one translator for units and categories, which settles the
  terms, then two for `ui.json` and two for the category copy, reading the merged `units.json` as
  their glossary.

### What a language may also need in code

- **Numbers.** Results are formatted in English and rewritten by `localizeNumberText`
  (`src/i18n/numbers.ts`). A decimal-comma language groups thousands with a space, the SI way: from
  4 or 5 digits as its Intl locale does, with the locale's own space character (French uses a narrow
  no-break space). A dot as grouping (German `1.234,5`) is never written, because it would read as
  a decimal point when typed back. A decimal-point language other than English writes numbers as
  English does.
- **The finder** reads a translated language on top of English (`src/lib/finder-locale.ts`).
  - Every form of a unit's name and every alias is a word for that unit.
  - Category names and keywords find categories.
  - `finder.json` supplies the connectors ("5 kg **in** Pfund"), the words ignored ("wie viel"), the
    word for "per", and words that read in exact case only.
  - Where a translated word is also an English alias or symbol of another unit, the chosen language
    wins: in Polish "cal" is the inch, not the small calorie. The English reading comes by context.
  - A language written without spaces (Chinese) will need the query segmented before parsing,
    split around the language's words, longest first. This isn't built yet: do it with that
    language.
- **Plural rules** come from `Intl.PluralRules`. A message with a count is translated with
  `t.plural`, one form per category Intl lists for the language.

## Translating

### Hard rules (every file)

- **Facts.** Never change a number's value, a fact, a standard's name or a formula. Lists keep the
  English's length and order: no items added, removed, merged or split.
- **Symbols** stay exactly as written: `m`, `kg`, `lb`, `°C`, `psi`, `km/h`, `L/100km`,
  `MPG (US)`, `fl oz`, `kWh`, `N·m`, `µm`, `Ω`. Keep a space between a number and a symbol.
- **Names** stay as they are: SwapUnits, NIST, SI, ISO, IEC, BIPM, EPA, ASTM, IEEE, Frankfurter.
  The ECB is named in the language, e.g. EZB, BCE.
- **Placeholders** such as `{count}`, `{unit}` and `{link}` stay exactly as written, each once, in
  whatever position the sentence needs. `{count}` may be dropped only from a plural form that
  spells the number out.
- **Numbers** take the language's format (table below). Years are never grouped (1959).
- **Brackets.** Unit labels use ASCII parentheses for variants, e.g. `(US)`, `(UK)`, `(CSS)`, in
  every language, Chinese included. The finder reads a name without its bracket.
- **Reader's gender.** Address the reader without assuming a gender. Rephrase rather than writing a
  gendered participle or adjective about "you".
- **Style.** Write as a native technical writer would, not word for word. Interface labels stay
  short. Buttons and links use the imperative of the register below.
- **Example queries** in messages, e.g. "3 kN/cm² to MPa" or "Try “5 kg to lb”", use the language's
  first connector ("5 kg in lb", "5 kg en lb").

### Language table

| | Register | Decimal / grouping | Quotes | Connector in examples | US / UK in labels |
|---|---|---|---|---|---|
| pl | informal imperative (Wpisz) | `1234,5`, `12 345,6` (no-break space from 5 digits) | „…” | na | (USA) / (UK) |
| de | informal du (Gib … ein) | `1 234,5` (no-break space from 4 digits) | „…“ | in | (US) / (UK) |
| fr | vous (Saisissez) | `1 234,5` (narrow no-break space U+202F from 4 digits; also before ; : ! ? and inside « ») | « … » | en | (US) / (UK) |
| es | informal tú (Escribe) | `1234,5`, `12 345,6` (no-break space from 5 digits) | «…» | a | (EE. UU.) / (RU) |
| it | informal tu (Inserisci) | `1234,5`, `12 345,6` (no-break space from 5 digits) | «…» | in | (USA) / (UK) |
| zh | neutral (请输入, or no pronoun) | `1,234.5` (as English) | “…” | 到 | (美制) / (英制) |

### Terms

| English | pl | de | fr | es | it | zh |
|---|---|---|---|---|---|---|
| converter | przelicznik | Umrechner | convertisseur | conversor | convertitore | 换算器 |
| conversion | przeliczenie | Umrechnung | conversion | conversión | conversione | 换算 |
| unit | jednostka | Einheit | unité | unidad | unità | 单位 |
| base unit | jednostka podstawowa | Basiseinheit | unité de base | unidad base | unità di base | 基本单位 |
| conversion factor | współczynnik | Umrechnungsfaktor | facteur de conversion | factor de conversión | fattore di conversione | 换算系数 |
| approximately | około | etwa | environ | aproximadamente | circa | 约 |
| conversion table | tabela przeliczeń | Umrechnungstabelle | table de conversion | tabla de conversión | tabella di conversione | 换算表 |
| favorites | ulubione | Favoriten | favoris | favoritos | preferiti | 收藏 |
| history | historia | Verlauf | historique | historial | cronologia | 历史记录 |
| calculator | kalkulator | Rechner | calculateur | calculadora | calcolatore | 计算器 |
| compound unit converter | przelicznik jednostek złożonych | Umrechner für zusammengesetzte Einheiten | convertisseur d'unités composées | conversor de unidades compuestas | convertitore di unità composte | 复合单位换算器 |
| SI prefix | przedrostek SI | SI-Präfix | préfixe SI | prefijo SI | prefisso SI | SI 词头 |
| exchange rate (ECB) | kurs (EBC) | Wechselkurs (EZB) | taux de change (BCE) | tipo de cambio (BCE) | tasso di cambio (BCE) | 汇率（欧洲央行） |

### Unit names (`units.json`)

Each unit has five forms. Their use depends on the language's plural rules, and the export's
`_forms` note spells it out.
- `nom` is the singular as written mid-sentence (German keeps the capital: `Kilogramm`). Labels
  capitalize its first letter.
- `gen` is the form after most numbers in a language with only one and other (de, es, it, fr, zh).
  It's the plural, except in Chinese, where every form is the same word.
- `nomPl` and `genPl` serve the few and many counts of Slavic languages. Elsewhere they repeat the
  plural.
- `locPl` is the form after "in" where the language declines it. Elsewhere it's the plural.
- `aliases` are other names people type for this unit only (公斤 for kg, `Pfund` would already be
  the name).
  - Never a symbol.
  - Never a word another unit could mean: a currency is "libra esterlina", never a bare "libra",
    which is the pound weight.
  - Nothing shorter than 3 letters. In Chinese, a single character only when it can mean nothing
    else: 瓦 for the watt, never 度, which is also the degree and the kWh.

Use the language's official SI names (BIPM brochure, national standards body). Use everyday words
as aliases (公斤, `Kilo` is not one: it's the prefix).

### Category copy (`category-copy/<slug>.json`)

Translate every field. `quickTips`, `useCases` and `faq` keep their length and order. `seo` is used
for the browser tab title.

### Finder words (`finder.json`)

| Key | What it holds |
|---|---|
| `connectors` | words between the two units, the first is the one the site writes |
| `fromWords` | a word before the from-unit, ignored ("z kg na lb") |
| `stopWords` | words and phrases ignored anywhere ("wie viel", "combien") |
| `perWords` | the word joining a name's parts as "per" ("Kilometer pro Stunde") |
| `exactCase` | optional: a word that means a unit only in exact case (`{ "KM": "PS" }`, Polish horsepower) |
| `compoundTokens` | optional: words for ft, in, lb, oz, h, min, s in mixed amounts ("5 Fuß 7 Zoll") |

## Writing translatable code

English is the message key: write the English in the code, and the catalog test checks every
language has it. The extractor (`scripts/i18n/messages.mjs`) reads string literals only.

**Client components:**

```tsx
const t = useT();
t('Copy result')
t('Copied {value}', { value })
t.plural(count, '{count} unit', '{count} units')
t.context('category menu', 'Current')    // same English, different meaning: keyed "Current [category menu]"
const names = useNames();
names.unit(category, symbol, englishName)
names.unitInSentence(category, symbol, englishName)
names.unitForCount(category, symbol, englishName, count)
names.category(category, englishName)
names.section(sectionName)
names.pair(category, fromSymbol, toSymbol, englishPairName)
const numbers = useNumbers();
numbers.text(englishFormattedText)       // "1,234.5" -> "1 234,5"; English unchanged
toDisplayInput(stored, locale) / toInputValue(typed, locale)   // number fields: a comma shown, a dot stored
```

**Server components** use the client islands from `@/i18n/components`:
- `<T>Popular conversions</T>`
- `<T vars={{ link }}>{'See {link}.'}</T>`
- `<T text={item.label} />`, where the literal is marked with `msg('…')` where it's defined
- `<UnitName>`, `<CategoryName>`, `<PairName>`, `<N>` for numbers
- `<CategoryText>` for category-info copy
- `<DocumentTitle title="…" />`

Metadata, JSON-LD and source citations stay English.

**Rules:**
- One sentence is one message. Never concatenate translated pieces.
- No `${}` in messages.
- Unit and category names always come from the name helpers, never inside a message.
- A lib function that returns English shown to visitors returns a structured message instead, and
  keeps an English rendering so tests and English output stay byte-identical. Examples:
  - `NotationMessage` in `unit-notations.ts`;
  - the `Say` templates in `compound-units.ts`;
  - `describeUnlistedExactSymbol` in the parser.

## Review checklist

- `node scripts/i18n/language.mjs status <code>` shows everything done.
- The catalog and finder tests pass, and `npx tsc --noEmit`, `npm run lint` and `npm test` are
  clean.
- Check in the browser (language menu, `localhost:3000`):
  - the homepage finder, including typing in the language;
  - a category page, a pair page and a unit page;
  - `/units` and the calculators;
  - the compound converter;
  - `/widget?lang=<code>`.
- Read for:
  - gendered forms addressed to the reader;
  - example queries still using "to";
  - unit names that contradict `units.json`;
  - numbers in English format;
  - a unit name or alias that takes over another unit in the finder.

  For the last, run `node scripts/i18n/language.mjs status <code>`: it lists words two units share.
