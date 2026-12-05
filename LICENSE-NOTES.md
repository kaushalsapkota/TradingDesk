# Third-party licences

## TradingView Lightweight Charts 4.2.0

- Files: `public/vendor/lightweight-charts.standalone.production.js`, licence text in `public/vendor/lightweight-charts.LICENSE.txt`, notice in `public/vendor/lightweight-charts.NOTICE.txt`.
- Licence: Apache License 2.0. Copyright (c) 2024 TradingView, Inc.
- **Attribution requirement:** TradingView asks that products using Lightweight Charts show the attribution notice and a link to https://www.tradingview.com/ on a page available to users. Version 4.2 shows a small TradingView logo link on each chart by default (the `attributionLogo` layout option). **Keep that logo visible**: don't set `attributionLogo: false` in the page code. The Disclaimer page (`public/legal/disclaimer.html`, "Credits") also carries the notice and link.
- Keep the licence and notice files next to the library, and keep the `@license` comment at the top of the minified file.
- The vendored file is unmodified from the npm package `lightweight-charts@4.2.0`. To update it: `npm pack lightweight-charts@<version>`, extract, copy `dist/lightweight-charts.standalone.production.js` and `LICENSE` into `public/vendor/`, then rebuild.

## Fonts (Google Fonts)

- Manrope, Inter and IBM Plex Mono are loaded from Google Fonts. All three are licensed under the **SIL Open Font License 1.1**, which allows use in commercial products, including loading them on a paid site. No attribution is required in the app.
- Loading from Google sends visitors' IP addresses to Google (mentioned in the privacy template). If you'd rather self-host, download the font files, put them in `public/fonts/` with their OFL licence text, and replace the Google Fonts `<link>` tags in the source page.

## @netlify/blobs

- Server-side dependency used by the sync and AI-limit storage. MIT licence. Installed by Netlify at build time from `package.json`; not shipped to browsers.

## Data and content sources

- Yahoo Finance, Google News RSS and Polymarket's Gamma API are third-party services accessed at runtime. Their terms, not an open-source licence, govern use of their data. See SELLING.md, section 1.
- Lesson text, animations and the candle mark/icon in `public/icons/` are original to this project.

## This project's own code

- `runtime-shim.js`, `gate.js`, `gate.css`, the Netlify functions, build and test scripts are written for this product and belong to its owner. Choose and add your own licence terms if you share the source with buyers.
