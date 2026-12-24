# Project Beloved — Mechanics

## Overview

**Status:** Implemented rules for v0.3 (v0.2 plus body properties). Numbers are starting tunables. Keep them in `src/game/balance.ts` and record any changes after implementation.

Explore the block, discover deaths, and return from the replicator. Old bodies stay in the world and the Death Board records discoveries.

## Controls and interaction

**Movement and interaction**

- Side-view platformer with gravity. Walk, jump (with about 0.1 s of coyote time and a jump buffer), climb ladders, and drop through one-way platforms by pressing down.
- **Grab (Q):** pick up the nearest prop or body in front of you (or under your feet), carry it above your head, then throw it or set it down. Four small corners mark whatever Q would pick up right now. Distance is measured to a body's nearest edge, so a long flat body is as easy to grab as a crate. Grab again to throw forward. Use Up + Q to throw high or Down + Q to set it down at your feet. Throws follow deterministic arcs.
- **Props and bodies are solid from above only.** You and other props can stand and stack on them, but you walk through them sideways and they fall through you. This keeps stacking stable and avoids pushing physics. Take something away from the bottom of a stack and everything above it falls.
- **Dropping below you:** in the air, use Down + Q to drop what you carry straight under your feet, then land on it. That is how towers of old bodies get built.
- **Placement is always valid.** A released prop goes to the first free spot: where it was carried (when throwing) or in front of your feet (when setting down). If that spot is blocked, it goes inside your own box, which is always free.
- **Interact (E):** talk to neighbours and use objects like the vending machine, crane controls, fryer or replicator.
- **Controls:** Left and Right to walk, Up to jump or climb, Down to climb down or drop through a platform, Q to grab or throw, E to interact, Tab for the Death Board, V to change the skin, Esc to pause. On mobile, a joystick under the left thumb walks, climbs and aims throws, and buttons on the right supply Use, Grab / Throw and Jump. Pushing the stick up never jumps; away from a ladder it does nothing.
- When two opposing directions are held, the most recently pressed one wins. Releasing it resumes the other.
- **Ladders:** press Up beside a ladder or Down at its top to climb. The top of a ladder works as a one-way platform. Release Up or Down and press Left or Right to let go.

**Implemented tunables (Chunk 1)**

| Value | Setting |
| --- | --- |
| Walk speed | 6.5 tiles/s, reached in about 0.09 s on the ground |
| Jump | 21 tiles/s launch, 60 tiles/s² gravity, apex about 3.7 tiles. Releasing early cuts upward speed to 45%. |
| Coyote time and jump buffer | 6 ticks (0.10 s) and 7 ticks (0.12 s) |
| Climb speed | 5 tiles/s |
| Speed caps | 18 tiles/s falling and sideways, 31 tiles/s rising (for spring launches), so nothing moves more than 0.52 tiles per tick, well under the one tile a leading-edge check can safely cover |
| Player box | 0.7 × 1.15 tiles |
| Props | crate 0.7 × 0.7, pot 0.55 × 0.55, tire 0.7 × 0.45 |
| Throws | forward 10 tiles/s out and 7 up, plus half your walking speed. High throw: 3 out and 15 up. |

**Interactions (E)**

E uses the nearest thing within about 1.4 tiles: the vending machine, power strip, service station, planter, washing line, compactor button, Bas's tyre pump, the crane lever in the crow's nest, the Death Board corkboard, or a neighbour. A prompt at the top of the screen names it. With Pell's crumbs and nothing else in reach, E scatters them.

**Using a machine while carrying an old body works on the body instead of you.** The power strip charges it, the service station makes it spring-loaded and the tyre pump inflates it, with no death. Props refuse politely ("It has no knees").

**Talking to Bas** while any body is stranded out of reach makes him offer to fetch it; talking again within 12 s accepts, and he puts them by the yard fence.

## Game systems

**Death and replication**

