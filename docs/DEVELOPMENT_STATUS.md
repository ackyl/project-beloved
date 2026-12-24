# Project Beloved — Development status

## Current build

**v0.3, Every Death Leaves a Tool** now has a [solarpunk visual pass](VISUAL_DIRECTION.md). The authored level, all five body properties, simulation rules and version 2 saves are unchanged.

### Four skins and a joystick, December 24, 2026

- Replaced the D-pad with a floating joystick on the left and Use, Grab / Throw and Jump on the right. The view is closer on phones, held thumbs no longer select or zoom the page, and starting on a phone asks for full screen where the browser allows it.
- Added four [skins](VISUAL_DIRECTION.md#skins) that change at any time from the brush button, V, Pause or the main menu: Midnight Solarpunk (the previous art in a darker teal palette), Clay & Porcelain, Jungle Automaton and Noir Automaton. The level, rules, saves and `src/game/` are unchanged.
- Passed TypeScript, all 153 Vitest checks in 12 files (five new, for choosing and remembering skins) and the production build. The bundle is 508 kB, 177 kB compressed, which triggers Vite's size notice.
- Checked in headless Chromium. In all four skins: running, jumping, climbing, carrying, a canal death and reprint, every body type, the twist, the party, the menu, guide, Death Board, death card, the phone layout at 667 × 375 and the rotate prompt. At 844 × 390 with emulated touch, changed skins four times in mid-jump; position, speed and held controls carried on.
- Frame times held at 16.7 ms while running in every skin at 1280 × 720 and double density. Changing skins cost at most one 33 ms frame.
- Not checked: real phones, Safari, Firefox and slower computers.

### Vector forest and rigged android, December 23, 2026

- Redrew the whole game in code as glossy vector art: a violet and gold enchanted forest that keeps the solar panels, turbines, gardens and machines. See [Visual direction](VISUAL_DIRECTION.md). The generated WebP sheets, menu hero image, Pixelify Sans and the pixel renderer are gone. The canvas now draws at device resolution.
- Gave the android a skeleton with inverse kinematics, blended clips and secondary motion. Limbs come off on death, stay missing on old bodies, and an arm can pop off and reel back after a hard landing or bonk. This is presentation only: the level, rules, saves and `src/game/` are unchanged.
- Recolored the menu, guide, HUD, cards and Death Board. The menu and guide art are live scenes.
- Passed TypeScript, all 148 Vitest checks in 11 files and the production build. New rig tests cover foot placement, bone length, foot sliding, lost limbs and loose limb physics. The panorama tests were replaced by one for the parallax layers, so nothing now tests that the backdrop covers every map corner.
- Checked the production build in headless Chromium at 1280 × 720 and emulated touch at 667 × 375 and 568 × 320: menu, start, running and jumping, with no errors or failed requests. In the development build, checked climbing, carrying, throwing, the arm coming off and returning, a canal death and reprint, the dark rebuild, the party, the powered lift and fan, all five body types, reduced motion, and that portrait stops the clock.
- Frame times held at 16.7 ms with a 16.8 ms worst case in two scripted runs at 1280 × 720. An earlier run had one 633 ms frame that did not recur. Slower computers, real phones, Safari and Firefox were not checked, and nobody has playtested it.

### Playtest notes and magnet re-check, December 19, 2026

- Added **Copy playtest notes** to the pause menu. `src/game/playtest.ts` logs the session from game events: first spring body and bounce, powering the lift and fan, reaching the loft, each new death and the twist, with minutes and seconds of play, and lists the milestones not reached. These are the questions in the implementation plan's next steps.
- Saved stuck magnets are now re-checked against scrap metal on load, through chains of magnets too, and fall if nothing holds them. The old save test placed a magnet with no metal behind it in the block; it now uses the bracket under the loft.
- Passed TypeScript, all 143 Vitest checks in ten files (four new) and the production build on Node 22.24. No browser was available, so the pause menu button and the copied text were not checked on screen.

### Solarpunk visual pass, December 19, 2026

- Replaced the alloy walk-up and dusk skyline with a sunlit city panorama, garden loggia, shaded workshop, layered planting and solar hardware. The six WebP images occupy about 2.3 MB on disk including the opening illustration.
- Redrew the ceramic android and transformed bodies, updated machinery and added a Use pointer. Revised the guide, corner HUD, fonts, touch layout, board and cards. The reference image informed the materials and composition. The playable map and the 25-discovery total come from the existing game.
- Passed TypeScript, all 139 Vitest checks in nine files and the production build. Replaced the old procedural skyline test with coverage for panorama movement and coverage of the viewport at every map corner.
- Checked the local production preview in Chromium with keyboard input at 1536 × 864 and emulated touch at 667 × 375. Opened the guide, walked to the service station, discovered Wound Too Tight, opened the Death Board, paused, resumed and reloaded with the spring and attempt count preserved. Checked the 375 × 667 portrait prompt and return to landscape. No failed requests or browser errors in these runs.
- In development, inspected the roof, west street, workshop, market and scrapyard, including reduced motion. Checked the guide, action buttons and discovery card at 568 × 320. The simulation tick stayed fixed in portrait. Staged all five body types to inspect them together in the world and on the shelf. 
- Physical touch devices, Safari and Firefox were not checked. The full sequence through the twist was covered by the existing simulation tests and was not replayed end to end in the browser during this pass.

## Milestones

| Chunk | Delivered | Gate |
| --- | --- | --- |
| 0. Pivot and cleanup | Rename, rewritten docs, mining code removed, pause, audio toggle, desktop-only gate | Typecheck, tests and build passed. Checked in the browser. |
| 1. Platformer core | Tile collision, walking, variable jump with coyote time and buffering, ladders, one-way platforms, drop-through, camera, and grabbing, carrying, throwing and stacking props. The block is roughed in. | Typecheck, 40 tests and build passed. Played with keyboard events. |
| 2. Death, corpses and the Death Board | Death classification, persistent bodies with poses and tints, the 40-body cap with Bas carting the oldest away, replicator respawn with a printing effect (under 3 s, skippable), death cards, the Death Board overlay, tram, compactor, canal, fryer, falls and bonks | Typecheck, 62 tests and build passed. Died in the canal in the browser. |
| 3. The block and the neighbours | E interactions with prompts, four neighbours with state-keyed lines, speech bubbles and reactions, crane, vending machine, washing-line zip, planter, mirrors, drip, power line, Pell's bowls, pigeons, boredom, and Died of Embarrassment. All 20 deaths are reachable. | Typecheck, 85 tests and build passed. Talked to Pell in the browser. |
| 5. Every death leaves a tool | Five body properties (spring-loaded, flattened, charged, magnetized, inflated) as data-driven universal rules; machines that apply them to any body; energy sockets with Bas's freight lift and the yard fan; Bas's loft, the crow's nest, the rusted fire escape, the tin shack wall; floating bodies in the canal; 5 new deaths (#21–25, twist now #26); the Useful bodies shelf, property cards and discovery card; grab-target highlight, landing squash and dust, new sounds; trait-aware neighbour lines and reactions; save version 2; stranded-body recovery by Bas; plain bodies carted first | Typecheck, 138 tests and build passed. Dev server and production preview checked in the browser (see below). |
| 4. Twist, save and feel | Feedstock low, the dark rebuild, permanent mismatched parts, Rook's paper, #21 Died Laughing, the rooftop party, local save with validation, Start over, and sound cues | Typecheck, 94 tests and build passed. Played through the twist in the browser and checked the production build. |

## Verification

**Garden Steps soundtrack.** An original 40.85-second instrumental loop now plays behind the game. Chromium production preview checks covered playback after Start, a single looping source, saved mute preference, and suspension and resumption across portrait rotation. Typecheck, all 139 tests, and the production build passed.

**Main menu.** The opening screen used generated hero art (since replaced), the game title, Start, and three quick instructions. ImageGen brief: A sunlit solarpunk rooftop with a ceramic android, spare shell, and spring. Verified the menu and launch in the Chromium production preview at 1280×720, 667×375, and 568×320, including the portrait prompt, return to landscape, and reload. Typecheck, all 138 tests, and the production build passed.

**Landscape play.** Chromium touch emulation checked the rotate prompt at 375×667 and resumed the same game at 667×375 and 568×320. The simulation and keyboard commands stayed stopped in portrait, held movement cleared, and an open pause menu returned in landscape. Typecheck, all 138 tests, and the production build passed.

Before the solarpunk pass, the production build had the browser title **Project Beloved - Every Death is a Toll** and the existing inline SVG favicon. Typecheck, all 138 tests, and the build passed.

**v0.3 (December 19, 2026)**

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed under strict TypeScript. |
| `npm run test` | 138 tests in 9 files passed (93 before this iteration, one of which was rewritten for the larger board). The 45 new tests in `src/tests/traits.test.ts` cover: each property's rules; springs bouncing the player (plain, boosted, held down) and bodies and props in three different parts of the block; Overshot and Return to Sender; magnets sticking to metal and not brick, chaining, letting go, and being launched by a spring onto a high wall; the crane's longer reach for magnets; charged bodies running the lift (carrying the player up and back down) and then the fan with the same body, plus a socket in a separate test level; the power line charging bodies; the loft reached three ways (lift, spring on the pile, magnet on the bracket); Full of Hot Air, parachuting off the loft, the fan lifting balloons, Weather Balloon, the flattened carpet and the soft-fall column; gliding; tram and vending flattening, crane magnetizing and compactor clearing; floating in the canal; carting order; Bas fetching strays and automatic sky rescue; random play with every body type staying out of walls; save round-trips, version 1 loading and unknown properties; and the onboarding chain by input alone (make a spring, carry it outside, bounce onto Rook's balcony). |
| `npm run build` | Static build: JS 110.31 kB gzip, CSS 3.59 kB gzip. |
| Dev server, 1211 × 908 | Seeded every body type next to spawn and in the yard; checked silhouettes side by side at 6×. A charged body on the pile pad turned the lift light green and lifted the player; the fan lifted an inflated body into the sky. From a fresh save, E at the service station gave Wound Too Tight with the New property card and the android's first line; the Death Board showed the shelf with silhouettes. |
| Production preview, 1211 × 908 | Loaded with no console errors and no failed requests. A version 2 save with all five properties rendered correctly. Played the production bundle with keyboard events: walked to a spring body (grab corners shown), grabbed it (touch button switched to Throw), set it down, jumped on it, then walked out of the east door and plugged in at the power strip: Overclocked, with *Body left behind: Charged* and a glowing body. |
| Production preview, emulated phone 375 × 812 | Top bar fits with the Bodies stat; the touch controls are unchanged; the board's shelf uses two columns. |

**How the browser checks were run.** The Browser pane was hidden for the session, which freezes `requestAnimationFrame`. In the dev server the simulation was advanced through `window.__beloved` and the simulation module. In the production preview, the built page was loaded into a same-origin iframe whose `requestAnimationFrame` was replaced with a 16 ms timer and whose `document.hasFocus` returned true, and keyboard events were dispatched into it. Nothing in the shipped code was changed for this.

**v0.2**

These results are for the original v0.2 slice, before the later visual refresh and mobile controls.

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed under strict TypeScript. |
| `npm run test` | 94 tests in 7 files passed. Every death has a test. Most are reached purely through game input: movement, grab and E. Self-Inflicted and Two for One create their first old body by dying, then use input. Group Hug and Stairway to Heaven place the bodies directly, and Died of Embarrassment calls the kill path at the right spot. Tests also cover movement feel rules, props and stacking, the death cycle and its 3-second limit, repeats and uncatalogued deaths, the body cap, the twist sequence, save round-trips, corrupt or old saves, throwing storage, and seeded random-input runs asserting nothing ever ends up inside a wall. |
| `npm run build` | Static build: JS 95.94 kB gzip, CSS 2.27 kB gzip. |
| Dev server, 1365 × 820 | Keyboard events: died in the canal (card, sparks, wet body, counters), opened and closed the Death Board, walked to Pell, talked and received crumbs (prompt and speech bubble). |
| Twist in the dev server, 1365 × 820 | Seeded a save one death before the dark. Died in the canal and the dark sequence played with all four neighbours' lines. The android respawned rebuilt. Read Rook's paper at the corkboard: the reveal dialog, the #21 card, rooftop bunting, confetti and "Human: provisionally" all appeared. |
| Production preview, 1920 × 1080 | Loaded with no errors, no failed requests and no horizontal overflow. |
| Production preview, emulated touch phone 375 × 812 | The desktop-only screen appeared. No horizontal overflow. |

## Known limits

**v0.3**

- **Not playtested by a person.** Every new route, death and property was verified by automated scenarios and scripted browser input only. Spring heights, glide distance, fan speeds and the loft's difficulty are first drafts.
- **No full natural run in a browser.** The complete journey (spring → charged body carried to the yard → lift → tyre pump → fan → Weather Balloon) was never played end to end in real time; each link is covered by its own test.
- **Rider carrying is simple.** Lifts and rising bodies carry what stands on them, but a lift is a one-way top: it passes through anything under it rather than pushing it.
- **Magnets** only stick when they are in the air beside metal; a magnetized body resting on the ground next to a wall stays loose. Saved stuck magnets are re-checked against the metal on load (since the December 19 playtest-notes change).
- **Bas's fetch** is all-or-nothing for stranded bodies, and *stranded* is a height heuristic (more than 4.6 tiles above anything to stand on), so a magnet staircase you can still climb may count.
- **The bodies shelf** draws its bodies in a small canvas per card; there is no animation there.
- **Sounds** for springs, magnets, sockets and discoveries are synthesized and were not listened to, only checked to run without errors.


**v0.2**

- **Not playtested by a person.** All tunables, the twist threshold (12 unique deaths), and the joke and line writing are first drafts.
- **Not played from scratch in a browser.** The full natural run to the twist (12 different deaths) was only covered by automated tests. The browser check started from a seeded save.
- **Art is drawn in code.** See [Art sources](ART_SOURCES.md).
- **Bas carting bodies away** shows only as a speech bubble. There is no cart animation.
- **Audio** is basic synthesized cues. Audible output was not checked, only that nothing errors.
- **Speech bubbles** follow neighbours but can overlap each other or the death card when several people talk at once.
- **No physical devices.** Phones and tablets were not tested, and neither were Firefox or Safari.
- **The Chunk 3 commit (`d9c02ee`) has the vending machine missing its E interaction.** The Chunk 4 commit fixes it.

## Earlier work

The previous game, *Below, Beloved* (a mining and care vertical slice), was completed and verified at commit `ca6f8c1`. Its code, tests, art and verification log remain in git history.
