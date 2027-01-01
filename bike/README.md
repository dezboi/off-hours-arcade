# Bicycle game (no title yet)

Being designed with the user since 2027-01-01. There is a small test ride; the folder is not on the landing page. The user had it put on the site unlisted on 2027-01-01, at off-hour-studios.com/bike/, to try their own streets.

The user's idea, so far:

- A kid rides a bicycle through an isometric neighborhood. The streets are laid out like a real neighborhood's, looked up from a GPS position. The layout does not have to be exact.
- Somewhere in the neighborhood is a trans-dimensional creature that eats kids. It is disguised as a "Kids at Play" figure or a street sign. The kid rides through and avoids it.
- The disguises come in a variety of colors, but each is one solid color, so it looks like molded plastic. The running kid is yellow. No brand names.
- Colors change in the game for variety. The ball chaser is the creepiest (the user agrees).
- Each ride is an errand. So far: going to school or coming home from it, going to play in the park, running to the corner store to get something for mother, a paper route. More to come.
- The player tells the creature from an ordinary sign because it moves when unseen. Unseen means out of the kid's sight: behind the kid, or behind houses and hedges, the street goes dim and any figures there fade from view.
- The very first encounter on an errand: the figure is standing there, and then the same one is on an adjoining street, further down. It keeps its shape and color so the player recognizes it.
- After the first test ride (2027-01-01): finding the creature closer when you look back is really creepy, so keep that. The neighborhood needs other things in it: a ball, a tricycle, a red whiffle bat, to name a few. Things are not always on the street but also on the sidewalk, in a yard and so on.
- The ball, tricycle and bat are enough for the test ride, but the real game needs many more things in the neighborhood (the user, 2027-01-01). Which ones is still to be chosen.
- When the creature reaches the kid, the ride ends there: a brief flash, to startle, and then a fade to dark.
- A ride begins with the player being told the errand: that the kid needs to go to school, run an errand for mother, and so on. Each errand gets its own message.
- An arrow points to the destination, or to the next one when an errand has several. The player can take a different route, and the arrow still shows where to end up.
- A sound warns the player that the creature is close: two low notes on a cello, in the manner of the Jaws theme. The notes are our own, since that theme is not ours to use. The user found the first version, made in code, too artificial and asked for a realistic cello about an octave lower (2027-01-01). That is below a cello's lowest string, so a double bass plays the notes with cellos an octave above. Getting quicker as it nears is right and stays. The user called the new one amazing: keep it.
- An orchestral sting hits with the flash when the creature gets the kid (the user, 2027-01-01). It is mixed from the same library as the cello, on a clash built around the same two notes, and sinks away as the screen fades. The user is happy with all four sounds (cello, squeak, chain, sting): keep them.
- The corner store (the user, 2027-01-01) has a parking lot with people in it, and nothing happens to the kid there, so that the people's absence afterwards is tense. Store sounds fade in as the kid gets near and out as they leave: another clue that there is safety in numbers. How it is built: the creature slips away once the kid is there and out of its sight, and comes back at a turn on the way home, or further along the street after 14 seconds if there is no turn. On real streets the lot goes where the map has a store or parking, if one is near enough.
- The neighbors (the user, 2027-01-01): people on porches, out walking, and kids playing in front yards, but nobody around when the creature reaches the kid. They vanish as it gets near. How it is built: they come and go only out of the kid's sight, like the creature; it can't take the kid while a neighbor is in view; empty chairs and balls stay behind; the children's voices stop when the children are gone. On the way home from the store the streets are empty.
- The ride to school (the user chose it as the second errand, 2027-01-01). How it is built: the school has a yard with children, grown-ups, a bus, a bicycle rack and a flag, and shares the store's lot, safety and fading sound. On arrival the bell rings and the screen fades; then school is out and the kid rides home through empty streets. The errand is chosen on the start screen. On real streets it goes where the map has a school, if one is near enough.
- The paper route (the user's errand; built 2027-01-01). How it is built: six houses, each further out, with the arrow leading from one to the next; the kid tosses a paper by itself on reaching the ring in front of a house. There is no safe place. Someone is on the porch at the first three houses where there is room, and nobody at the last three; the other neighbors go in one by one as the papers go out, and the ride home is empty.
- Ideas to build (the user, 2027-01-01): a squeaky wheel when pedaling (done; the user wants it soft, with long gaps, and always the same pitch: varying it sounded weird; made in code it still sounded digital, so it is now a recording, which the user likes, with a chain rattle the user asked for running under it while pedaling; separate clicks were too "ticky", so the chain is a smooth jingle, which the user chose to keep); other people walking around and sitting on porches, and kids playing in front yards, but no one else around when the entity reaches the player; errands that end in an actual parking lot where there are people, not at a random place in the middle of the street.

Still open: the rest of the errands and the title.

- `index.html`, `js/ride.js`: the test ride (the user's go-ahead, 2027-01-01). A made-up neighborhood, two saved real ones or the player's own streets; a stand-in kid, the sight rule and the first encounter, with the ball chaser as the creature. One short errand (to a corner store and home, with only a marker for the store). When the creature reaches the kid there is a single flash, then a slow fade to black.
- `js/streets.js`: the streets as points and lines, and the houses, hedges, signs and toys set out along them, for any map.
- `js/osm.js`: the real street lookup. It asks OpenStreetMap's free Overpass servers, sends only a position rounded to about a block, and turns the answer into points and lines. The servers are often busy (on 2027-01-01 about half the tries failed), so a popular game would need its own. It keeps the last map for riding with no connection. The credit to OpenStreetMap contributors must stay on screen.
- `js/zips.js`: where every US ZIP code is, built in so a ZIP is never looked up online. It takes ZIP+4 but uses only the first five digits, since where the last four are is not in any free list. The user asked for the ZIP option on 2027-01-01, because finding their location did not work for them.
- `js/people.js`: the people at the store, and the neighbors: where they are and when they are gone.
- `js/play.js`: the sound of children playing, from a public domain recording of a park playground in Graz (named in the file).
- `js/market.js`: the store's sound, mixed from CC0 recordings on OpenGameArt (listed in the file).
- `js/school.js`: the sound of the schoolyard, from the same park recording, and the bell, a CC0 recording on OpenGameArt (both named in the file). The user heard an earlier version as indoors: outdoor sounds get no echo.
- `js/paper.js`: the sound of a paper landing, from a CC0 recording on OpenGameArt (named in the file).
- `js/samples.js`: real neighborhoods saved ahead of time, because a private claude.ai page can neither ask for a location nor reach the map servers.
- `js/rules.js`: what the kid can see, how the bicycle moves, and what the creature does. Nothing in it is drawn. `node bike/test.mjs` checks that the creature never moves while any part of it is in sight.
- `js/strings.js`: the recorded bass and cello notes, mixed from VSCO 2 Community Edition (CC0, free to use), and the wheel's squeak, a slowed-down door hinge from 100 CC0 SFX on OpenGameArt (CC0), and the chain, from 80 CC0 RPG SFX there (CC0).
- `js/sound.js`: the warning and the wheel's squeak. The warning plays only while the creature is moving, quicker and louder as it nears.
- `js/toys.js`: the ball, the tricycle and the whiffle bat.
- `js/scenery.js`: draws the neighborhood and the kid, and dims what is out of sight.
- `signs.html`, `js/viewer.js`: the page for looking at the eight disguises.
- `art/`: the user's pictures. `icon-idea.jpg` (the caution sign) is for the game's icon, web and iPhone. `splash-stars.jpg` and `splash-street.jpg` could be splash screens. All for later. They read "Caution: Kids at Play, a cosmic horror game"; the user has not said whether that is the title.
- `js/signs.js`: the eight disguises, built from the user's drawings (sizes in inches), and the colors.
- `js/mold.js`: wraps a smooth plastic skin around soft shapes, and draws the raised lettering.
- `lib/`: [three.js](https://threejs.org) r171, MIT licence.
