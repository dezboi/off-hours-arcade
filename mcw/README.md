# Morgan and Charlie's Walk (M&CW)

A 3D platform game in the spirit of Bubble Bobble. Harrumph the Quill Pig has carried Charlie off into the Cave, and Morgan, a small orange dragon, has 100 levels to get through. The characters, rooms, art and music are the game's own.

Plain JavaScript and [three.js](https://threejs.org) (r171, MIT licence, in `lib/`), no build step. Everything you see and hear is made in code.

## Controls
| Touch | Keyboard | Action |
|---|---|---|
| Touch anywhere and slide left or right | Arrows or A D | Move |
| Slide up | Up or W | Jump, up through ledges too |
| Slide down | Down or S | Drop through the ledge to the one below |
| BUBBLE | Space | Blow a bubble (hold to keep blowing) |
| SUPER FIRE, one tap | Q | Super Fire (Super Mode) |
| SUPER FIRE, two quick taps | E | Super Fire Wave, once a level (Super Mode) |
| Buttons by the pause button | P, M, N | Pause, music on/off, game sounds on/off |

As in the other arcade games, a stick appears wherever the thumb lands, anywhere but on a button, and goes when it lifts. A jump or a drop takes a deliberate push up or down, so a drifting thumb does neither, and each push is one jump or one drop. The ground is solid, apart from its holes (`js/thumb.js`; `PUSH` sets how far).

On a phone the BUBBLE button is at the bottom right; sideways, a frame goes round the picture.

Two specks are hidden in the top corners of the title screen and the game. The left one switches Super Mode on or off. The right one turns every pop into a shower of glowing sparks that falls to the ground. Both are remembered.

## Rules
- **Bubbles** catch any enemy or shot in their way until they have gone their distance. Then they turn solid, float up and gather under the roof. They burst by themselves in time.
- **Popping:** touch a bubble to pop it. Touching bubbles go together, and several enemies at once score more and make better food. Enemies turn to food where they land.
- **Riding:** come down on an empty bubble to stand on it. Some levels have a missing floor, so the top is reached that way or through the roof.
- **Holes** in the ground lead back in at the roof.
- **Angry:** an enemy left in its bubble too long breaks out angry and faster, all of them are angry after 45 seconds, and the last one left always is. After 65 seconds something nothing can hurt comes in, in short dashes. Losing a life calms everything.
- **Special bubbles** from level 5: fire spreads along a ledge, water runs down the room, lightning shoots the way Morgan faces.
- **Magic items:** candies (longer, faster, rapid bubbles) and shoes last until a life is lost. The clock freezes everyone, the bell pops everyone, the star makes Morgan untouchable for a while.
- **EXTEND:** catch all six letters for an extra life and the next level. Extra lives also at 50,000, 150,000, then every 200,000 points.
- **End of a level:** leftover bubbles turn into fruit, then the room scrolls up to the next.
- **Doorways** at levels 20, 30 and 40, and the warp from 50 to 70, only show if no life has been lost since level 1. Behind the doorway is the waffle that starts Super Mode. Super Fire takes 5 seconds to recharge. Super Mode lasts for the rest of the game, even after losing lives or inserting a coin.
- **Harrumph** at level 100: bubbles sting, special bubbles popped close by hurt more. When beaten, Harrumph is caught in a bubble; touch it. The ending is different in Super Mode.
- **Insert Coin** is free and carries on from the same level. The title screen also offers the furthest level reached, kept in the browser with the best score.

Upright there are eight elevations a level, sideways six.

## Files
- `js/levels.js` rooms, enemies, looks; `js/sim.js` the rules; `js/bot.js` a simple player for the title screen and tests
- `js/kit.js`, `js/models.js`, `js/cave.js` shapes and lighting, characters, rooms; `js/scenes.js` the cut scenes
- `js/render.js` drawing; `js/audio.js` sound and music; `js/main.js` screens and controls; `js/thumb.js` reads the thumb on the stick (POP PALOOZA has the same file)

## Checking it
`node mcw/test.mjs` has the bot play all 100 levels both ways up and checks the rules. To jump somewhere in the browser add `?level=20` to the address; `&super` starts in Super Mode and `&unbroken` makes the doorways appear.
