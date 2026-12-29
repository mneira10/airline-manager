# Airline Founder

A single-player airline management game for the web. Start with a Cessna
Caravan and a small team in Armenia, Colombia.

- [Review the first airport scene](https://airline-manager-ruby.vercel.app/play)
- [Game design, technical direction and roadmap](docs/game-design.md)
- [Airport art guide and generation prompts](docs/airfield-art.md)

## Morning in Armenia

The first milestone is a visual prototype. The aircraft stays parked while the
founder, pilot and ground employee walk around the apron. Flights, the business
simulation and saved games are later milestones.

Drag to pan and scroll or pinch to zoom. After focusing the canvas, use the
arrow keys to pan, plus and minus to zoom, and 0 to reset. Pause freezes the
animation and leaves the camera available. Reduced motion starts paused.

## Development

Use Node.js 26 and npm to match the deployment environment.

```sh
npm ci
npm run dev
```

Open the local Vite address at `/play` for the game. The original public
landing page at `/` still uses Airline Manager.

## Checks

```sh
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

The build runs a strict TypeScript check. Vitest covers camera behavior.
Playwright starts a local production preview and checks both pages. To use an
installed Chromium executable set `CHROMIUM_PATH`. Set `PLAY_URL` to the base
URL of an existing deployment to check that instead of starting a preview.

## Deployment

Vercel builds the Vite entries for both pages and serves `dist/` with clean
URLs. Merging to `master` on GitHub deploys production. After each release
check both the public page and the interactive scene.

## Artwork and type

- [Landing page illustration and generation prompt](docs/illustration.md)
- Barlow and Barlow Condensed by the Barlow Project Authors,
  [SIL Open Font License](public/fonts/OFL.txt).
- [Pixelify Sans](public/fonts/pixelify-sans-LICENSE.txt) and
  [IBM Plex Mono](public/fonts/ibm-plex-mono-LICENSE.txt) via Fontsource.