1. A hazard fires a typed **death event** (`{ cause, context }`). The context includes things like what you were holding, fall height, wetness and which neighbours can see you.
2. The android freezes in its current pose, and sparks and bolts pop out. The live player becomes a **Corpse** entity.
3. A **death card** slides in: either *NEW: Deep Fried* with a joke line and Rook's star rating, or *Repeat: Mind the Gap ×4* with "boring." If the body has a property, the card shows it; the first time a property turns up it is presented with the body and its one sentence, and recorded on the board's *Useful bodies* shelf. A machine changing a carried body for the first time shows the same panel on its own.
4. The replicator dings and a fresh copy steps out of the pod. **The whole cycle takes 3 s or less and can be skipped** with any action key.

Every death increments the attempt counter shown in the top bar.

**Corpses**

- A corpse is a rigid, axis-aligned body with gravity and friction. It can be stacked, grabbed and thrown, stood on, and pressed onto buttons or pressure plates.
- Bodies don't rotate in the physics. Each corpse keeps one of a few stiff poses (upright, flat or upside-down) that matches how it died, and the pose sets its collision box. Missing arms and legs, loose limbs and bolts are drawn only: they never collide with anything in play and are not saved.
- There is a cap of about 40 corpses. When it's reached, Bas wheels the oldest **plain** body away. Bodies with a property go only when nothing plain is left, and never the body that was just made.
- Corpses persist across sessions through local save.

**The Death Board (authored list)**

- Deaths are a hand-written registry (`src/game/data/deaths.ts`). Each entry has an id, a name, a joke line, the android's "learned" log line, Rook's hint, a star rating and a **trigger predicate** over the death event. The first match wins, and specific combinations are checked before the general causes they refine.
- A death is awarded once. Later repeats only add to its repeat count. A death that matches nothing still counts as an attempt, and Rook says it doesn't count.
- Locked slots show Rook's hint. Slots that need old bodies say so.
- The board has **25 deaths** plus the twist's #26. Every one has a test (see `DEVELOPMENT_STATUS.md`).
- Some deaths leave a body with a property: Mind the Gap and Vending Machine Revenge leave **flattened** bodies, Overclocked and Stairway to Heaven **charged**, Crane Game **magnetized**, Wound Too Tight **spring-loaded** and Full of Hot Air **inflated**. A compactor cube never keeps a property.

| # | Death | How it happens in the block | Needs bodies? |
| --- | --- | --- | --- |
| 1 | **Gravity Research** | Any fall of 7.5 tiles or more, for example off the fire escape landing or the antenna | |
| 2 | **Mind the Gap** | Be in the tram's path on the west street while it moves. It first arrives after about 5 s, waits 4 s at the stop, and comes back about every 18 s. You can stand on its roof while it waits. | |
| 3 | **Compacted** | Be in Bas's compactor pit when it slams (about every 10 s, or sooner if you press its button with E) | |
| 4 | **Deep Fried** | Fall into the fryer on Pell's cart. Jumping beside the cart, or walking off the dumpster lid, does it. | |
| 5 | **Not Waterproof** | Walk into the canal on the west street | |
| 6 | **Vending Machine Revenge** | Shake the vending machine with E four times. It tips towards you. | |
| 7 | **Overclocked** | E at the power strip outside the building's east door | |
| 8 | **Solar Flair** | Stand in the mirrors' focus on top of the scrap pile for about 1.7 s | |
| 9 | **Crane Game** | Stand under the magnet crane's pickup spot. It lifts you and drops you over the scrap pile. Falls of 3.5 tiles or more after a magnet ride are fatal. | |
| 10 | **Rusted Through** | Stand under Juniper's drip on the roof for 4 s | |
| 11 | **Crushed by Kindness** | Leave a crate at Pell's cart while you're near her. She gives you all of her bowls. | |
| 12 | **Pigeon Rapture** | Get crumbs from Pell, scatter them outdoors with E and don't move for 1.5 s. Moving scares them off. They can't reach you indoors. | |
| 13 | **Clothesline Express** | E at the washing line's end by the roof's west parapet. You zip down into the tram stop sign. | |
| 14 | **Self-Inflicted** | A body landing on you at 11 tiles/s or more, for example one you threw straight up with Up + Q | ✓ |
| 15 | **Two for One** | Be compacted while carrying an old body | ✓ |
| 16 | **Stairway to Heaven** | Reach up into the power line over the street. It's out of reach from every ledge. A tower of four upright bodies on the dumpster lid does it. Falling past it from above doesn't count, and neither do the pigeons. | ✓ |
| 17 | **Group Hug** | Three bodies land on you within half a second | ✓ |
| 18 | **Bored to Death** *(secret)* | Stand still with no input for 3 minutes | |
| 19 | **Died of Embarrassment** *(secret, bonus)* | Die outdoors where all four neighbours can see. That's just right of Pell's cart. It's awarded alongside the main death. | |
| 20 | **Tried Being a Plant** *(secret)* | E at Juniper's planter. You stay put until she waters you. | |
| 21 | **Wound Too Tight** | E at your own service station in the flat. Leaves a spring-loaded body. | |
| 22 | **Overshot** | A fatal fall after a spring launch: hold jump on a spring (about 7.75 tiles up) and miss it on the way down | ✓ |
| 23 | **Return to Sender** | A body thrown up by a spring lands on you at 11 tiles/s or more | ✓ |
| 24 | **Full of Hot Air** | E at Bas's tyre pump in the loft. Leaves an inflated body. | |
| 25 | **Weather Balloon** | Carried off the top of the sky, for example holding an inflated body in the running yard fan's updraft, or a boosted spring from the top of the antenna | ✓ |
| 26 | **Died Laughing** *(twist)* | Read the paper Rook pins to the Death Board after the twist. Not an attempt. | |

