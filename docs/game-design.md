# Airline Founder

*Start with one plane, two employees and a spreadsheet. Build an airline that can fly without you.*

Airline Founder is the working title of an airline management game for the web. The first playable follows one player running a present-day Colombian airline. At first, checking in a passenger takes you away from the ramp. Years later, you might be deciding where to open your third hub or what software your engineering team should build.

![Pixel art of passengers at a yellow awning beside a turquoise hangar, with a pilot and a white, teal and yellow Caravan on the apron.](first-departure.png)

*First departure in Armenia, Colombia. This concept image sets the visual direction. The playable airport needs separate scenery, characters, vehicles and aircraft that can move independently.*

## What we build first

**Version 0.1 · The First Departure** covers one working day. The goal is to get the aircraft home and finish the day with an operating profit. The first milestone is a satisfying departure. The first playable includes the return trip and the financial consequences of the player's decisions.

| Area | First playable |
| --- | --- |
| Home | One hand-built isometric airport inspired by El Edén in Armenia, Colombia (AXM). A hangar, office, check-in window, apron, taxiway and runway. |
| Network | One destination in Medellín, proposed as Olaya Herrera (EOH). Show the away turnaround on the regional map. Only the home airport needs a detailed scene. |
| Team | A visible, customizable founder, one pilot and one ground employee. Each can do one job at a time. |
| Fleet | One high-wing, nine-passenger Cessna Caravan. Its location, availability, load and next assignment matter all day. |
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

## What to learn from the first build

1. Can a new player work out what is holding up the plane by watching the airport?
2. Can they see the cost of a delay or an empty return before accepting a job?
3. Is there something worthwhile to do after takeoff, and can they speed through a quiet period?
4. Can they explain their end-of-day result and name a job they would happily delegate?

Use those answers to decide what to add next. Exact prices, time compression, demand, failure conditions, the pace of automation and the depth of the wider world remain open.
