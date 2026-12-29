# Airline Founder

A single-player airline management game for the web. Start with a Cessna
Caravan and a small team in Armenia, Colombia.

- [Play the morning shift](https://airline-manager-ruby.vercel.app/play)
- [Game design, technical direction and roadmap](docs/game-design.md)
- [Airport art guide and generation prompts](docs/airfield-art.md)

## Morning in Armenia

Get six passengers aboard AF001 for the 08:00 to Medellín. Start at 06:00
and choose a crew member or open the flight checklist by selecting the Caravan.
You can also select the check-in window, baggage cart or active fuel cart.
Finish check-in, preflight, loading and refueling, then assign boarding.
The shift ends when the Caravan is ready, even if you run late.

Pause to plan and reassign crew. Progress carries over when someone takes
over a job. At 1×, a game minute takes two seconds. Use 3× or 8× to speed up
and Space with the airport focused to pause or resume. Reduced motion starts
paused. Switching tabs suspends the clock. Reloading starts a fresh shift.

Drag to pan and scroll or pinch to zoom. After focusing the canvas, use the
arrow keys to pan, plus and minus to zoom, and 0 to reset. Escape closes the
current panel. The camera also works while paused.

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

The build runs a strict TypeScript check. Vitest covers the simulation,
crew routes and camera controls.
Playwright starts a local production preview and checks both pages,
including a complete morning shift. To use an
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
