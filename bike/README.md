# Bicycle game (no title yet)

Being designed with the user since 2027-01-01. Nothing here is playable yet: `index.html` is a page for looking at the disguises, and the folder is not on the landing page.

The user's idea, so far:

- A kid rides a bicycle through an isometric neighborhood. The streets are laid out like a real neighborhood's, looked up from a GPS position. The layout does not have to be exact.
- Somewhere in the neighborhood is a trans-dimensional creature that eats kids. It is disguised as a "Kids at Play" figure or a street sign. The kid rides through and avoids it.
- The disguises come in a variety of colors, but each is one solid color, so it looks like molded plastic. The running kid is yellow. No brand names.
- Colors change in the game for variety. The ball chaser is the creepiest (the user agrees).
- Each ride is an errand. So far: going to school or coming home from it, going to play in the park, running to the corner store to get something for mother, a paper route. More to come.
- The player tells the creature from an ordinary sign because it moves when unseen. Unseen means out of the kid's sight: behind the kid, or behind houses and hedges, the street goes dim and any figures there fade from view.
- The very first encounter on an errand: the figure is standing there, and then the same one is on an adjoining street, further down. It keeps its shape and color so the player recognizes it.

Still open: the rest of the errands, what warns the player that the creature is close, what happens when it catches the kid, and the title.

- `js/signs.js`: the eight disguises, built from the user's drawings (sizes in inches), and the colors.
- `js/mold.js`: wraps a smooth plastic skin around soft shapes, and draws the raised lettering.
- `js/viewer.js`: the page for looking at them.
- `lib/`: [three.js](https://threejs.org) r171, MIT licence.
