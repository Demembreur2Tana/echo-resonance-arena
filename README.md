# ECHO — Resonance Arena

> Turn-based tactical game — [Gamedev.js Jam 2026](https://itch.io/jam/gamedevjs-2026)

**▶ Play:** _link added after submission_

---

## What is ECHO?

ECHO is a turn-based tactics game on an isometric grid. Every spell you cast leaves a **Resonance Echo** — an imprint that automatically fires again at the start of your next turn. Master the delay to chain combos, heal from distance, and push enemies into dead ends.

No external assets. All textures, sounds, and animations are generated in code.

---

## Gameplay

1. **Move** across the grid spending PM (movement points)
2. **Cast spells** spending PA (action points) — each targets an enemy or yourself
3. **Every spell** leaves an Echo on its tile (visible as a glowing core)
4. **Next turn**, before you act, all Echoes pulse:
   - damage Echoes hit any enemy still standing there
   - heal Echoes restore you if you're on that tile
   - push Echoes shove enemies one last cell
5. **Loot** drops on kill: potions (HP), charges (PA/PM), resonance shards (Echo power +)
6. Clear **3 waves** of escalating enemies to win

## Spells

| Name | Cost | Effect |
|---|---|---|
| Strike | 1 PA | 8–12 damage, range 1–3 |
| Overload | 3 PA | 20–28 damage, range 2–5, cooldown 2 |
| Mend | 2 PA | +20–28 HP self-heal, cooldown 3 |
| Repulse | 2 PA | 5–8 damage + push 2 cells, cooldown 1 |

## Controls

| Input | Action |
|---|---|
| Click blue tile | Move |
| `1` `2` `3` `4` | Select spell |
| Click red tile | Cast on enemy |
| `Enter` | End turn |
| `Esc` | Cancel selection |

---

## Tech Stack

| | |
|---|---|
| Engine | [Phaser 3.87](https://phaser.io/) |
| Language | TypeScript 5.4 (strict) |
| Bundler | Vite 5.2 |
| UI | [phaser3-rex-plugins](https://github.com/rexrainbow/phaser3-rex-plugins) |
| Assets | 100% procedural — `Graphics.generateTexture()` |
| Audio | 100% procedural — Web Audio API |
| No external images, no audio files |  |

---

## Run locally

```bash
npm install
npm run dev        # dev server at http://localhost:3000
npm run typecheck  # type check only
npm run build      # production build → dist/
```

---

## Project structure

```
src/
├── config.ts              Grid constants, color palette, stats, fonts
├── main.ts                Phaser game entry + RexUI plugin setup
├── scenes/
│   ├── BootScene.ts       All procedural textures (tiles, characters, FX, loot, UI)
│   ├── MenuScene.ts       Main menu with animated showcase
│   ├── GameScene.ts       Core loop: grid, turns, spells, Echo mechanic, AI, loot
│   └── GameOverScene.ts   Victory / defeat screen with run summary
├── objects/
│   ├── Character.ts       BaseCharacter · PlayerCharacter · EnemyCharacter
│   └── Spell.ts           Spell interface + all spell definitions
├── ui/
│   └── GameHUD.ts         In-game HUD (rex-ui: spell cards, PA/PM dots, toast)
└── utils/
    ├── Pathfinding.ts     BFS — movement range, exact costs, enemy pathfinding
    └── SoundManager.ts    Procedural audio (music arpeggio + SFX via oscillators)
```

---

## License

MIT — see [LICENSE](LICENSE)
