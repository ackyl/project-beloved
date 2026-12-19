# Project Beloved — Agent instructions

## Sources of truth

- Read the [README](README.md) for setup, controls, and local commands.
- Use [Game design](docs/GAME_DESIGN.md) for approved intent and [Mechanics](docs/MECHANICS.md) for implemented rules. Check source and tests when a doc conflicts with current behavior.
- Consult [Visual direction](docs/VISUAL_DIRECTION.md), [Architecture](docs/ARCHITECTURE.md), [Implementation plan](docs/IMPLEMENTATION_PLAN.md), and [Development status](docs/DEVELOPMENT_STATUS.md) before implementation.
- Use [History](docs/HISTORY.md) for previous briefs and milestones. Follow the assigned task and the latest approved design decisions.

## Working principles

- Inspect the implementation before changing it. Preserve working systems and record design deviations.
- Keep game rules and state transitions in `src/game/`. Keep React and browser input in the presentation or application layer. Validate commands in the game layer and preserve state on invalid commands.
- Run the playable game after significant milestones and resolve critical defects before advancing.

## Project constraints

- Keep gameplay landscape-only. In portrait, show a rotate prompt and pause the current game until landscape returns.
- React, TypeScript, Vite, Vitest, and a Canvas 2D world with a React shell. Keep the browser build self-contained.
- Protect the authored block, deterministic movement and stacking, and versioned local saves. Keep deaths slapstick and specific to the city as described in the game design.

## Documentation upkeep

- Update [Mechanics](docs/MECHANICS.md) from the source when rules or tuning change. Update [Game design](docs/GAME_DESIGN.md), [Visual direction](docs/VISUAL_DIRECTION.md), and [Architecture](docs/ARCHITECTURE.md) when their subject changes.
- Record implemented work, deviations, known issues, and actual checks in [Development status](docs/DEVELOPMENT_STATUS.md). Fix documentation made inaccurate by the change in the same task.

## Verification

Run `npm run typecheck`, `npm run test`, and `npm run build` for gameplay or implementation changes. Inspect the local production build with `npm run preview`. Record any browser checks that could not be performed.

## Definition of done

A player can explore the block, discover and collect deaths, stack old bodies, reach the twist, and resume from a local save. Check desktop keyboard and landscape touch play for affected changes.

## Deployment

Deploy only from commits pushed to `main` through the project's configured Git-based deployment pipeline. Never deploy directly to Vercel from a local checkout, temporary directory, CLI, API, or dashboard.
