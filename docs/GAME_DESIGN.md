# Project Beloved — Every Death is a Toll

## Concept

**Status:** v0.3 slice implemented: the v0.2 slice (Chunks 0–4) plus *Every Death Leaves a Tool*, the body-property sandbox. It replaces the v0.1 mining slice *Below, Beloved*, which remains in git history at `ca6f8c1`.
**Hook:** an immortal android trying to become human by dying, in a world where every body it leaves behind becomes a new tool.
**Genre:** Magical solarpunk sandbox platformer with four interchangeable skins. Absurdist comedy with a heartwarming core.
**Platform:** Landscape browser play with keyboard or touch controls.

A cheerful maintenance android finds a torn scrap of paper that reads **"ONLY HUMANS DIE."** It wants to be human, so it does the logical thing: it dies. Its replicator pod disagrees, and every time it prints a fresh copy. The old body stays exactly where it fell, stiff as a board. The neighbours have opinions.

## Design pillars

**Pillars**

1. **Dying is the verb, and it's funny.** Each new way to die is a small discovery. It earns a card on the Death Board and a line in the android's research log, for example: *"Attempt 37: still not human. Learned: pigeons are a community."*
2. **Your past is physical, and useful.** Every body stays. You can grab it, throw it, stack it, or use it as a doorstop, a counterweight or a ladder. Some deaths leave a body with a property (springy, flat, charged, magnetized, inflated) that changes what it can do anywhere in the block. Death is a way of making tools, and some deaths are only reachable with the tools earlier deaths made.
3. **A neighbourhood that notices.** Four residents react to your deaths, remember them and slowly change how they treat you. The twist is built from what they have been quietly doing.
4. **Solarpunk optimism.** The block is a sunlit vertical neighborhood of garden terraces, workshops and improvised repairs. The residents grow food, collect rainwater and reuse broken machines. The android takes reuse to an absurd extreme. Keep deaths light with sparks, loose bolts, a comic sound and a stiff pose.
5. **Endless by design.** There is no fail state. Completing the Death Board is the long goal. The twist lands partway through, and play continues afterwards.

**Tone guardrail**

Deaths are slapstick, environmental and specific to this city: trams, compactors, pigeons, fryers, solar mirrors. They never imitate real-world self-harm methods, such as ropes, pills or blades. The joke is always the android's sincere, wrong-headed science. The neighbours' warmth carries the emotional weight.

## Core loop

Explore the block, try a new stunt, respawn at the replicator, and check the Death Board for hints. Look at each machine and ask what it would do to a body, carry the bodies it makes somewhere else, and combine them to reach new setups. Talk to neighbours as their reactions change.

## Every death leaves a tool

**Creative anchor:** what if every death permanently expanded the possibilities of the playground?

- **Properties, not keys.** A property is a physical rule that applies to any body that has it, in any place: any spring bounces, any charged body powers any socket, any magnetized body sticks to any scrap metal. No body opens one particular door.
- **Machines make and change bodies.** A machine kills the android and leaves a body with a property, or works on an old body you carry to it: the service station tightens springs, the power strip charges, the tram and the vending machine flatten, the crane magnetizes what it carries, Bas's tyre pump inflates, and the compactor squashes any property out of a body.
- **Several answers.** The loft, the fire escape balcony, the crow's nest and the power line can each be reached in more than one way: the lift, a spring, stuck magnets, stacked bodies, or a balloon in the fan's updraft.
- **Progression is understanding.** There is no skill tree, currency or crafting menu. The Death Board's *Useful bodies* shelf records each property the first time it turns up, with the body and one sentence.
- **Onboarding.** The first property is a few steps from spawn: the android's own service station tightens its knee springs until they go *sproing*. The fire escape's lower flight has rusted off just outside the door, so the springy body has an obvious use within a minute.

## Playable scope

**The slice: one block**

A small playable area, about 4–5 screens wide and 3 screens tall. The level is a hand-authored tilemap, not procedural, so that the death setups can be designed.

