# Off-Hours Arcade

One-thumb arcade games for phones held upright, made alongside Interrobang. This repo is where the games are worked on, and it is also the site at off-hour-studios.com (GitHub Pages, served from the root; `CNAME` names the domain, `index.html` is the landing page). The Interrobang website (interrobang-game.com) carries a published copy of the earlier games; newer ones live only here.

| Game | Folder | On the site | What it is |
|---|---|---|---|
| **HIVEFALL** | `hivefall/` | interrobang-game.com/hivefall/ | A hack and slash up and down the girders of a city spire. Canvas 2D, no libraries. |
| **RIFTWING** | `riftwing/` | interrobang-game.com/riftwing/ | A 3D side-scroller: fly over alien mountains and through caves, shoot saucers, bomb missile silos, and grab power-ups. Uses three.js. |
| **BULWARK** | `bulwark/` | interrobang-game.com/bulwark/ | A 3D shooter: forty aliens march and descend; shoot them down from behind crumbling shields. Uses three.js. |
| **OVERCLOCK** | `overclock/` | interrobang-game.com/overclock/ | A 3D shooter: clear a room of plodding robots without touching the live walls, then get out before the clock runs down and the Master Robot comes through the walls. Uses three.js. |
| **SWELL** | `swell/` | interrobang-game.com/swell/ | A 3D bubble game: hold to blow bubbles and fill the field while spike balls bounce around; they pop a bubble you're still blowing. Plays upright or sideways. Uses three.js. |
| **BLASTWAY** | `blastway/` | interrobang-game.com/blastway/ | A 3D maze game: drop bombs whose fire runs down the hallways, and catch every creature without being caught yourself. Uses three.js. |
| **LOWPASS** | `lowpass/` | interrobang-game.com/lowpass/ | Not a game: a low, fast flight along a winding valley through mountains made of glowing particles. Uses three.js. |
| **HIVEBREAK** | `hivebreak/` | not there (off-hour-studios.com only) | A 3D maze shooter: break the hives in a wrap-around maze while the swarm and rival players hunt you. Uses three.js. |
| **POP PALOOZA** | `pop-palooza/` | not there (off-hour-studios.com only) | A 3D platform game: suck up monsters with a vacuum and throw them as bouncing balls, through ten places from Moscow to the Moon. Uses three.js. |
| **Morgan and Charlie's Walk** (M&CW) | `mcw/` | not there (off-hour-studios.com only) | A 3D bubble platform game: trap the Cave's creatures in bubbles and pop them, through 100 levels, to rescue Charlie. Uses three.js. |
| **Nowhere & Back Again** | `isometry/` | not there (off-hour-studios.com only) | Still being made. An isometric exploration game: walk freshly generated plains and mountains, dig, fight monsters, find treasure, make better gear, cross between worlds by portal and go home to a house in its own bubble universe. Uses three.js. |
| **The Entangled Superposition of Quantum Waffles** | `quantum-waffles/` | not there (off-hour-studios.com only) | First playable version, not on the landing page yet. A side-scrolling adventure: walk a rocket ship, fly between worlds where gravity flips halfway, mine, fight, and find a diner. Played side-on, with 3D models (three.js). |
| **Caution: Kids at Play** | `bike/` | not there (off-hour-studios.com only) | Still being made. An isometric horror game: ride a bicycle on errands through a neighborhood, made up or from real streets, while something disguised as a caution sign follows whenever you are not looking. Uses three.js. |

Each game's own README has its controls and details.

The Developer Notes page (`notes/`, linked at the bottom of the landing page) is the user's own writing about each game; keep the wording theirs.

## Playing locally
The games are plain web pages: serve the repo with `python3 -m http.server` and open `/hivefall/`, `/riftwing/`, `/bulwark/`, `/overclock/`, `/swell/`, `/blastway/`, `/lowpass/`, `/hivebreak/`, `/pop-palooza/`, `/mcw/`, `/isometry/` or `/bike/`. RIFTWING, BULWARK, OVERCLOCK, SWELL, BLASTWAY, LOWPASS, HIVEBREAK, POP PALOOZA, M&CW and Isometry are ES modules, so they need to be served this way rather than opened as a file.

## Offline play and Home Screen icons
Each game's `sw.js` keeps a copy of the game on the phone, so it opens with no signal once it has been opened online. Online, the newest files are always used. After adding, renaming or removing a file in a game, run `node tools/offline.mjs` to refresh the file lists (`--check` only checks them). To change how offline play works, edit `tools/sw-template.js` and run it again.

Each game's `apple-touch-icon.png` is its iPhone Home Screen icon, made from `icon.svg` with `node tools/icons.cjs` (needs Playwright). The landing page has its own pair at the top of the repo, drawn after the arcade cabinet picture; `node tools/icons.cjs .` remakes just that one. The lettering is stored in each game's `fonts/` folder, with its licence.

## Publishing to the site
The site's copies live in the same folders of dezboi/interrobang-site. After a change here, copy the game's folder across and open a pull request there:

```
tools/publish.sh ../interrobang-site        # copies hivefall/, riftwing/, bulwark/, overclock/, swell/, blastway/ and lowpass/ into the site checkout
```

The landing page's buttons (‽ HIVEFALL, ‽ RIFTWING, ‽ BULWARK, ‽ OVERCLOCK, ‽ SWELL) link to those folders, so they don't change.

## History
Until 2026-12-07 the games were made directly in dezboi/interrobang-site; their earlier history is there.
