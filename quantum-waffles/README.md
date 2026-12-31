# The Entangled Superposition of Quantum Waffles

A side-scrolling adventure that also scrolls up and down, from Mark's design and drawings. Frankie Gilmore and crew fly the Chubby Bullet between worlds, mine, fight, find artifacts, sell the haul and look for space diners. Play is side-on, but the characters, ship, worlds and diner are 3D models, drawn with three.js (kept in `lib/`). This is an early playable version; it is not on the landing page.

**What's in it:** the inside of the ship (two decks, six crew), open flight between two worlds, the ground of both worlds with heights and caves, and one diner.

**Look (Mark's decisions, 2026-12-31):** 3D models for characters and surroundings; outdoor scenes have ranges of hills at several real distances, so each scrolls at its own rate; characters are small next to the ship and the land. Shading is comic-book flat bands with ink hatching and ink outlines, to match the sheets.

**Gravity:** the nearer world is always down. Past the halfway line gravity flips and the view turns over. A thumb held through the flip keeps pushing the ship the same way; letting go switches to the new "down".

**Controls:** left thumb to move, buttons on the right. Keyboard: arrows or WASD, Space to jump, J for the ray pistol, E to do what the button says, Esc for the menu. Works upright, sideways and on a computer.

**Placeholders, for Mark to decide:** the names World 1 and World 2, what the crew say, mineral names and prices, what each meal and artifact does, and the bell in the diner (nobody is behind the counter yet). The caped villain, the woman in the satin gown and the green alien are not used yet.

| File | What it does |
|---|---|
| `js/levels.js` | The two worlds: shape of the ground, what lies where, colours, prices, meals |
| `js/planet.js`, `js/terrain.js`, `js/props.js` | The ground: walking, mining, fighting; the rock, hills, minerals and the outside of the diner |
| `js/ship.js`, `js/cabin.js` | Inside the ship, and its cutaway model |
| `js/shipmodel.js` | The ship from outside |
| `js/space.js`, `js/diner.js` | Flying, and inside the diner |
| `js/people.js` | Every character as a jointed 3D model, and how they move |
| `js/stage.js`, `js/kit.js` | Camera and lights; ink shading and simple shapes |
| `js/art.js` | Lettering and speech balloons |
| `js/input.js`, `js/audio.js`, `js/main.js` | Controls, sounds, menus and saving |

The character models and their textures (`art/m-*.webp`, `art/people.json`) were wrapped from the front and side views on Mark's sheets. The ship's shape and hull texture come from his side elevation, and the rooms follow his labelled cutaway; its colours were added. `node quantum-waffles/test.mjs` checks that everything in both worlds can be reached. Opening the page with `#test` on the address exposes the game to test scripts.
