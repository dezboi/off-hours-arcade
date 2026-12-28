# Nowhere & Back Again (tentative title)

An isometric exploration game, made in steps. This is **step 5**: the open land worlds (desert, volcanic lands, moon, alien worlds) and the streets worlds (the city and the suburbs), beside the plain and the mountains. The folder keeps its first name, `isometry/`. `title.webp` is the lettering cut out of the user's splash picture.

Plain JavaScript and [three.js](https://threejs.org) (r171, MIT licence, in `lib/`), no build step. Everything you see and hear is made in code. There is no music yet. It is not linked from the landing page, and search engines are asked to skip it.

## Controls
| Touch | Keyboard | Action |
|---|---|---|
| Left thumb, anywhere | W A S D or arrows | Walk |
| The two round-arrow buttons | Q and E | Turn the view a quarter turn |
| Arrow button | Space | Jump: over bushes and rocks, and onto a ledge one step high |
| Sword button (hold to keep swinging) | J or click | Attack |
| Shovel button (hold to keep digging) | F, K or right-click | Dig the outlined tile |
| Green button, when something is close | C | Pick fruit; at home, use what is named |
| Remote button | H | Go home, or back to where you were |
| Bottle button | R | Drink a root tonic |
| Pack button | Tab, I or B | Pack, making things, treasure |
| Menu button | Esc or P | Pause, save, export or load a save |

## How it works
- **Land** (`js/land.js`) is worked out in squares of 64 x 64 tiles from the world's number (its seed), so the same number always gives the same world and it never runs out. Slopes and stairs are added until every place in a square can be reached on foot from every other; anything still cut off is levelled with its surroundings. Streams can be waded, the middle of a pond can't.
- **Kinds of world** (`js/themes.js`): the names, light, monsters, creatures, treasure and buried things of each. The shape of the land is in `land.js`. The plants of the plain and mountains are in `chunk.js`, and the ground colours and plants of the others in `js/looks.js`. An alien world is one of three sorts (giant caps, crystal spires, old machines), chosen by its number, so read a world's look with `themeOf(theme, seed)`, never straight from `THEMES`. The mountains are ridges and terraces up to about 17 levels high, with snow on the high ground, and stairs hewn through the rock wherever a place would be cut off. Neighbouring squares share two level crossings on each edge.
- **Streets** (`js/town.js`): the city and the suburbs have their own maker, `makeTown`, in place of the hills in `land.js`. A square holds nine blocks (stores, parks, a plaza, a big building; or houses, parks, a playground, a lookout) with a street on two sides of each. Every block is level, and streets climb to the next one with slopes and stairs. `surf` says what a tile is made of, and only grass, lawn and garden beds can be dug. `built` marks tiles under a building, which `world.js` gives out as `BUILT`: nobody can walk there. Buildings, cars and street things are in `js/street.js`, with a small alphabet for the names on the stores, front and back so one is always in view.
- **Low gravity** (the user's decision, 2026-12-28): `pull` in `js/themes.js`. The moon has 0.42, which makes a jump about twice as high and twice as long.
- **Lava** (volcanic lands): `LAVA` in `land.js`. It can't be walked into, costs half a heart when you press against it, and is crossed by natural bridges two tiles wide. `under` is the height of the lava below a bridge tile. The water shader in `view.js` draws it where `vWet.y` is above 1.5.
- **Portals**: only two worlds are kept, the current and the previous (the user's decision, 2026-12-27). A gold ring of stars leads to a completely new world, a stone doorway with a picture of the other world in it leads back, and a sign over each says so. Going to a new world when two are already kept asks first, because the older one is lost. `cross` in `js/main.js` does the swap; `leads` in `js/game.js` decides which kind a portal is: the one that links the two worlds always leads back, and so do about a quarter of the others. A new world is always a different kind from the one you are in, and one not seen yet while any is left (`others` in `themes.js`).
- **Getting up high**: springy caps throw you onto a lone crag with a chest on it, and pairs of glowing rings join a low place to a high one.
- **Chunks** (`js/chunk.js`) of 16 x 16 tiles are built in a worker (`js/worker.js`) ahead of the player, and `js/world.js` takes in one a frame.
- **Plants and rocks**: kinds in `js/kinds.js`, shapes in `js/models.js` and, for the newer worlds, `js/flora.js` and `js/street.js`. The commonest flowers are kept to about 200 triangles or fewer, because thousands are drawn at once. Each kind is drawn in one batch, only for chunks near the screen.
- **Rules** (`js/game.js`): digging, fighting, monsters, creatures, falling and coming back. It draws nothing and tells the rest what happened through `say`. Items, weapons and recipes are lists in `js/items.js`. A monster with `like` behaves as the one it names; `big`, `fire` and `shot` set what is different.
- **Places** (`js/spots.js`): each 64 x 64 square has one campfire, three chests and nine glinting patches, and some have a portal. One of the four squares beside the first always has one. Lit campfires are safe spots: monsters keep away, hearts refill, and you wake there after a fall.
- **Jumping** (`js/player.js`): just high enough for one step of land. `top` in `js/kinds.js` is how high a plant or rock is if it can be jumped over; trees have none.
- **Fruit**: `fruit` in `js/kinds.js` says what a plant gives. A picked plant is swapped for its bare twin and grows back after ten minutes of play.
- **Home**: `js/house.js` is the plan (walls, stairs, furniture, what can be used), works the two doors that open and shut by themselves, and answers the same questions as `world.js` so the explorer walks about in it the same way. `js/homestage.js` draws it in a scene of its own, with the furniture from `js/homeshapes.js`. The house opens up so the player is never hidden: storeys above are lifted off, near walls are cut low, and so is anything tall in the way. The world outside stays loaded and still while the player is at home, and is not one of the two worlds. Rules for storage, deliveries and food are in `js/game.js`; `ORDERS`, `FOOD` and what treasure is worth are in `js/items.js`.
- **Moving things** (`js/stage.js`) are drawn from shapes in `js/beasts.js`, `js/wilds.js` and `js/streetlife.js`, which also give the pack its pictures. They are all made while the loading words are up, so nothing is built mid-play.
- **Screens and sound**: `js/ui.js` and `js/audio.js`. The sound stops whenever the page is hidden.
- **View** (`js/view.js`): nothing goes see-through when it hides the player (the user's decision, 2026-12-27); turning the view does that job.
- **Detail** drops by itself (sharpness, then shadows) if the game runs below about 51 frames a second, and goes back if that didn't help. "Show smoothness" in the menu, or `?fps` in the address, shows the numbers.

## Saving
Saved in the browser every five seconds, on pausing and on leaving the page. Export writes a small `.json` file that Load save reads on another machine. A save holds the world's number, where the player is, what they carry, and which tiles were dug and chests opened. The other world is kept in the same file, with what was dug, opened, lit and dropped there. The home is kept too: what is stored, ordered and waiting, and where the player stands if they are in. Saves from steps 1 to 3 still load. **Changing `land.js`, `town.js`, `chunk.js` or `spots.js` changes saved worlds**: once people have saves they care about, raise `VERSION` in `js/save.js` and keep the old generator for old saves.

## On the Home Screen and offline
`icon.svg` is the picture and `apple-touch-icon.png` is the iPhone version of it (`node tools/icons.cjs isometry`). `sw.js` keeps a copy of the game on the phone; run `node tools/offline.mjs` after adding, renaming or removing a file here. The lettering, Fredoka, is in `fonts/` with its licence. Android gets no install prompt, the same as the other games. The iPhone keeps the Home Screen copy's saves apart from Safari's, so move a save with Export and Load save.

## Checking it
`node isometry/test.mjs` checks the land in 40 worlds of every kind, walks an explorer about in nineteen of them, digs, fights every monster, makes every recipe, opens chests, falls and fetches the bag, tries the springy caps, rings and portals, presses against lava and stands on its bridges, jumps at ledges, bushes and trees, picks fruit, walks to every room at home, stores, trades, orders and builds, and checks the save format. `?seed=777` in the address opens a particular world, and `?world=` with `mountain`, `desert`, `volcano`, `moon`, `alien`, `city` or `suburb` starts in that kind.
