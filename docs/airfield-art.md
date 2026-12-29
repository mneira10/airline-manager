# Morning in Armenia

The [approved concept](first-departure.png) is the reference for the color palette, camera angle and overall proportions. For each milestone, compare the running scene with this image and check the things a still picture cannot show, especially movement and readability at different zoom levels.

## Working art guide

- **Composition.** The office and yellow awning sit to the left of the parked aircraft. Keep the taxiway and pale apron open enough to trace routes. Draw the Caravan's high wing as a continuous span with a strut on each side.
- **Color.** Use warm highlights, violet shadows and a dark outline on important figures. The turquoise roof, gold tail and orange safety vest let a player distinguish buildings, aircraft and crew at a glance.
- **Scale.** The original apron fits a 960 × 540 area within a 960 × 1440 world. The extra height shows the Andes and coffee plants on narrow screens. Characters are about 34 source pixels tall, drawn at twice that size in world units. Anchor people at the center of their feet.
- **Animation.** Use crisp nearest-neighbor sampling and stepped silhouettes. Keep a distinct stance for each job. The walk cycle has eight frames, with separate breathing and blink poses when idle. The windsock flexes from the pole outward.
- **Layers.** The [valley and apron](../public/airport/valley.png) form the background. The [Caravan](../public/airport/caravan.png) has a transparent background. Its ground shadow, cones, crew and wind effects are drawn separately in code. The tug, hangar and vegetation are part of the scenery in this review build.
- **Review.** Check a laptop, a portrait phone and landscape after rotation. The aircraft should be grounded on its wheels. The location label should leave the windsock clear at the initial view. Check the pause button and reduced-motion preference. Inspect the airport in motion and with the camera zoomed in.

## Artwork provenance

We used the built-in OpenAI image generation tool with the approved concept as the reference. The environment took two passes. Only the extended valley and the aircraft ship with the game. The character sprites and animated details are original code.

### 1. Clear the apron

> Use case: precise-object-edit. Edit this reference into a beautiful playable GROUND BACKGROUND LAYER for the same isometric pixel game, 16:9 wide landscape. Preserve the extraordinary cozy tropical hand-pixeled aesthetic, crisp pixel edges and lighting. Remove the aircraft, all people (including those in the building), the baggage trolley with suitcases and their shadows, and the windsock and pole (they will be independent sprites). The concrete parking apron thus becomes an EMPTY open clear space, huge, ready to place a separate large plane in-game. Keep the cones, the little parked yellow tug in the back of the hangar, the puddles and painted lines. Preserve high-contrast detail and color.
>
> Slightly WIDEN the camera view (pull back about 20%) to put a bit more lush green tropical scenery above the building and around the edges, more room for the windsock to be added later. Include a bit more taxiway up right, painted tarmac and some vegetation along the bottom edge. Show the whole hangar in the upper left quadrant, including its distinctive rusty turquoise corrugated roof, yellow awning on the check-in window, wood bench with flowers, staircase, tools. Pink bougainvillea and coffee branches in lower left. Keep the angled curving yellow line going around on right. Open empty center and center-right for airplane sprite, very important. Keep an isometric orthographic view with NO sky and NO horizon. Consistent enlarged individual pixels and coherent color clusters. Morning sunlight, warm cream concrete and cool purple shadows. No overlay, artwork fills the screen, no lettering, no border, no title. A delightful colorful present-day Colombian airfield on a lush calm morning. No aircraft, no people, no windsock.

### 2. Extend the environment

The cleared apron from step 1 served as the input.

> Use case: precise-object-edit. Outpaint this widescreen background for a tall phone view in the same game. Produce one continuous PORTRAIT image 2:3 (1024x1536), preserving all existing art in place in a strip spanning the FULL WIDTH across the exact CENTER of the new frame. Keep the entire original width, don't crop either side. Lock the center strip to the image just supplied: all architecture, concrete ground with puddles and painted lines and airport taxiway, composition, sizes, style, do NOT change anything inside this central horizontal strip. This original 16:9 crop should sit between about 31% and 69% of the new portrait image's height. Extend by drawing more environment directly ABOVE and BELOW the provided scene, in the same lively crisp 2D isometric pixel art style. Above the hangar, bands of layered leafy warm tropical trees and a view out over wonderfully detailed lush green hilly coffee plantations, scattered little Colombian farmhouses with terracotta roofs, a winding road, morning haze, and misty blue Andes mountains in the far background. Below, fill the foreground with lush flowering trees, bougainvillea, coffee cherries, bird of paradise plants, a bit of wire fence. The dreamy beauty of a lush sunny Colombian mountain morning. This is for an indie pixel game, pixel art throughout. No people, aircraft, windsocks, captions, logos, words or user interface.

### 3. Separate the aircraft

The original concept served as the input. Transparency was enabled.

> Use case: background-extraction. For this game I need a single isolated 2D pixel art aircraft sprite cutout on genuine transparent background. Copy ONLY the ENTIRE airplane from this exact pixel scene, a Cessna Caravan with a single propeller, white body, teal cheatline and yellow sunburst tail. Retain this exact silhouette, scale, pitch, camera angle and viewing direction. Large near main wing sticking down right, far wing up left. Reconstruct any parts occluded by the pilot standing in front of it. Keep the parked propeller blades, struts and landing gear. Close cargo hatch. Side-view three quarters facing lower left, nose lower left tail upper right just like original. Clean bold carefully stepped pixel edges, economical pixel clusters, just like in the supplied image. Make the plane centered in a wide landscape canvas with a little bit of margin. Nothing is cropped. NO humans or equipment or cart. No ground. Do NOT include the aircraft's ground shadow. Only one parked airplane with its wheels. Background 100% transparent everywhere else including the gaps between struts. No lettering.
