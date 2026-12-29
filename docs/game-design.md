# Airline Founder

*Start with one plane, two employees and a spreadsheet. Build an airline that can fly without you.*

Airline Founder is the working title of a **single-player airline management game for the web**. You run a present-day Colombian airline. At first, checking in a passenger takes you away from the ramp. Years later, you might be deciding where to open your third hub or what software your engineering team should build. When rival airlines arrive, the local simulation will run them. Each player controls their own clock and company.

![Pixel art of passengers at a yellow awning beside a turquoise hangar, with a pilot and a white, teal and yellow Caravan on the apron.](first-departure.png)

*First departure in Armenia, Colombia. This concept image sets the visual direction. The playable airport needs separate scenery, characters, vehicles and aircraft that can move independently.*

## Roadmap to the first playable

This is a living design document. Update the plan as we see what actually works in the browser. The first review established the airport and its art direction. The current build combines the morning shift with dispatch, a regional network, accounts and repeatable days. Passenger satisfaction and other disruptions remain open.

| Phase | What we build | What we review |
| --- | --- | --- |
| 1. Foundations | Set up the web app, separate simulation, world and UI code, add automated tests and configure Vercel. | The landing page at `/` and the prototype at `/play` both work on the deployed build. |
| 2. Bring Armenia to life | Establish a pixel art guide, terrain, vegetation, hangar, office, apron and runway. Add the Caravan, founder, crew, vehicles, ambient animation and a camera. | Can you recognize the place, follow the tiny people and enjoy watching the airport? |
| 3. Make time matter | Add a clock, pause and speed controls, job assignments, aircraft states, refueling, baggage and boarding. | Can you see what is holding up a departure and reassign someone to fix it? |
| 4. The first departure | Add scheduling, the contract board, taxiing, takeoff, flight tracking, the regional map, landing and turnaround. | Can you follow one aircraft out and back and judge whether another job fits? |
| 5. Make it a game | Add costs, revenue, passenger satisfaction, surprises, an end-of-day report and save/load. | Can you finish a profitable day, understand the result and resume the same company later? |

### Current review · [A working airline](https://airline-manager-ruby.vercel.app/play)

**Can we make a better plan than waiting for the family every time?** Open Routes & fleet, leave AF001 on Medellín and take the coffee delivery at 10:30 on the Caravan. The first return frees the plane at 10:20. The shipment reaches Medellín at 11:10. Waiting twenty minutes for three fares pushes the delivery to 11:20 and loses the $480 fee. The offer adds $270 in fares, $21 in handling and $30 in delay costs. With that shipment at risk, waiting cuts day profit by $261. Try another aircraft or move the shipment to protect the deadline.

