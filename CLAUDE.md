# Working on Off-Hours Arcade

- New games go here, on off-hour-studios.com, not on the Interrobang website (the user's decision, 2026-12-24). If a session on another project is asked for a new game, check with the user that it belongs here before adding it anywhere else. HIVEBREAK is only here; don't publish it to dezboi/interrobang-site.
- The user directs the design and is not a programmer. Claude writes all code and explains it in plain terms.
- This repo holds HIVEFALL and RIFTWING (the user's decision, 2026-12-07). BULWARK was made here and added to the site the same day. OVERCLOCK was made here the same day too (title left to Claude by the user). SWELL was made here on 2026-12-14 (title chosen by Claude, kept by the user) and added to the site the same day. BLASTWAY and LOWPASS were copied here from the site on 2026-12-20 and are worked on here now. HIVEBREAK was added here on 2026-12-24 at the user's request. Work on them happens here. This repo is also the site at off-hour-studios.com (GitHub Pages from `main`, `CNAME`, landing page `index.html`, heading "Off-Hour Studios"; DNS is at Cloudflare, records set to DNS only; the repo is public because Pages needs that). dezboi/interrobang-site carries a published copy of each folder; publish with `tools/publish.sh <site checkout>` and a pull request on the site.
- The games are plain static web pages for phones held upright, played with one thumb (HIVEBREAK is the exception: a thumb to move and a thumb to shoot), and should also work with a keyboard on a computer. No build step.
- Raise open questions one at a time (the user often works from a phone). Simple build-choice confirmations can go in one numbered list.
- Don't add story or design details the user hasn't approved.
- Spelling: use "tire", not "tyre".
- Leftover to-dos and choices to confirm go into GitHub issues on dezboi/interrobang, where the user files issues (the user's request, 2026-12-03).
- A hidden page must go silent: phones keep a hidden page's sound playing (dezboi/interrobang#188). All the games suspend their audio on `visibilitychange` and `pagehide`.
