# Isometry (working title)

An isometric exploration game, made in steps. This is **step 1: a plain worth walking around**. Digging, fighting, treasure and crafting come next, then portals and the other worlds.

Plain JavaScript and [three.js](https://threejs.org) (r171, MIT licence, in `lib/`), no build step. Everything you see is made in code. There is no sound yet. It is not linked from the landing page, and search engines are asked to skip it.

## Controls
| Touch | Keyboard | Action |
|---|---|---|
| Left thumb, anywhere | W A S D or arrows | Walk |
| The two round-arrow buttons | Q and E | Turn the view a quarter turn |
| Menu button | Esc or P | Pause, save, export or load a save |

## How it works
- **Land** (`js/land.js`) is worked out in squares of 64 x 64 tiles from the world's number (its seed), so the same number always gives the same world and it never runs out. Slopes and stairs are added until every place in a square can be reached on foot from every other; anything still cut off is levelled with its surroundings. Streams can be waded, the middle of a pond can't.
- **Chunks** (`js/chunk.js`) of 16 x 16 tiles are built in a worker (`js/worker.js`) ahead of the player, and `js/world.js` takes in one a frame.
- **Plants and rocks**: kinds in `js/kinds.js`, shapes in `js/models.js`. Each kind is drawn in one batch, only for chunks near the screen.
- **View** (`js/view.js`): whatever hides the player fades to dots.
- **Detail** drops by itself (sharpness, then shadows) if the game runs below about 51 frames a second, and goes back if that didn't help. "Show smoothness" in the menu, or `?fps` in the address, shows the numbers.

## Saving
Saved in the browser every five seconds, on pausing and on leaving the page. Export writes a small `.json` file that Load save reads on another machine. A save holds the world's number and where the player is, **so changing `land.js` or `chunk.js` changes saved worlds**: once people have saves they care about, raise `VERSION` in `js/save.js` and keep the old generator for old saves.

## Checking it
`node isometry/test.mjs` checks the land in 60 worlds, walks an explorer about in four of them and checks the save format. `?seed=777` in the address opens a particular world.
