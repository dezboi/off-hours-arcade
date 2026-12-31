# The Entangled Superposition of Quantum Waffles

A side-scrolling adventure that also scrolls up and down, from Mark's design and drawings. Frankie Gilmore and crew fly the Chubby Bullet between worlds, mine, fight, find artifacts, sell the haul and look for space diners. Canvas 2D, no libraries. This is the first playable version; it is not on the landing page.

**What's in it:** the inside of the ship (two decks, six crew), open flight between two worlds, the ground of both worlds with heights and caves, and one diner.

**Gravity:** the nearer world is always down. Past the halfway line gravity flips and the view turns over. A thumb held through the flip keeps pushing the ship the same way; letting go switches to the new "down".

**Controls:** left thumb to move, buttons on the right. Keyboard: arrows or WASD, Space to jump, J for the ray pistol, E to do what the button says, Esc for the menu. Works upright, sideways and on a computer.

**Placeholders, for Mark to decide:** the names World 1 and World 2, what the crew say, mineral names and prices, what each meal and artifact does, and the bell in the diner (nobody is behind the counter yet). The caped villain, the woman in the satin gown and the green alien are not used yet.

| File | What it does |
|---|---|
| `js/levels.js` | The two worlds: shape of the ground, what lies where, colours, prices, meals |
| `js/planet.js`, `js/terrain.js` | The ground: walking, mining, fighting, and drawing it |
| `js/ship.js`, `js/space.js`, `js/diner.js` | The other three views |
| `js/art.js` | Loads the drawings and moves Frankie like a jointed paper puppet |
| `js/input.js`, `js/audio.js`, `js/main.js` | Controls, sounds, menus and saving |

The characters, the ship and its cutaway in `art/` are cut out of Mark's own sheets; the ship drawings were coloured in. `node quantum-waffles/test.mjs` checks that everything in both worlds can be reached. Opening the page with `#test` on the address exposes the game to test scripts.
