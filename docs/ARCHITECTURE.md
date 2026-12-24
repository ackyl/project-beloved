# Project Beloved — Architecture

## Stack

- React and React DOM, strict TypeScript, Vite with the official React plugin, plain CSS, Vitest and an npm lockfile. The build is a static `dist/` suitable for Vercel.
- No backend, router, accounts, external services, game engine or physics library. Add a dependency only when a measured need justifies it.
- **Canvas 2D for the world:** scenery, the rigged android, corpses, effects and camera. **React DOM for the shell:** top bar, death card, Death Board, speech bubbles, pause menu and touch controls.

## Repository layout

```text
src/
  main.tsx
  components/        React shell
    App.tsx            main menu, top bar, input, events, save, dialogs, speech bubbles
    GameCanvas.tsx     fixed-step loop and canvas sizing
    DeathCard.tsx      the card after each death
    DeathBoard.tsx     the board overlay (Tab), with the Useful bodies shelf
    BodySprite.tsx     a transformed body drawn with the world's art
    SceneArt.tsx       live canvas illustration for the menu and guide
    HowToPlay.tsx       illustrated guide available from Pause
    TouchControls.tsx  floating joystick and action buttons
    useTouch.ts        decides when the touch layout is on
    SkinPicker.tsx     the four skins, on the menu and in Pause
    Portrait.tsx       the current hero, small
    useSkin.ts         the skin as React state, and as data-skin on the page
    Icon.tsx
  game/              simulation, free of React and DOM (except sound.ts)
    balance.ts         tunables
    simulation.ts      commands and the tick order
    state.ts           game state, bodies, player, events
    input.ts           most-recent-direction axis
    physics.ts         box-versus-tile collision, one-way surfaces
    player.ts          walking, jumping, ladders, fall tracking
    props.ts           grab target, grab, throw, placement, body physics, riders, bonks
    traits.ts          body property rules: sizing, transforms, springs, magnets, water, strays
    devices.ts         energy sockets, Bas's lift, the yard fan's updraft
    death.ts           kill, corpses, the cap, respawn, watchers
    machines.ts        tram, compactor, crane, vending machine, zones, bonks, falls
    stunts.ts          zip line, planter, pigeons, solar, drip, power line, boredom, kindness
    interact.ts        E targets and prompts
    twist.ts           feedstock, the dark, the paper, the party
    save.ts            versioned local save with validation
    sound.ts           Web Audio cues, looping score and shared mute preference
    data/deaths.ts     the Death Board registry, including the property each death leaves
    data/traits.ts     the five body properties and their physical parameters
    data/neighbours.ts state-keyed lines and reactions
    level/level.ts     tile legend, Level type, parser and builder
    level/block.ts     the authored block: tiles, props, decor, zones, machines, neighbours
  rendering/
    vector.ts          drawing kit: palette, shapes, glows, world scale
    rig.ts             the skeleton: bones, poses, forward and inverse kinematics, clips
    animator.ts        picks and blends clips, plus springs, scarf, loose arm and printing
    robot.ts           draws a pose, the lost limbs and the five transformed bodies
    loose.ts           limbs and bolts that came off (for show, never saved)
    layers.ts          caches still scenery in screen-resolution cells
    scenery.ts         sky, four parallax backdrops and the still block
    terrain.ts         rock, moss, roots, platforms and interiors
    flora.ts           trees, mushrooms, solar flowers and vines
    decor.ts           street furniture and neighbours' things
    machinery.ts       replicator, tram, compactor, crane, lift, fan, loose props
    neighbours.ts      the four residents
    drawWorld.ts       camera, draw order and the change of skin
    skins/
      index.ts           which skin is on, and remembering it
      skin.ts            what a skin must provide
      solarpunk.ts       wraps the art above
      porcelain.ts, jungle.ts, noir.ts
      clay.ts            the clay creature
      walker.ts          the four-legged automaton shared by jungle and noir
      stage.ts           lays a skin's surfaces over the level
      fittings.ts        machines and props built from a skin's materials
      kit.ts             grain, felt, clay and glaze textures
  styles/main.css      layout, and colors as variables
  styles/menu.css
  styles/skins.css     each skin's values for those variables
  tests/
```

## Simulation and state

**State and commands**

`keyboard → typed command → simulation validates → next state + events → Canvas and React render`

- **Game state:** the player (position, velocity, facing, grounded, held entity), props, corpses, hazard states, unlocked deaths and repeat counts, the attempt count, neighbour memory flags, twist state and the tick clock.
- **Commands:** `move` (direction pressed or released, with a key source), `jump` (pressed or released), `grab`, `interact` and `clear`. While dead, jump, grab or interact skips ahead to the replicator. The simulation rejects any command that is invalid in the current state.
- **Events:** `death`, `respawn`, `carted`, `bonk`, `speech`, `twist`, `openBoard`, `trait` (a body gained a property; `first` when never seen before), `power` (a device switched), `fetched`, and sound cues (`jump`, `land`, `grab`, `throw`, `boing`, `stick`, `tramBell`, `compactorWarn`, `compactorSlam`, `thud`, `interact`). React and audio subscribe to events and never read per-frame state.

