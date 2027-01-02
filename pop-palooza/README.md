# POP PALOOZA

A 3D platform game in the spirit of Tumble Pop, Bubble Bobble, Pang and Snow Bros. You're a ghosthunter with a vacuum on your back. Suck monsters up, throw them back as bouncing balls, and clean up ten places. For one player on a phone, or one or two on a computer.

Plain JavaScript and [three.js](https://threejs.org) (r171, MIT licence, in `lib/`), no build step. Everything you see and hear is made in code, except the shout "Let's clean up!", which is a voice recording made with ElevenLabs (`audio/lets-clean-up.mp3`).

## Controls
| Touch | One player | Two players | Action |
|---|---|---|---|
| Touch anywhere and slide left or right | Arrows or A D | A D / arrows | Move |
| Slide up | Up or W | W / Up | Jump, up through platforms too |
| Slide down | Down or S | S / Down | Drop through the platform to the one below |
| Hold VACUUM | Hold Space | Hold Space / Enter | Suck up monsters |
| Let go | Let go | Let go | Throw everything in the tank |
| Corner buttons | P, M, N | P, M, N | Pause, music on/off, game sounds on/off |

## Rules
- **The vacuum:** the beam stuns monsters. Keep it on one until it's sucked in; break contact and it recovers. The tank holds 3, more with power-ups.
- **Shots:** the beam swallows anything monsters or bosses fire, and fire left on the floor. It takes no room in the tank. Shots from behind still hurt.
- **Fair warning:** monsters hold fire for their first 3 seconds, then swell and flash for a second before each attack. Bosses wind up a touch longer.
- **Don't hold on too long:** after 6.5 seconds they break out and it costs a life. The tank shakes and flashes from 3.6 seconds, and the red ring on the VACUUM button fills up.
- **The ball:** until its first bounce off a wall it sweeps monsters up into itself. After that it bowls over any it hits. It drops through the gaps and shatters against a wall at the bottom. It never hurts you.
- **Platforms:** four floors sideways, five upright. Every upper floor has a platform in the middle, a gap on each side of it, and a platform at each end, so there are always two ways down. You can jump up anywhere, and drop down anywhere by pushing down, one floor a push; the bottom floor is solid. Monsters need a gap, up or down. Walk into a low block and you hop over it, staying on the same floor.
- **Being hit** costs a life and your power-ups. You start again at once from where the stage began. With no lives left, insert a coin (free) to carry on where you were.
- **Drops:** coins, notes, gems, rubies, and power-ups for a longer beam (up to three times, the commonest until you have one), power (faster suction, bigger tank) and speed.
- **POP PALOOZA:** letters float by in bubbles. Finish the word for a 25-second bonus level with an extra life in it, then you go back to where you were.
- **The vampire** comes when time runs out (80 seconds, 150 with a boss, 25 in the bonus level). Nothing hurts it.
- **Bosses** wait at the fifth and last stage of every level. Beat one and you move on to the next place. The Moon's is the final battle, and the toughest. Only thrown monsters hurt them; they keep calling helpers for you to throw, which arrive stunned. For a moment after a hit a boss is dazed and can't hurt you by touch, and leaping bosses never aim right on top of you. If you're against a wall, a boss backs off to leave you a way out. Its shots still reach you.
- The title screen lets you start from any level you've reached. The best score and levels reached are kept in the browser.

## Levels
Ten levels, each with four stages of monsters and then its boss: Moscow, Egypt, Paris, New York City, Rio de Janeiro, Antarctica, Australia, Japan, Outer Space, the Moon.

## Files
- `js/levels.js` places, monsters, bosses, platform layouts
- `js/sim.js` the rules
- `js/bot.js` a simple player, for the demo behind the title and for the tests
- `js/kit.js`, `js/models.js`, `js/world.js` shapes and lighting, characters, places
- `js/render.js` drawing; `js/audio.js` sound and music; `js/main.js` screens and controls; `js/thumb.js` reads the thumb on the stick (M&CW has the same file)

## Checking it
`node pop-palooza/test.mjs` has the bot play all 50 stages both ways up and checks the rules. To jump somewhere in the browser, add `?level=8&stage=5` to the address.
