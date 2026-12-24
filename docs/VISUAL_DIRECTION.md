# Project Beloved — Visual direction

## Intent

A little android keeps trying to die in a neighborhood built to help life flourish. Play the contrast straight. By default the block is a forest neighborhood after dark: moss drips from the ledges, lights drift between the trees, solar flowers open their panels. Keep the neighbors busy with ordinary things. The absurdity comes from what the android is doing in this beautiful place.

![The same jump in all four skins, with the five body types on the floor](skins.png)

The screenshots are from the development build, with the bodies placed by hand to compare them. New games start with an empty board and no old bodies.

## Skins

Four skins repaint the same block. Each has its own hero, neighbours, machines, weather and interface colors.

| Skin | World | Hero | Neighbours |
| --- | --- | --- | --- |
| Midnight Solarpunk | Deep teal forest, green moss, small warm lights | Ivory robot with a sprout | Residents of the block |
| Clay & Porcelain | Crackled glaze, cobalt flowers, brass, teacups and a sleepy sun | Terracotta clay creature with mismatched teeth | Porcelain birds and pots |
| Jungle Automaton | Cobalt felt sky, ochre earth, thatch, rope and giant leaves | Four-legged carved stone automaton with a red eye | Tall figures in woven tunics |
| Noir Automaton | Paper-cut charcoal city, rain, amber windows, gold fans | Mint four-legged automaton with orange eyes | Silhouettes in hats and coats |

Whatever the skin, these stay put and stay readable: the hitboxes, the shape and place of every platform, ladder and machine, the five body properties, the Use pointer and Grab corners, and the position of every control. Ledges you can stand on always have the lightest or brightest edge near them. The backdrop stays quieter than the block.

## Midnight Solarpunk: palette and composition

The default skin is clean vector art: smooth silhouettes, near-black teal outlines on anything you can touch, flat color with one gloss highlight, and soft glows.

| Role | Palette and materials |
| --- | --- |
| Distance | Teal mist, glass-capped towers, wind turbines, dark trunks and canopy |
| Building | Dark teal rock with a few warm stones, living-wood ribs, arched windows with orange frames |
| Planting | Green moss and trees, root loops, solar flowers, mushrooms, yellow-flowered vines |
| Equipment | Teal casings, amber trim, aqua lights, yellow springs and hazard stripes |
| Android | Ivory shell, dark joints and visor with aqua eyes, orange bands and scarf |
| Interface | Deep teal `#0e272d`, cream `#f8edd2`, aqua and gold |

- **Distance.** Four backdrop layers move at different speeds, each slower than the block. They stay misty and low in contrast and have no outlines, so outlined things read as playable.
- **Routes.** Bright green moss marks every ledge you can stand on. Ladders are green. Teal panels mark magnetic scrap.
- **Neighbors.** Keep individual accessories recognizable, from Juniper’s broad garden hat to Rook’s tablet.
- **Machines.** The replicator is an illuminated hoop. A visible spring and pressure dial identify the knee station. Lightning bolts mark the charger and sockets. The lift has an open platform and an indicator above the shaft. Lit cables and rising air streaks indicate power.

## Characters and feedback

This section describes the default android. Every hero is driven by the same skeleton, so all of them share its timing. The hero is a jointed figure, never a set of frames. Shoulders, elbows, hips, knees, ankles, neck and spine all move on their own.

- **Weight.** Planted feet stay put. Hips sink into a stride and a landing. Arms counter the legs. The sprout, head and scarf follow late.
- **Acting.** It climbs hand over hand, hangs by its arms, holds a body overhead with both hands and follows through on a throw. Left alone, it fidgets and then sits down.
- **Coming apart.** A death throws limbs and bolts, and old bodies stay missing what they lost. A hard landing or a bonk can knock an arm off, which then reels itself back on a cable. This is slapstick and never changes control.
- **Being printed.** A new body assembles part by part at the replicator.

Keep the mismatched parts after the rebuild. Reuse the in-world drawing on the Death Board and discovery cards.

| Property | Readable cue |
| --- | --- |
| Spring-loaded | Helmet and arms on twin yellow coils that compress on impact |
| Flattened | Wide ivory plank with the head at one end |
| Charged | Ice-blue shell, glow and electric sparks |
| Magnetized | Red and silver with field marks while attached |
| Inflated | Rounded ceramic shell with a small knot and gentle bob |

Keep deaths playful with sparks, loose limbs, bolts and a quick return through the replicator. Preserve dust, spring rings, splashes and the sounds of bodies landing. Reduced motion suppresses drifting petals, sway, secondary motion and the arm coming off. The directional controls, machines and bodies must still communicate their state.

## Interface

The main menu pairs a live corner of the block with the game title, Start, the four skins, and a short How to play section. The brush button or V changes the skin during play and briefly names it. The illustrated guide about the torn paper is available from Pause. During play, compact corner panels leave the forest visible. The discovery meter opens the Death Board and tracks the 25 regular discoveries separately from the story reveal. Pause also shows human status and the property count on small screens.

Gold corners mark what Grab will pick up. A gold pointer identifies the current Use target, paired with a text prompt. Death cards and dialogue use warm paper. Leave room for the touch controls in landscape. Portrait shows the rotate prompt and preserves the current run.

## Audio and assets

The [Garden Steps score](AUDIO_LICENSES.md) starts with gameplay and sits behind the synthesized actions, machinery and street sounds. All art is [drawn in code](ART_SOURCES.md). Barlow and Space Mono are bundled in [public/fonts](../public/fonts/) with their licenses.
