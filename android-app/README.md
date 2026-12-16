# SwapUnits for Android

The converter and the calculators as an Android app. It is built from the website's own code in `../src`, so a fix there reaches the app on its next build. It contains no copy of the unit data or the conversion math.

- **What's in it:** four tabs: Convert, Categories (every category by section, with a filter and section jumps), Calculators and Saved, and Settings (theme, language, the home screen widget, privacy policy) behind the gear in the header. The converter (finder, answer card, all categories, currency and bitcoin with live rates, charts, history, favorites), the compound unit converter (where the finder hands off), all 18 calculators, a home screen widget, light and dark themes, and the five languages (the phone's language, or the one chosen in Settings).
- **Reference pages:** links the converter and calculators make stay in the app. A pair page (the result's ↗, the FX sparkline, related pairs), the unit notations and the SI prefix table show the website's own content; a unit page opens the converter on that unit; a holidays page opens the business days calculator for that country.
- **What isn't:** the widget builder and the embeddable web widget, and the category pages' long copy and FAQ. Links to them, and to sources, open in a Custom Tab, in the app's language.
- **Offline:** everything except exchange rates and bitcoin prices. Those come from `https://swapunits.com/api/...` over Capacitor's native HTTP, because the API sends no CORS headers. The site needed no change for the app.

## How it's put together

| Part | What it does |
|---|---|
| Vite (`vite.config.ts`) | Bundles `src/main.tsx` and the shared code from `../src` (`@/` alias). React, Radix, lucide and the rest come from the root `node_modules`; this folder installs only Vite and Capacitor, so there is one React. Tailwind runs with the site's `tailwind.config.ts` and `globals.css`. |
| Shims (`src/shims/`) | Stand in for the three Next modules the components use: `@/i18n/link`, `next/navigation` and `next/link`. Links and `router.push` go through the app's router (`src/router.tsx`) instead of Next's. |
| Router (`src/router.tsx`) | Uses the site's paths (`/`, `/calculators/<slug>`, `/compound-unit-converter`, `/conversions/<category>/<pair>`, `/unit-notations`, `/standards/nist-si-tenfold`; `/measurements/<slug>` and `/units/<category>/<unit>` open the converter on that category or unit, `/holidays/<country>` the business days calculator) plus `/categories`, `/saved` and `/settings` (the header's gear; a screen with a back arrow). Reference pages are `src/screens/reference.tsx`, loaded when opened; a pair page fetches its rates first, as the site's server does. Navigation goes through `history`, so Android's back button walks back through it. Paths the app doesn't have open on the website. |
| Native bits (`src/native.ts`, `android/.../AppWindowPlugin.java`) | API calls to swapunits.com, external links in a Custom Tab, and the system bars following the in-app theme (icon colour, and the strip behind them, which WebView before 140 pads instead of drawing under). The back button closes an open menu or dialog first, then goes back through the app's history. WebView's own `canGoBack` misses entries pushed without a gesture, so when history doesn't move it goes up a level (calculator → list → converter), and from the converter, once history has nothing left (the converter opened from Categories goes back to the list first), it closes the app. |
| Capacitor (`capacitor.config.ts`, `android/`) | The native project. App id `com.swapunits.app`. Edge to edge with `--safe-area-inset-*` CSS variables. |
| App-only text (`src/strings.ts`) | The tab and settings labels in all five languages. Everything else is the site's catalogue. |
| Home screen widget (`android/.../SwapUnitsWidget.java`, `SwapUnitsWidgetPlugin.java`, `src/widget-sync.ts`, `res/layout/widget_*.xml`) | A native widget (4×2, resizable) with four rows: the favorites first, then EUR→USD, kg→lb, km→mi, °C→°F. The app sends the rows whenever favorites or the language change: unit rows already converted and formatted by the site's own code, currency and bitcoin rows as pairs the widget prices itself from `/api/fx?btc=1` (every 30 minutes at most, or when its refresh button is tapped), so their values stay current while the app is closed. A row opens the app on its pair (`swapunits://convert?category=&from=&to=`). Colours are the site's palette, light and dark; the widget's own labels are in the phone's language, the rows in the app's. Settings has an "Add to home screen" button (the launcher asks to confirm). |
| Icons | Adaptive launcher icon, themed-icon layer and splash screen: vector drawables of the SwapUnits logo (`android/app/src/main/res/drawable/`). The Play Store icon is `store/icon-512.png`, made by `node scripts/store-icon.mjs`. |

## Tested

