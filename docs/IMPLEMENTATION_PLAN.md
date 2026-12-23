# Project Beloved — Implementation plan

## Objective

**Goal:** a playable solarpunk block where an android's deaths leave tools for platforming and discoveries. The current slice has 25 authored deaths, persistent bodies, four neighbours and a story reveal.

The original desktop milestones below established the first 20 deaths. Later work added five body properties, landscape touch controls, solarpunk art and the current menu and soundtrack.

## Milestones

**Chunk 0: Pivot and cleanup ✅**

Rename the project to Project Beloved. Rewrite the design docs. Remove the mining code, tests and art. Ship a running shell with a placeholder street, the pause menu, the audio toggle and the desktop-only gate.

**Chunk 1: Platformer core ✅**

Tilemap and collision, walking and jumping (with coyote time and a jump buffer), ladders, one-way platforms, a camera that follows the player, and grabbing, carrying, dropping and throwing props. Build it in a test room first, then rough in the block's layout.
**Tests:** jump arc and coyote window; no tunnelling through tiles at maximum speed; throw trajectories are deterministic; a dropped prop never ends up inside a tile; the most recently pressed direction wins.
**Acceptance:** moving around is fun in an empty room with keyboard only.

**Chunk 2: Death, corpses and the Death Board ✅**

Hazard events, the freeze-and-sparks transition, corpse entities (stacking, grabbing, standing on them, and the cap with Bas's cart), the replicator respawn, the death card, the Death Board overlay and the first 8 deaths.
**Tests:** each death predicate fires exactly for its setup; repeats don't re-award; a 5-corpse stack is stable and climbable; the death-to-respawn cycle takes at most 3 s.

**Chunk 3: The block and the neighbours ✅**

The authored Building, Street and Scrapyard; four neighbours with state-keyed lines; Rook's ratings and hints; and the remaining 12 deaths, including the corpse-based and secret ones.
**Tests:** every death is reachable from spawn, using simulated journeys driven by scripted input; neighbour lines resolve for every state.

**Chunk 4: Twist, save and feel ✅**

The feedstock and twist sequence, the permanent mismatched parts, the Died Laughing card and the rooftop party; local save; audio (death stingers, the replicator ding, ambient street sounds); and a polish pass.
**Tests:** the twist fires once at the threshold; a save round-trip matches the live state; a corrupt or old save falls back cleanly; storage that throws doesn't break play.
**Verification:** a full playthrough to the twist at 1365 × 820 and 1920 × 1080, and a check of the desktop gate at 390 × 844. Update `DEVELOPMENT_STATUS.md` with measured results.

**Chunk 5: Every death leaves a tool ✅**

Evolve dying into making tools. A data-driven property system for corpses (spring-loaded, flattened, charged, magnetized, inflated) with universal rules; machines that apply properties to any body; energy sockets driving Bas's freight lift and the yard fan; small map additions (Bas's loft, the crow's nest, the rusted fire escape, scrap-metal surfaces); five new deaths built on the properties; the Useful bodies shelf; feedback, neighbour lines, save version 2 and recovery for stranded bodies.
**Tests:** each property works in more than one place; at least three places have several solutions; combinations (spring launching a magnet, balloon in an updraft, carpet riding the fan) emerge from the rules; saves round-trip and old saves load; random play never pushes a body into a wall.

**Solarpunk presentation and release**

The first solarpunk pass brought a new environment, a ceramic android and a discovery HUD. The vector pass redrew everything in code as a magical forest neighborhood and gave the android a jointed skeleton. Landscape play opens from an illustrated menu, and Start launches the original Garden Steps loop. See [Development status](DEVELOPMENT_STATUS.md) for checks.

## Acceptance checks

- Close each implementation chunk with passing typecheck, test, and build commands and fix critical defects before advancing.
- The player sees a game scene, not a dashboard.
- The simulation is authoritative and deterministic. Invalid commands cannot change state.
- No missing assets, stuck input or broken overlay transitions.
- Deaths stay slapstick and specific to the city (see the tone guardrail in `GAME_DESIGN.md`).
- Avoid feature creep: no combat, no fail state, and no procedural levels.

## Next steps

**Copy playtest notes** in the pause menu records the first spring, the lift and fan, the loft and each discovery with times, to support this. Playtest whether people find and use the first spring without help, whether they carry a charged body to the yard on their own, how long reaching the loft takes, and whether they discover combinations nobody wrote down. Tune from that before adding properties or places.

**Deferred ideas:** a horizontal fan; gates or doors on sockets; magnetized bodies pulling metal props; a charged body that stops working in water; properties on props such as bouncy tyres; animated shelf sprites.