The [short playthrough](../README.md#a-first-day-to-try) covers the whole loop. These are provisional rules for this build.

- **Region.** Every round trip starts in Armenia, stops at one destination and returns to El Edén. The selectable markets are Medellín (EOH), Bogotá (BOG), Cali (CLO), Cartagena (CTG), Bucaramanga (BGA) and Pasto (PSO). The map is an original pixel illustration with live flight positions. Armenia is the one detailed airport.
- **Plan before paying.** The nine-seat HK-001 is owned. The six-seat HK-002 costs $380 per day and the 18-seat HK-003 costs $1,150. A lease starts with a booking and includes crew. Moving or canceling the last unused reservation returns its lease cost. Compare the same trip across planes before committing.
- **The first departure.** Pick AF001’s route before dispatch. Six passengers have booked outbound and seven are booked home. A family of three offers to buy the remaining seats at the standard fare. Dispatch starts the operating day. The crew grid covers the opening service. Contract handling covers the rest. Only HK-001 uses the illustrated stand. Leased aircraft fly from other stands and appear on the map and schedule.
- **Additional service.** Set a time and choose Saver, Standard or Flex. Lower fares attract more customers. Demand varies by day and falls as seats sell. Existing passengers keep their tickets if a service moves. Both legs and both 30-minute turns must fit. New bookings start at 08:30 or later, use 15-minute slots, require 15 minutes of notice and finish service by 20:00. Actual delays can run past that cutoff.
- **Dispatch.** A late launch uses up gaps and pushes later flights on the same plane. Delays cost $3 a minute after a ten-minute allowance. Schedule previews changes to timing, capacity and lease costs. Next event advances the whole fleet to its next departure, arrival or completed turn and pauses.
- **Freight.** A rotating daily offer pays for delivery by a deadline. Each crate uses one outbound seat. Missing the deadline forfeits the payment. The player can accept the offer with a passenger trip, move the booking or cancel before departure.
- **Books.** The company starts with $15,000 and a $350,000 loan. Payroll, rent and interest total $295 daily. Leases debit immediately. Fares, delivery fees and operating costs settle on the return landing. The schedule shows trip contributions and a day forecast after fixed costs. Accounts itemizes actual cash flow, lifetime passengers, completed round trips and best day.
- **Tomorrow.** Finish all turns to review the day. Add more work while there is time or start a new day. Yesterday’s extra passenger trips can be quoted again as a group with fresh demand. A checklist can fill open crew tasks without changing manual assignments. Daily leases and shipments expire.
- **Saves.** The browser keeps one company in IndexedDB with a temporary local copy for unfinished writes. Reloading pauses the simulation. Export and import JSON from Accounts to move the save. Confirm before replacing the company.

Review the trade-offs around full versus smaller planes, the usefulness of the schedule between departures and when the checklist should unlock. The old paper scenario below remains a design reference. The playable timings above take precedence.

### The morning shift

**Can you tell what is holding up the 08:00 to Medellín?** Start at 06:00 with six passengers booked on AF001. Crew plan is the single place to assign jobs. Open it from the crew bar, the flight card or the aircraft. Selecting a person on the apron or a portrait highlights that person's schedule and column. The check-in window, luggage cart and active fuel cart highlight their job rows.

The following timings and qualifications are playtest settings. The three people work in parallel. Each needs time to walk to the next station, and switching people preserves the work already done.

| Job | Who can do it | Work time |
| --- | --- | --- |
| Check in six passengers | Founder | 32 min |
| Preflight check | Pilot | 40 min |
| Load three bags | Ground crew or founder | 30 min |
| Refuel the Caravan | Ground crew or founder | 27 min |
| Board six passengers after the four other jobs finish | Founder or pilot | 18 min |

**Crew plan.** The first playtest exposed a missing decision. The player could decide to refuel after baggage but had to watch the clock to give the order. Now the player can give both orders at once. The board above the crew portraits shows all three schedules on a common time scale. The assignment grid below the timeline shows every job and all three people. A button means that person can do the job. A dash marks a role that cannot. Assignments, handoffs and cancellations happen directly in the grid. The up arrow on a queued job moves it earlier. The clock keeps its current speed while planning. Pause to think.

**Who can do what?** The individual crew menus and flight checklist duplicated the planner. Consolidate all orders in the same grid and keep every role visible while the player compares qualifications. Selecting a column heading switches the highlight. The timeline shows passenger and bag counts during service and progress percentages for preflight and refueling. Restarting the morning requires confirmation. Canceling restores the current plan.

Each person starts the next job automatically and walks straight to its station. The schedule accounts for travel, partial progress and waiting for others. Boarding always stays last, even when assigned first. Once every remaining job has an owner, the board can forecast when the plane will be ready. Select a planned job to change its place, move it to someone else or remove it. Moving a job ahead of active work preserves the unfinished job. Taking over an active job starts it immediately and puts any interrupted work next in line.

**Try it.** Queue check-in then boarding for the founder, preflight for the pilot, and loading then refueling for ground crew. Swap the two ramp jobs and compare the estimates. Resume the clock and watch how the founder waits for the ramp to clear.

Time runs at one game minute every two seconds at 1×. Use 3× and 8× to move ahead or pause to plan. A hidden tab suspends play. Reduced motion starts the game paused. A late crew can still finish. When the last passenger boards, the clock waits for a choice. Dispatch, hold for the family or replay the morning while keeping the schedule.

**First review · Morning in Armenia.** The approved scene features the parked Caravan, hangar, moving crew and simplified vegetation. Drag down to see the coffee farms. The [art guide](airfield-art.md) records the palette, scale and layering decisions.

**How we iterate.** The PM reviews deployed milestones and sets product priorities. Engineering can continue through successive milestones while the PM is away. The engineering lead coordinates contributors when useful, integrates their changes, tests the result, manages merges and verifies the deployment. Each handoff includes a link, what to try, known limits and the next decision. Record material changes here so future work starts from the latest agreement.

## The first playable

**Version 0.1 · The First Departure** originally targeted one working day. The scope has since grown to cover multiple planes, routes and days. The goal is to get the aircraft home and finish the day with an operating profit. The first playable includes the return trip and the financial consequences of the player's decisions.

| Area | First playable |
| --- | --- |
| Home | One hand-built isometric airport inspired by El Edén in Armenia, Colombia (AXM). A hangar, office, check-in window, apron, taxiway and runway. |
| Network | Six destinations from Armenia, with Olaya Herrera (EOH) in Medellín as the initial choice. Show away turns on the regional map. Only the home airport needs a detailed scene. |
| Team | A visible, customizable founder, one pilot and one ground employee. Each can do one job at a time. |
| Fleet | A high-wing, nine-passenger Cessna Caravan and two optional day leases. Location, availability, load and next assignment matter all day. |
| Planning | Individual passenger flights, a small selection of one-off contracts and a timeline showing where the plane will be. |
| Operations | Prepare the plane, assign people, board, depart, track the flight, turn it around and bring it back. |
| Time | Real time with pause and adjustable speed. The player can plan while paused and skip quiet stretches by speeding up. |
| Money | Show cash, debt, expected and actual revenue, operating costs and the day's result. |

Leave hiring, recurring timetables, departments, research, additional hubs and simulated competitors for later. One detailed airport is enough to test the first day.

## The first five minutes

### Monday, 06:00 · The hangar

The morning mist is lifting. Your pilot is drinking coffee, the aircraft is parked outside its rented hangar, and the office contains a cheap desk, an old computer and a disproportionately expensive coffee machine. A spreadsheet shows six passengers booked on the 08:00 to Medellín.

**Give the aircraft a plan before offering upgrades.** Open its timeline. Check the return leg, turnaround times and the gap before the afternoon service. The outbound trip should never leave the player wondering what the plane will do at the other end.

### On the apron

You assign the ground employee to baggage and the pilot to preflight checks. Your founder steps behind the check-in counter. The fuel truck arrives. Do you leave the queue, interrupt baggage loading or let the truck wait?

Click a person, aircraft or facility to issue an order. Show who is walking where, which task is waiting and why. For refueling, the interesting choice is how much to take given the trip, fuel price and payload. The assigned person handles the hose. Optional hands-on minigames remain an idea to revisit after testing the basic loop.

### 07:55 · Three empty seats

> A family of three will pay full fare if you hold the flight for 20 minutes. Take the extra $270 or leave on time?

In our first playthrough on paper, we **waited**. A yellow taxi pulled up at 08:17. The founder printed three boarding passes and the plane departed at 08:20 with all nine seats sold. At \$90 per seat that's \$810 in fares. The extra \$270 is already in that total.

The flight had 30 minutes of slack before the next departure. The delay spent 20 of those minutes. Show the remaining ten and any effect on waiting passengers. Give the player enough information to judge the risk. The same decision on a tight afternoon schedule could upset several flights.

> **Achievement unlocked — Technically an Airline**
>
> Complete your first commercial departure.

### 08:20 · Your entire company is airborne

Watch the propeller spin up and the aircraft taxi, take off and climb over the mountains. Zoom out to follow it across a pixel-art map of Colombia. Zoom back in to see the founder return to the office. The same clock and aircraft schedule drive both views.

While the plane is away, the next useful action is to find work for it. A coffee exporter needs a shipment delivered before noon. Will it fit between the morning return and the next booked service? The answer should be visible before accepting.

## The aircraft's working day

**Plan → operate → optimize → expand.** At the start, the player plans individual flights. Recurring services become valuable once the player has evidence that a market exists. Eventually a dispatcher or software can handle routine scheduling.

This example includes the choice to wait. All timings, prices and aircraft economics here are invented for playtesting.

| Local time | HK-001 · Cessna Caravan |
| --- | --- |
| 06:00–08:00 | Prepare the aircraft, check in six passengers and load baggage |
| 08:00–08:20 | Hold for the family |
| 08:20–09:00 | Armenia → Medellín |
| 09:00–09:30 | Turn around in Medellín |
| 09:30–09:40 | Ten minutes of remaining slack |
| 09:40–10:20 | Medellín → Armenia |
| 10:20–10:50 | Turn around in Armenia |
| 10:50–14:00 | **3 hours 10 minutes available** |
| 14:00–14:40 | Armenia → Medellín |
| 14:40–15:20 | Turn around and allow time for delays |
| 15:20–16:00 | Medellín → Armenia |
| From 16:00 | Park overnight and review the day's results |

Show this as a horizontal timeline. Let the player move a flight, insert a job and preview the consequences before committing. Account for the aircraft's starting location, capacity, crew, travel time, turnaround and any empty flight home. Flag conflicts at the affected leg. A free hour at the wrong airport is worth very little.

### Two ways to earn money

- **Scheduled service.** Choose a route, departure time and fare. People book seats. Try individual flights before committing to a repeat service.
- **Contracts.** Choose among charters, tourism groups, time-sensitive shipments and cargo that can share a passenger flight. Eventually regular customers might offer repeat business.

| Example offer | Payment | Decision |
| --- | ---: | --- |
| Café Los Andes needs 350 kg of coffee samples in Medellín before noon | $480 | Can a dedicated flight get back in time, and will the empty leg eat the profit? |
| Express Cargo wants 80 kg on the next scheduled flight | $110 | Is there room after passengers, baggage and fuel? |
| Hotel Mirador needs six visitors flown to Cali | $620 | Once more destinations exist, is the detour worthwhile? |
| A wedding party wants a Saturday charter | $1,200 | Once planning spans multiple days, is it worth reserving the aircraft? |

Idle time is an opportunity. An additional round trip, a contract, preventive maintenance or protection against delays can each be the right use of a gap.

For instance, take the coffee job at 10:50. Using the example times, the plane arrives at 11:30, leaves Medellín at 12:00, lands back home at 12:40 and is ready again at 13:10. That leaves 50 minutes before the afternoon flight. Both legs and both turnarounds count against the value of the job.

### A useful end-of-day report

The paper scenario started with **\$15,000 cash, \$350,000 outstanding debt and an unknown reputation**. Treat these numbers as placeholders. Separate fares and contract payments from fuel, labor, airport charges and other costs. Show which legs earned money, where the aircraft sat idle, what caused delays and how much cash remains. A full flight can still lose money.

The first playtest succeeds if the player can explain why they made or lost money and has a plan for tomorrow.

## The look and feel

The airport should be enjoyable to leave running on a second monitor. Give every moving figure a purpose. Seeing the baggage cart still halfway across the apron should explain why the plane is waiting.

- **Pixel art.** Use a raised, three-quarter isometric view, clear pixel edges, expressive little sprites and recognizable aircraft silhouettes. The concept above won out over a low-poly 3D miniature and a more realistic treatment.
- **A sense of place.** Start in Colombia's coffee region. Green slopes, banana trees, bougainvillea, a weathered turquoise roof, a yellow awning, a windsock and rain on the concrete make the tiny airfield feel lived in. The Caravan's white body, teal stripe and yellow sunburst tail make it easy to follow.
- **Life between departures.** Passengers queue, staff walk, carts roll, the propeller spins and runway lights blink. Morning fog, moving shadows, rain, sunset, a sleeping dog and a little airport café are opportunities for atmosphere as the art grows.
- **Continuous scale.** Keep the aircraft in the same place in the simulation as the player zooms between ramp, region and eventually world. A plane in transit should always be traceable. The map can simplify detail as the camera pulls away.
- **Language and geography.** Use English throughout. Use real places, aircraft types and geography, with simplified airport layouts and simulation where that helps play. Regional scenery and architecture should make a future Japanese hub feel different from Armenia. Country-specific dialogue, office culture and whole local economies are outside the current scope.

## How the founder's job changes

**Expansion and innovation are the long-term goals.** Company building gives you the people and tools to pursue them. Competition gives you a reason to act before somebody else does.

The player manages an airline and its operations at multiple hubs. The airport comes alive through the work your airline does there. The founder is a visible member of the team, directed from above alongside everyone else. Early on, their time is the scarce resource.

| Stage | Decisions the player makes | Work the player can hand off |
| --- | --- | --- |
| Founder | Who meets the fuel truck while passengers are waiting? | Check-in, refueling and baggage |
| Dispatcher | Which trips and contracts fit around existing bookings? | Repeated routes, then day-to-day scheduling |
| Manager | Which fares, markets and aircraft earn a return? | Routine pricing and route analysis |
| Director | Which hub needs staff, aircraft, equipment or a maintenance facility? | Local and regional operations |
| CEO | Where do we expand, and which technologies are worth developing? | Established divisions, at the player's discretion |

Treat these as shifts in responsibility. The player should be able to return to the original airfield and personally dispatch a Caravan years after hiring a manager. A memorable milestone after the first playable is watching the team complete an entire flight without the founder's help.

### A startup on the apron

Build tools to solve problems the player has felt. For example, seven email requests for tomorrow's flight are waiting when the founder returns to the office. After the aircraft's day is planned, what is the best use of scarce cash?

| Illustrative choice | What changes |
| --- | --- |
| Hire a receptionist for $650 a month | A person can take bookings and work the check-in window. |
| Pay a freelancer $2,500 for a booking site in seven days | Customers can book online. Someone still has to check them in. |
| Keep doing it yourself | Save toward a second plane and keep spending founder time at the desk. |

Later the player might fund a self-service kiosk, hire a dispatcher or build scheduling software that considers demand, fuel costs, maintenance and weather. Repeating a timetable saves a few clicks. Delegating scheduling frees the player to think about the next market.

| Team | Potential projects |
| --- | --- |
| Engineering | Online booking, self-service check-in, dynamic pricing and scheduling software |
| Maintenance | Quicker turnarounds, preventive work, in-house repairs and predictive maintenance |
| Research and development | Efficiency improvements and modifications that make new routes viable |
| Marketing | Advertising, reputation, loyalty programs and repeat business |
| Operations | Staffing, dispatch, new hubs and regional managers |

The office could grow from a spreadsheet and a coffee machine into a pixel-art headquarters where the player can see engineers, developers and managers working. Selling software to other airlines, designing aircraft or manufacturing them are speculative late-game ideas. Their value depends on how they change airline decisions.

### What comes after scheduling

Imagine you operate eight planes. Your team flags strong demand in Leticia, but the current fleet makes the route expensive. You could find a better aircraft on the used market, invest in efficiency, establish a closer base, seek a transport contract or let a rival take the opportunity. **Choosing which problem to solve next is the player's new job.**

The first big aircraft upgrade should feel earned. Grow from the nine-seat Caravan into a regional operation with a 19–50 seat turboprop, then work toward larger jets and eventually a wide-body fleet. A more heavily financed start with a jet could be a replay scenario. The main campaign starts small in the present day.

Allow the network to develop around one hub, several hubs or direct routes. Each hub can have its own aircraft, staff, ground equipment and maintenance capacity. A future network might connect Armenia, Bogotá, Medellín and Miami. A later campaign could start anywhere in the world.

As the network grows, disruptions test the player's plans. A thunderstorm closes a runway, passengers risk missing connections and a crew is about to run out of working time. Cancel a flight to protect the schedule, swap aircraft or divert to a second hub and make room on the ground there.

## A serious business with a sense of humor

Keep the consequences understandable. Let the joke come from characters, achievements, headlines and the familiar absurdities of running a startup. An investor wants “the Uber of the skies.” A two-week engineering estimate turns into six. An employee requests a beanbag chair and productivity inexplicably goes up by 3%.

Competitors are fictional airlines with original identities, founders and liveries in a real world. Puns are welcome. **PATÁN** is the favorite example, an overconfident incumbent with a triumphant arrival flourish and the slogan “You're welcome.”

> **PATÁN announces record profits, increases baggage fees anyway.**

> **AirLy raises $200 million despite having yet to operate a flight.**
>
> “We're fundamentally a technology company,” says the CEO.

Other brainstormed names include Avian't, RyanFare, United-ish and Spiritually. These are writing sketches. Finalize names and visual identities before using them in the game.

Eventually rivals could buy aircraft, pursue contracts, change fares, compete for passengers, accumulate debt, merge or fail. A tiny new operator might show up at your original airport. Price wars, acquisitions and a fully simulated field of competitors are later possibilities. They do not need to exist for the first day to work.

## Technical direction

Run the single-player game in the browser. The player can open the game without an account. There is no shared world or server clock.

| Responsibility | Choice | Reason |
| --- | --- | --- |
| Simulation | Plain TypeScript | One clock and one set of rules govern aircraft, staff, schedules and money. The same decisions should give the same result at every animation frame rate. |
| Animated world | PixiJS | Render layered pixel sprites, depth, camera motion and eventually the regional map. We own movement rules and camera behavior. |
| Management interface | React and CSS Modules | Use browser controls for timelines, forms, reports, messages and the contract board. Keep the busy animation loop out of React. |
| Development and delivery | Vite and Vercel | Produce a static build for both the landing page and game. GitHub updates to `master` deploy to production. |
| Saves | IndexedDB and manual export/import | Store versioned game data locally. Clearing browser data can remove saves. Export provides a backup and a way to move between devices. |
| Tests | Vitest and Playwright | Exercise the rules without graphics, then verify the actual browser experience, controls and both entry points. |

Keep the following boundaries as the game grows. Create modules when they have real work to do.

- `src/simulation/` owns game time, decisions, events and results. It can advance a whole day in a test without opening a browser.
- `src/world/` draws the airport and translates camera input. The regional map uses a canvas terrain layer and interactive markers in the UI. It animates what the simulation says is happening. Closing the map should never interrupt a flight.
- `src/ui/` displays relevant changes and sends player actions to the game. A propeller spinning should never trigger a refresh of the finance report.
- `src/data/` holds airport, aircraft and scenario definitions. `src/persistence/` saves and restores the company independently of graphics objects.

Keep the first build local. A Web Worker is an option if profiling shows that simulating a growing network slows the interface. Accounts, cloud saves and a backend can wait for a demonstrated need.

## What to learn from the first playable

1. Can a new player work out what is holding up the plane by watching the airport?
2. Can they see the cost of a delay or an empty return before accepting a job?
3. Is there something worthwhile to do after takeoff, and can they speed through a quiet period?
4. Can they explain their end-of-day result and name a job they would happily delegate?

Use those answers to decide what to add next. Exact prices, time compression, demand, failure conditions, the pace of automation and the depth of the wider world remain open.