On an Android 16 emulator (WebView 133), debug build: cold start, splash and launcher icon, insets in light and dark, the converter (finder with the answer card, feet and inches, MPG, the compound hand-off), live ECB rates and the bitcoin price over native HTTP, all 18 calculators plus a country's business days page, favorites in Saved, the language switch (Polish finder included), the back button (menus, screens, exit), the Categories tab (filter, section jumps, a tile opening the converter, back to the list), the reference pages in the app (the ↗ and sparkline links, related pairs, the category guide link, unit notations to the converter, the SI prefix page from the converter, Polish copy), the website links (Custom Tab), the home screen widget (added from Settings; rows, live rates and the refresh button, favorites and language changes reaching it, light and dark, the empty state, a row opening its pair whether the app is running or not), and offline use (units and calculators work; rates retry every 5 s and load once back online).

## Building

You need JDK 21 and the Android SDK (platform 37, build-tools 37). On this Mac they're user-local: JDK in `~/.jdks/jdk-21.0.13.1+2`, SDK in `~/Library/Android/sdk`.

```sh
cd android-app
npm install                      # Vite + Capacitor only; the root needs its own npm install too
export JAVA_HOME=~/.jdks/jdk-21.0.13.1+2/Contents/Home ANDROID_HOME=~/Library/Android/sdk

npm run dev                      # in a desktop browser at http://localhost:5174 (API calls proxied to swapunits.com)
npm run typecheck
npm run apk                      # vite build + cap sync + Gradle → android/app/build/outputs/apk/debug/app-debug.apk
npm run open                     # open the project in Android Studio
```

Install the debug APK on a phone with USB debugging on: `$ANDROID_HOME/platform-tools/adb install -r android/app/build/outputs/apk/debug/app-debug.apk`.

## Releasing to Google Play

1. Make an upload key once and keep it out of git: `keytool -genkeypair -v -keystore swapunits-upload.jks -keyalg RSA -keysize 2048 -validity 10000 -alias upload`.
2. Add a `signingConfigs.release` block to `android/app/build.gradle` that reads the keystore path and passwords from `~/.gradle/gradle.properties` (not from the repo).
3. Raise `versionCode` (by one for every upload) and `versionName` in `android/app/build.gradle` (also shown in Settings).
4. `npm run apk:release` builds `android/app/build/outputs/bundle/release/app-release.aab` (shrunk with R8; a release build signed with the debug key was tested on the emulator, native plugins included). Upload it to the Play Console.

### Play Console answers

What the app does, for the forms under "App content" (checked against Play's policies on 2026-12-16):

| Form | Answer |
|---|---|
| Privacy policy | `https://swapunits.com/privacy-android.html` (`public/privacy-android.html` in the site; also linked in the app's Settings, which Play requires). The website has its own, `privacy.html`. Update the app's if it ever adds analytics, ads or crash reporting. |
| Data safety | No data collected, no data shared. The app has no analytics, ads, accounts or crash reporting; favorites, history and settings stay on the device; rate requests to swapunits.com carry only currency codes and a date. Encrypted in transit: yes. |
| Ads | No ads. |
| App access | All functionality available without special access (no login). |
| Content rating | Utility / reference; no violence, sexuality, gambling or user-generated content. Expect "Everyone" / PEGI 3. |
| Target audience | 13 and over (a general tool; choosing under-13 ages brings in the Families policy). |
| Financial features | None. The app shows exchange rates and bitcoin prices for information only: no trading, payments, wallet or loans. |
| Health apps | Not a health app (the height calculator's CDC percentiles are reference data). |
| Government apps | No. Holiday dates cite the laws they come from; the app isn't affiliated with any government. |
| News apps | No. |

Store listing assets:
- App icon: `store/icon-512.png`.
- Feature graphic: 1024 × 500, not made yet.
- Phone screenshots: at least 2. Play allows the long side at most twice the short side, so the emulator's 1080 × 2400 screenshots must be cropped (1080 × 1920 works).

Other requirements:
- Target API 36 or higher (the app targets 37).
- No native libraries, so the 16 KB page size rule doesn't apply.
- The only permission is internet.
- A personal developer account created after 13 November 2023 must run a closed test with at least 12 testers for 14 days before it can publish to production.

## When the website changes

- A fix in `../src` (units, math, finder, calculators, translations) only needs `npm run apk`.
- A new calculator needs an entry in `CALCULATOR_COMPONENTS` in `src/screens/calculator.tsx` (TypeScript flags a missing slug).
- A component that starts importing another `next/*` module needs a shim in `src/shims/` and an alias in `vite.config.ts` and `tsconfig.json`.
- The root `tsconfig.json` and ESLint skip this folder. Check it with `npm run typecheck` here.
