# Airline Founder

A single-player airline management game for the web. Start with a Cessna
Caravan and a small team in Armenia, Colombia.

- [Play Airline Founder](https://airline-manager-ruby.vercel.app/play)
- [Game design, technical direction and roadmap](docs/game-design.md)
- [Airport art guide and generation prompts](docs/airfield-art.md)

## A first day to try

1. Open **Routes & fleet**. Click any of the six cities to compare both legs,
   fares and costs of AF001. Leave it on Medellín for the coffee challenge.
2. Select **Plan delivery** for Café Los Andes and book the 10:30 round trip.
   It reaches Medellín with five minutes to spare.
3. In **Schedule**, add another round trip. Try Bogotá on HK-002 at 08:30.
   Change the fare to see the load and profit change.
   Each extra plane comes with crew and a day lease. You pay on first booking.
4. Open **Crew plan**. Give check-in and boarding to the founder, preflight
   to the pilot, then baggage and fuel to the ground employee. Run at 8×.
5. Decide whether to wait for the family. If you want both the delivery and
   the extra fares, go back to **Schedule** and try moving the delivery earlier
   on HK-003 before dispatch. Check whether the added lease is worth it.
6. Watch the Caravan leave. Open **Routes** to track departures or use **Next
   event** to jump to the next departure, landing or completed turnaround.
   The clock pauses at each jump.
7. Once all aircraft are home and serviced, read **Accounts**. Add a trip
   if time allows or start the next day. Crew plan now offers a checklist.
   Schedule can repeat yesterday’s extra passenger trips at today's demand.

## Morning in Armenia

Get six passengers aboard AF001 for the 08:00 departure. Start at 06:00.
The clock waits for your dispatch decision when everyone is aboard.

**Crew plan** is where you manage the whole shift. Open it above the
portraits, from the flight card or by selecting the Caravan. Select a person
on the apron or their portrait to highlight their schedule and column.
The check-in window, baggage cart and active fuel cart highlight their job
rows. You can still assign anyone on the team.

Select **Assign** to start a job or **Queue** to add it after the person's
current work. A dash means that person cannot do the job. Boarding waits for
check-in, preflight, loading and refueling.

The timeline shows who works in parallel. Use the up arrow beside a queued
job to move it earlier. Select **Move here** or **Take over** to change who
does the work. The × on an assignment removes it. Once every job has a plan,
the board estimates the ready time, including walking.

Pause to plan and reassign crew. Progress carries over when someone takes
over a job. At 1×, a game minute takes two seconds. Use 3× or 8× to speed up
and Space with the airport focused to pause or resume. Reduced motion starts
paused. Switching tabs suspends the clock. Reloading restores play paused.

Drag to pan and scroll or pinch to zoom. After focusing the canvas, use the
arrow keys to pan, plus and minus to zoom, and 0 to reset. Escape closes the
current panel. The camera also works while paused.

## Running the airline

Each round trip includes two legs and 30 minutes of ground time at each
end. Further flights need 15 minutes of notice and a slot between 08:30 and
20:00 including the final turnaround. Move a pending trip to adjust departure
time or aircraft. Tickets stay booked and the replacement must fit everyone.
Canceling the last unused booking for an aircraft refunds its day lease.

A different local shipper offers a delivery each day. Crates replace outbound
seats and a missed deadline forfeits the fee. Income and trip expenses settle
when the aircraft lands back in Armenia. Cash already reflects day leases,
payroll, rent and interest. Prices, loads and timings are playtest values.

**Accounts** also contains export, import and new company controls. Saves are
stored in this browser on this device. Keep one game tab open at a time and
export a backup before moving devices or clearing browser data.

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
crew routes, schedules, finances, save validation and camera controls.
Playwright starts a local production preview and checks both pages,
including a multi-aircraft day, moving a trip, deliveries and backup recovery. To use an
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