## Body properties

A corpse can carry one property (`src/game/data/traits.ts`). Every rule below applies to any body with that property, anywhere. Machines and devices only ask what a body can do, never which body it is.

| Property | Box | Rule |
| --- | --- | --- |
| **Spring-Loaded** | 0.8 × 0.9 | Landing on it throws you up 27 tiles/s (about 6 tiles), or 30.5 (about 7.75) holding jump or up. Hold down to stand on it instead. Landing on a spring never counts as a fall. A body or prop landing on it faster than 3 tiles/s is thrown up at 24 tiles/s (about 4.8 tiles) and keeps 70% of its sideways speed; re-bounces of an already launched body keep 60% of their speed, so bouncing dies out. Thrown hard, a spring body hops when it lands. |
| **Flattened** | 2.4 × 0.3 | A wide, thin platform: bridges gaps and floats as a raft. Thrown, it glides: gravity × 0.15 and no faster than 2.5 tiles/s down while it moves sideways faster than 3 tiles/s, losing 0.6 tiles/s² of sideways speed. In an updraft it rises at 2.5 tiles/s and carries whoever stands on it. |
| **Charged** | by pose | Resting on an energy socket pad, it powers whatever the pad is wired to. Crackles and glows. |
| **Magnetized** | by pose | In the air, it snaps onto scrap metal (`M` tiles) beside or above it within 0.06 tiles, or onto the side of a magnetized body that is already stuck. Stuck, it ignores gravity, can be stood and stacked on, and lets go when grabbed. The crane picks magnetized bodies up from 1.6 tiles away instead of 0.8. Brick does nothing. |
| **Inflated** | 1.1 × 1.1 | Gravity × 0.08, falls no faster than 0.8 tiles/s. Held overhead, it is a parachute: you fall no faster than 3 tiles/s and take no fall damage. In an updraft it rises at 4 tiles/s; held in an updraft, it lifts you at 5 tiles/s. |

**Machines that change any body they meet**

| Machine | Effect |
| --- | --- |
| Service station (flat) | E: dies as Wound Too Tight, or makes a carried body spring-loaded |
| Power strip | E: dies as Overclocked, or charges a carried body |
| Power line | Any body that touches it becomes charged |
| Tram | Any body it sweeps becomes flattened |
| Vending machine | Any body under it when it tips becomes flattened |
| Crane | Any body it carries is magnetized when dropped |
| Tyre pump (loft) | E: dies as Full of Hot Air, or inflates a carried body |
| Compactor | Any body becomes a plain cube: properties are squashed out |

**Water.** Every body floats in the canal with its bottom 0.2 tiles under the surface (30.3), so bodies are never lost there and work as stepping stones. Standing on a floating body is safe.

