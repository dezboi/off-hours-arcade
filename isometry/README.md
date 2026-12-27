# Isometry (working title)

An isometric exploration game, made in steps. This is **step 2: dig, fight, find and build** on the natural plain. Portals and mountains come next, then a home in its own bubble universe, then the other worlds.

Plain JavaScript and [three.js](https://threejs.org) (r171, MIT licence, in `lib/`), no build step. Everything you see and hear is made in code. There is no music yet. It is not linked from the landing page, and search engines are asked to skip it.

## Controls
| Touch | Keyboard | Action |
|---|---|---|
| Left thumb, anywhere | W A S D or arrows | Walk |
| The two round-arrow buttons | Q and E | Turn the view a quarter turn |
| Sword button (hold to keep swinging) | Space, J or click | Attack |
| Shovel button (hold to keep digging) | F, K or right-click | Dig the outlined tile |
| Bottle button | R | Drink a root tonic |
| Pack button | Tab, I or B | Pack, making things, treasure |
| Menu button | Esc or P | Pause, save, export or load a save |

## How it works
- **Land** (`js/land.js`) is worked out in squares of 64 x 64 tiles from the world's number (its seed), so the same number always gives the same world and it never runs out. Slopes and stairs are added until every place in a square can be reached on foot from every other; anything still cut off is levelled with its surroundings. Streams can be waded, the middle of a pond can't.
- **Chunks** (`js/chunk.js`) of 16 x 16 tiles are built in a worker (`js/worker.js`) ahead of the player, and `js/world.js` takes in one a frame.
- **Plants and rocks**: kinds in `js/kinds.js`, shapes in `js/models.js`. Each kind is drawn in one batch, only for chunks near the screen.
- **Rules** (`js/game.js`): digging, fighting, monsters, creatures, falling and coming back. It draws nothing and tells the rest what happened through `say`. Items, weapons and recipes are lists in `js/items.js`.
- **Places** (`js/spots.js`): each 64 x 64 square has one campfire, three chests and nine glinting patches. Lit campfires are safe spots: monsters keep away, hearts refill, and you wake there after a fall.
- **Moving things** (`js/stage.js`) are drawn from shapes in `js/beasts.js`, which also give the pack its pictures. They are all made while the loading words are up, so nothing is built mid-play.
- **Screens and sound**: `js/ui.js` and `js/audio.js`. The sound stops whenever the page is hidden.
- **View** (`js/view.js`): nothing goes see-through when it hides the player (the user's decision, 2026-12-27); turning the view does that job.
- **Detail** drops by itself (sharpness, then shadows) if the game runs below about 51 frames a second, and goes back if that didn't help. "Show smoothness" in the menu, or `?fps` in the address, shows the numbers.

## Saving
Saved in the browser every five seconds, on pausing and on leaving the page. Export writes a small `.json` file that Load save reads on another machine. A save holds the world's number, where the player is, what they carry, and which tiles were dug and chests opened. Step 1 saves still load. **Changing `land.js`, `chunk.js` or `spots.js` changes saved worlds**: once people have saves they care about, raise `VERSION` in `js/save.js` and keep the old generator for old saves.

## Checking it
`node isometry/test.mjs` checks the land in 60 worlds, walks an explorer about in four of them, digs, fights every monster, makes every recipe, opens chests, falls and fetches the bag, and checks the save format. `?seed=777` in the address opens a particular world.
