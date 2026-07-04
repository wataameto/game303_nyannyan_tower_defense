# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

にゃんにゃんタワーディフェンス (nyannyan-tower-defense) — a single-screen lane tower-defense game built with Phaser 3 and Vite. No backend; everything runs client-side in one `GameScene`.

## Commands

```
npm run dev      # start Vite dev server (http://localhost:5173)
npm run build     # production build to dist/
npm run preview   # preview the production build
```

There are no tests and no linter configured in this project.

## Architecture

Everything lives in a single active Phaser scene (`src/scenes/GameScene.js`), which owns all game state (money, HP, cooldowns, timers) and drives combat directly in its `update()` loop rather than delegating to per-unit logic. Supporting modules:

- **`src/units.js`** — pure data: `CAT_UNITS` (player-deployable dogs) and `ENEMY_UNITS` (enemy creatures). Each entry defines `texture`, `cost`/`cooldown` (player) or `reward` (enemy), plus combat stats (`hp`, `attack`, `attackRange`, `attackInterval`, `speed`). Adding a new unit is just adding an entry here (plus preloading its texture in `GameScene.preload()`).
- **`src/entities/Unit.js`** — a single class used for both player and enemy units. Renders either a sprite (if `data.texture` is set) or a fallback emoji+circle. Owns its own HP bar (drawn with `Graphics`, not a plain rectangle) and idle/attack tweens (bob, wiggle, punch). `team` determines movement `direction` (player moves toward `x` decreasing, enemy increasing).
- **`src/sfx.js`** — all audio is synthesized at runtime via Web Audio oscillators (`tone`/`slide`/`click`); there are no audio asset files. `playTheme()` self-schedules its own loop via `setTimeout` using the total duration of its note sequence — it is not driven by the Phaser update loop. `SFX` also holds the global `muted` flag.
- **`public/assets/*.png`** — character art. Source images typically have opaque white backgrounds; `GameScene.chromaKeyWhite()` converts near-white pixels to transparent at runtime (via canvas `getImageData`/`putImageData`) and marks the resulting texture `chromaKeyed` so it isn't reprocessed on scene restart.

### Combat model

There's no physics-based collision — `GameScene.update()` each frame calls `findTarget()` for every unit (nearest live opponent ahead of it, within `-30`px tolerance behind), and either:
- moves the unit toward the opponent's base if no target is in range, or
- lets the unit's own `update()` fire its attack once `attackRange` is satisfied, or
- deals base damage directly (`this.enemyHp -=` / `this.playerHp -=`) once a unit gets within a fixed distance of the opposing base (currently `130`px), bypassing `Unit` entirely.

Base positions (`playerBaseX`/`enemyBaseX`) and the lane's vertical center (`laneY`) are computed once in `create()` from `this.scale.width/height` — the game is meant to fill the window (see `main.js`'s `Phaser.Scale.FIT` + `window.innerWidth/innerHeight` sizing), so UI layout throughout `GameScene` (buttons, gauges, HUD) is computed relative to these rather than hardcoded.

### HUD gauges

HP/money bars are drawn with a shared helper (`createGaugeBar`/`drawGaugeFill`) that renders a static rounded-rect background once and redraws only the fill `Graphics` object per frame — this pattern is duplicated (not shared) between `GameScene`'s gauges and `Unit`'s own HP bar. Money's gauge fills right-to-left (`reverse: true`); HP gauges fill left-to-right.

### Restart

`endGame()` shows a restart button that calls `this.scene.restart()`, which re-runs `preload()`/`create()` from scratch on the same scene instance. Anything that must survive a restart or avoid double-initialization (e.g. chroma-keyed textures) needs its own guard, since Phaser doesn't reset loaded texture state automatically.
