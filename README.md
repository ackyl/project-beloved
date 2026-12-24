# Project Beloved — Every Death is a Toll

## Overview

A magical solarpunk sandbox platformer about a cheerful android that read **"ONLY HUMANS DIE"** on a torn scrap of paper and is now very scientifically trying to become human. Its replicator keeps printing new copies. The old bodies stay where they fell, and some of them come out different: springy, flat, charged, magnetized or inflated. Every body it leaves behind becomes a new tool. The neighbours have opinions.

## Run locally

Use Node 22.12+ on the 22.x line, Node 24.x, or Node 26+.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite and choose **Start** from the main menu. Start continues your saved game when one is available. Play in landscape. Turning a device to portrait pauses play and shows a rotate prompt. Rotate back to continue.

## How to play

The v0.3 slice is playable end to end. Search one city block for 25 authored deaths. Some deaths leave a body with a physical property, and every body with that property behaves the same way anywhere: spring-loaded bodies bounce things, flattened bodies bridge and glide, charged bodies run machines from energy sockets, magnetized bodies stick to scrap metal, and inflated bodies float and ride updrafts. Carry, throw, stack and combine them to reach new places, and check the Death Board for hints from Rook and the properties you have found. Four neighbours react as the story develops.

The main menu covers the basic controls. A longer guide is available from Pause. The music and effects start when you choose Start. The speaker button mutes both and remembers your choice. Progress saves in the browser. **Start over…** in the pause menu erases it after confirmation.

## Controls

On mobile, a joystick appears under your left thumb, and Use, Grab / Throw and Jump sit under your right. Push the stick up at a ladder to climb. Hold it up or down while throwing to throw high or set the item down.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Pause | Esc | Pause button |
| Walk | ← / → | Joystick |
| Jump | ↑ | Jump |
| Climb a nearby ladder | ↑ | Joystick up |
| Climb down or drop through a platform | ↓ | Joystick down |
| Grab or throw | Q. Use ↑ + Q to throw high or ↓ + Q to set down. | Grab / Throw |
| Use, talk | E | Use |
| Death Board | Tab | Death Board button |
| Change skin | V | Brush button |
| Skip to the replicator | ↑, Q or E while dead | Jump, Grab / Throw, or Use |

## Skins

The same block comes in four skins: **Midnight Solarpunk**, **Clay & Porcelain**, **Jungle Automaton** and **Noir Automaton**. Pick one on the main menu or in Pause, or press V to change in the middle of play. A skin changes how everything looks and nothing about how it plays. The browser remembers your choice.

![The same moment in all four skins](docs/skins.png)

## Verification

```sh
npm run typecheck
npm run test
npm run build
npm run preview
```

## Deployment

The project produces a static site in `dist/` with `npm run build`. The Vercel preset is Vite. Deploy from commits pushed to `main` through the configured Git-based pipeline.

## Documentation

- [Game design](docs/GAME_DESIGN.md)
- [Mechanics](docs/MECHANICS.md)
- [Visual direction](docs/VISUAL_DIRECTION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Development status](docs/DEVELOPMENT_STATUS.md)
- [Audio licenses](docs/AUDIO_LICENSES.md)
- [Art sources](docs/ART_SOURCES.md)
- [History](docs/HISTORY.md)
