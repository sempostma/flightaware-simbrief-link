# FlightAware → SimBrief Converter (Chrome Extension)

Minimal MV3 Chrome extension that injects a "Convert to SimBrief" button on FlightAware pages.

## Dev Setup

- Requirements: Node.js 18+
- Install deps: `pnpm install`
- Build once: `pnpm run build`
- Watch mode: `pnpm run watch`

Load the unpacked extension from the `dist/` directory in Chrome:

1. Open `chrome://extensions/`
2. Enable Developer mode
3. Click "Load unpacked"
4. Select the `dist/` folder

## Structure

- `src/manifest.json` — MV3 manifest
- `src/content/index.js` — injects the button into FlightAware pages
- `src/content/styles.css` — styles for the button
- `src/background/index.js` — background service worker
- `scripts/build.js` — copies `src/` to `dist/`
- `src/icons/icon.svg` — source vector icon (convert to PNG sizes for store)