| Area | Contents |
| --- | --- |
| **The Building**, a 3-floor walk-up | **Ground:** the android's flat, with the **Replicator pod** where you respawn, the android's **service station** (it tightens knee springs) and the **Death Board**, a corkboard of polaroids. **Floor 2:** neighbours' flats and a shared stairwell with a ladder. **Roof:** solar panels, Juniper's planters, a water tank, an antenna and pigeons. |
| **The Street** | Auntie Pell's noodle cart, a tipsy vending machine, a market power strip, a tram line with a stop, laundry lines strung between buildings, a canal where old bodies float, a fire escape with a rusted-off lower flight, and a tin shack whose west wall is scrap metal. |
| **The Scrapyard** | Bas's yard, with a magnet crane, a trash compactor and the solar mirror array. **Bas's loft** sits over the first scrap pile with his tyre pump; a dead freight lift climbs to it and runs off any charged body on its socket pad. The **yard fan** blows an updraft past the gantry and the **crow's nest**, where a lever runs the crane, and on into the sky. |

**Neighbours**

| Name | Who | Role in play | Role in the twist |
| --- | --- | --- | --- |
| **Auntie Pell** | Runs the noodle cart. Feeds you anyway ("you look thin"). | Sets up kitchen deaths. Keeps a tally on her chalkboard. | Donates her pots. |
| **Rook** | A kid with a notebook who rates every death out of five stars. | Gives cryptic hints for locked Death Board slots. Says "boring" when you repeat a death. | Pins up the other half of the torn paper. |
| **Bas** | The grumpy scrapyard keeper. | Runs the crane, the compactor, the lift and the fan. Carts away your oldest plain bodies "for scrap", and fetches bodies stuck out of reach if you ask twice. | Has been feeding your bodies, and later his own things, into the replicator. |
| **Juniper** | A rooftop gardener and the solarpunk heart of the block. | Runs the irrigation and the planters. Unbothered by anything. | Grows something from your spare parts. |

Their lines are short and state-driven. They change with the attempt count, specific deaths and twist progress. There are no dialogue trees.

**The twist (implemented as drafted; open to revision)**

**Setup, which runs throughout the game:**
- Bas keeps carting old bodies away.
- Rook keeps rating your deaths, and his ratings get kinder.
- Pell's pots start disappearing.
- Juniper's planter grows a sprout with a tiny bolt for a leaf.

**Trigger:** after 12 unique deaths, the replicator starts to sputter: *"FEEDSTOCK LOW."* Bas grumbles that he's "out of you." The android is thrilled. Surely the next death will finally stick.

**The beat:**
1. The next death plays out with no ding. The screen goes black, and you hear only the neighbours' muffled voices, arguing and clanking.
2. The android wakes up rebuilt, mismatched: a pot-lid cheek from Pell, a toy arm from Rook and a sprouting shoulder from Juniper. These changes are permanent and cosmetic. Bas had been feeding your old bodies into the replicator all along, and when they ran out, the neighbours gave their own things.
3. Pinned to the Death Board is the **other half of the torn paper**, put there by Rook. It's a page from his school poster, *Things Only Humans Do*. The full line reads: **"ONLY HUMANS DIE LAUGHING."**
4. The android realises that every one of its deaths had the whole block dying laughing. For the first time, it laughs too.
5. A final card appears: **#21 Died Laughing.** *"Not technically a death. Human: provisionally confirmed."* The block throws a small rooftop party.

**After the twist:** play continues. The replicator runs on community scrap now. The remaining deaths are still there to find, and the neighbours' lines shift to fond, teasing ones.

## Presentation

A live corner of the block, drawn with the game’s own art, opens the game alongside **Start** and a short **How to play** section. The playable block is a solarpunk neighborhood at midnight by default. Three other skins repaint it as clay and porcelain, an early jungle civilization, or a noir city, at any moment and without changing play. All are set to the original *Garden Steps* score. See [Visual direction](VISUAL_DIRECTION.md).

## Out of scope

Combat, enemies, health bars, timers or any fail state, procedural levels, dialogue trees, crafting trees or menus, skill trees, currency or shops, roguelike structure, multiple districts, online features and accounts.

## Success criteria

1. Walking, jumping and throwing feel good with nothing dying.
2. A new player discovers their first death within about 30 seconds, and their first corpse-based death without being told.
3. Players laugh at death cards and go back to check hints on the Death Board.
4. At least one playtester feels genuinely warm at the twist, not just amused.
5. After the twist, players keep hunting for the remaining deaths.
6. Players carry a transformed body somewhere it was not made and use it there, and find at least one solution nobody wrote down.
