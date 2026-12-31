# The Entangled Superposition of Quantum Waffles

A side-scrolling adventure that also scrolls up and down, from Mark's design and drawings. Frankie Gilmore and crew fly the Chubby Bullet between worlds, mine, fight, find artifacts, sell the haul and look for space diners. Play is side-on, but the characters, ship, worlds and diner are 3D models, drawn with three.js (kept in `lib/`). This is an early playable version; it is not on the landing page.

**What's in it:** the inside of the ship (two decks, six crew), open flight between five worlds, each with a surface, caverns, a vault and a diner: Sector 01 Verdant Frontier, Sector 04 Cryo-Glacier IX, Sector 07 Vulcanus-B, Sector 09 Aetheria (cloud city above, storm wastes below, joined by a gondola) and Sector 12 Celestia, with the Palace of Princess Lyra. Twenty tools, pieces of suit gear and ship relics are found along the way. Mark's four creatures live on their worlds: the Finned Iguanodon (Verdant Frontier, east of the diner), Tunnel-Wyrms (caverns of Verdant Frontier and Vulcanus-B), Cryo-Stalker Saber-Beasts (Cryo-Glacier IX) and Aetheric Cloud-Mantas (Aetheria, over the city and by the gondola).

**Look (Mark's decisions, 2026-12-31):** 3D models for characters and surroundings; outdoor scenes have ranges of hills at several real distances, so each scrolls at its own rate; characters are small next to the ship and the land. Shading is comic-book flat bands with ink hatching and ink outlines, to match the sheets.

**Gravity:** the nearer world is always down. Past the halfway line gravity flips and the view turns over. A thumb held through the flip keeps pushing the ship the same way; letting go switches to the new "down".

**Controls:** left thumb to move, buttons on the right. Keyboard: arrows or WASD, Space to jump, J for the ray pistol, E to do what the button says, Esc for the menu. Works upright, sideways and on a computer.

**From Mark's sheets:** world names, sectors, ores, relics, foes, hazards, diner names, Chef Grease-Bolt and what the three meals do.

**Placeholders, for Mark to decide:** which of Frankie's two crimson outfits is the everyday one (the capeless one is used), exactly where each creature lives and how tough it is, what the crew say, prices, how strong things are, where each tool, suit piece and relic is found and exactly how much it does (his gear sheets do not say), and the layout of the ground between the places he drew. The caped villain and the woman in the satin gown are not used yet.

| File | What it does |
|---|---|
| `js/levels.js` | The worlds: shape of the ground, what lies where, colours, prices, meals |
| `js/planet.js`, `js/terrain.js` | The ground: walking, mining, fighting; the rock and hills |
| `js/scenery.js`, `js/props.js` | What stands in each world: bridges, stairs, mushrooms, vaults; ore, relics, doors, the diner's outside, diner folk |
| `js/places.js` | The dressing of Cryo-Glacier IX, Vulcanus-B, Aetheria, Celestia and the palace |
| `js/ship.js`, `js/cabin.js` | Inside the ship, and its cutaway model |
| `js/shipmodel.js` | The ship from outside |
| `js/space.js`, `js/diner.js` | Flying, and inside the diner |
| `js/people.js` | Every character as a jointed 3D model, and how they move |
| `js/beasts.js`, `js/beastshapes.js` | The four creatures: their models, how they move and how they hunt |
| `js/stage.js`, `js/kit.js` | Camera and lights; ink shading and simple shapes |
| `js/art.js` | Lettering and speech balloons |
| `js/input.js`, `js/audio.js`, `js/main.js` | Controls, sounds, menus and saving |

The character models and their textures (`art/m-*.webp`, `js/shapes.js`) were wrapped from the front and side views on Mark's sheets. The ship's shape and hull texture come from his side elevation, and the rooms follow his labelled cutaway; its colours were added. `node quantum-waffles/test.mjs` plays every walk and jump it can, to check that everything can be reached and nobody gets stuck. Opening the page with `#test` on the address exposes the game to test scripts.