**Body properties**

- A corpse has an optional `trait`. `data/traits.ts` holds the physical parameters (box, gravity, max fall, bounces, magnetic, powers, glides, air lift, parachute). `traits.ts` and `devices.ts` implement the rules once, for every body; machines and devices query capabilities (`bounces`, `powers`, `traitOf(b).magnetic`) rather than identities.
- Devices are data (`level.devices`: a socket rect plus lift or fan parameters). The tick runs `updateDevices` first so lifts carry riders and updrafts are current before anything moves, and `chargeBodies` and `updateStranded` last.
- `moveY` reports which top a box landed on, which is how springs know what hit them. Rising bodies and lifts move their riders (`carryRiders`), recursively up a stack.
- Short-lived visual effects (`g.fx`) live in state for determinism but are not saved. One-off remarks are remembered in `g.seen`.
- **Loop:** `requestAnimationFrame` is the clock. The simulation advances in fixed 60 Hz steps and clamps long frames. The loop pauses for menus, a hidden tab and a blurred window.
- **Determinism:** the same starting state and the same command sequence must produce the same result. Tests drive full journeys with scripted input rather than injecting state.

**Physics**

- Hand-rolled axis-aligned boxes against a tile grid: horizontal movement resolves first, then vertical.
- Bodies never rotate. Corpse poses are sprite variants with their own box sizes.
- Props and bodies are solid from above only. Stacking is stable because loose bodies resolve in order from the bottom up each tick and snap onto the surface below.
- Speeds are capped so nothing travels more than 0.52 tiles per tick (spring launches need 31 tiles/s upward). One leading-edge check per axis therefore can't skip a one-tile wall.
- If stacking proves unworkable, measure first before adding a library.

**Saved state**

- One versioned local save payload under the key `project-beloved/save/v1`, now at version 2: the attempt count, the board with repeat counts, every body and prop with its property and stuck flag, discovered properties, remembered remarks (capped at 64), talk counts, crumbs, twist state and the rebuilt flag. Version 1 payloads still load.
- Validate it on load and fall back to a fresh game on any mismatch. Wrap every storage access in try/catch.

## Presentation and input

The main menu shows a staged corner of the block, drawn live by `SceneArt`, and a quick how-to. Start enters the block with the saved game if one exists. Keyboard and touch feed the same movement and action commands. The joystick on the left supplies directions, and the buttons on the right supply Use, Grab / Throw and Jump. The longer illustrated guide is available from Pause.

- Visible focus, labelled buttons, reduced-motion support (no wobble, sway or screen shake), and Esc to pause from anywhere.
- Start unlocks Web Audio and starts the local score if audio is enabled. Music and cues share the speaker toggle and suspend in portrait or when the page loses focus.
- Death cards are announced through a polite live region.
- **Canvas.** Each tile spans 16 world units. GameCanvas draws at device resolution, up to 2880 pixels wide, and shows 280 units vertically on desktop and 196 on short screens. There are no world images to load.
- **Scenery.** Still scenery is painted once into 512-pixel cells as they come into view, with one cell ahead of the camera per frame. Machines, bodies, neighbours, lights and effects are drawn every frame. The DOM positions dialogue using the shared camera in world units.
- **Rig.** A pose is a set of joint angles. `rig.ts` turns a pose into bone positions, and inverse kinematics puts the feet where a clip asks. Stride phase follows distance travelled and the hips sink to suit the stride, so a planted foot stays still on the ground. The animator reads the simulation and never writes to it.
- **Skins.** `drawWorld` and `Animator` paint through the current `Skin` and never name one. A skin supplies the backdrop, machines, props, neighbours, bodies, hero and a set of tones; it receives game state and must not change it. After a change, the old skin keeps playing while the new backdrop is painted for about 5 ms a frame, then a circle opens from the player. Reduced motion skips the circle. To add a skin, implement `Skin`, list it in `skins/index.ts` and add its colors to `skins.css`.
- Development builds expose the live game as `window.__beloved` for console inspection. Production builds do not.

## Verification

`npm ci`, `npm run dev`, `npm run typecheck`, `npm run test`, `npm run build`, `npm run preview`. The test suite covers movement, collisions, reachable deaths, stacking, the twist, and local saves.

## Build and deployment

`npm run build` emits a self-contained static site to `dist/`. Serve it locally with `npm run preview`.

Deploy from commits pushed to `main` through the configured Git-based pipeline.