**Devices and energy sockets** (`level.devices`, `src/game/devices.ts`)

- A device is powered while any charged body (not held, not on the crane) overlaps its socket pad. Remove the body and it stops.
- **Bas's freight lift:** the pad is on top of the first scrap pile; the platform (1.8 wide) climbs from the street to the loft at 3.5 tiles/s and carries the player and stacked bodies. Unpowered, it returns to the street.
- **The yard fan:** the pad is beside the crane ladder. Its updraft (x 102.15–103.65) runs from the street past the gantry and the crow's nest to above the sky. Anything without lift in an updraft falls no faster than 4 tiles/s, so the column is a safe way down.

**Places and their answers**

| Place | Ways up |
| --- | --- |
| Fire escape balcony (lower flight rusted off) | Spring on the street; two stacked bodies; the floor-2 door |
| Bas's loft (tyre pump) | Powered lift; spring on top of the scrap pile; a magnetized body stuck to the loft's scrap bracket; two bodies stacked on the pile |
| Crow's nest (crane lever) | Inflated body or flattened carpet in the running fan's updraft; boosted spring on the gantry; stacked bodies on the gantry |
| The power line | Four upright bodies on the dumpster lid; a boosted spring on the lid |

## Stability and recovery

- Bodies never go more than 1.6 tiles above the top of the map. A body pinned at the top of the sky for 12 s, or outside the block, is fetched by Bas automatically.
- A body counts as **stranded** when it hangs in the air (stuck magnet, hovering balloon) more than 4.6 tiles above anything to stand on below it. Bas fetches stranded bodies when asked twice.
- Placement and property changes search a wider area for a free spot (±3 tiles, up to 4 tiles up), so a changed box never ends up in a wall.

## Progression and outcomes

**The twist**

1. After **12 unique deaths**, the replicator runs low on feedstock. The top bar warns, a red light blinks on the pod, and Bas says so.
2. The next death has no ding. The screen goes dark for 7 s while the neighbours' voices rebuild the android from their own things. Pell gives a pot-lid cheek, Rook a toy arm, Juniper a sprouting shoulder. These parts stay on every copy afterwards.
3. Rook pins the other half of the paper to the Death Board. Reading it shows **ONLY HUMANS DIE LAUGHING**, awards #21 Died Laughing, starts a rooftop party and puts the top bar's "Human" status at "provisionally". Play continues, and the neighbours' lines change.

Saving during the dark resumes as "feedstock low", so the twist is never skipped.

**Saving**

Progress saves in the browser (save version 2): the attempt count, the board, every body and prop with its property and whether it is stuck, discovered properties, one-off remarks already made, talk counts, crumbs and twist state. Version 1 saves still load, with plain bodies. A body whose saved box overlaps a wall slightly is nudged to the nearest free spot; one buried deeper is dropped. Saved stuck magnets are re-checked on load: one that no longer touches scrap metal, directly or through a chain of stuck magnets, lets go and falls. It saves on each death, respawn and twist step, every 5 s, and when the page is hidden or closed. **Start over…** in the pause menu erases it after a confirmation.

**Copy playtest notes** in the pause menu copies a plain-text log of the session since the page opened: play time (paused time is not simulated, so not counted), deaths and new discoveries with their times, the first body of each property, the first spring bounce and magnet stick, powering the freight lift and the yard fan, reaching Bas's loft and the twist, plus which of the spring, lift, fan and loft milestones were not reached. The log is not saved, so a reload starts a new one. If the browser blocks copying, the notes appear in a box to select.

**Skins** are presentation only. Changing one never touches the simulation, and the choice is stored apart from the save, so starting over keeps it.

## Edge cases

- Invalid commands, such as grabbing with nothing in reach, interacting out of range or throwing while empty-handed, cannot change state.
- A corpse or prop can never end up inside a solid tile. If an overlap occurs, it is pushed out upward.
- If the player dies while holding something, the held object drops where it is.
- The simulation pauses during menus, while the tab is hidden and while the window is unfocused. Long frames are clamped on resume.

## Source reference

The simulation rules are in [src/game/](../src/game/). The [death registry](../src/game/data/deaths.ts) defines the board entries and their trigger conditions.
