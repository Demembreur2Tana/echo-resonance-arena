# Character Design Libraries

This project does not install an avatar library yet, but these are the strongest candidates for player portraits and monster portraits.

## Recommended default: DiceBear

Why:

- TypeScript-friendly
- Works as HTTP API, JS library, or CLI
- Seeded output, so the same username can always generate the same portrait
- Large style library, which lets us separate players and monsters without changing tooling
- Easy to prototype without baking raster assets into the repo

Official docs:

- DiceBear main styles: https://www.dicebear.com/styles/adventurer/
- Personas: https://www.dicebear.com/styles/personas/
- Open Peeps: https://www.dicebear.com/styles/open-peeps/
- Pixel Art Neutral: https://www.dicebear.com/styles/pixel-art-neutral/
- Bottts: https://www.dicebear.com/styles/bottts/
- Croodles Neutral: https://www.dicebear.com/styles/croodles-neutral/

Licensing notes:

- `personas`: design under CC BY 4.0, DiceBear code MIT
- `open-peeps`: design under CC0 1.0, DiceBear code MIT
- `pixel-art-neutral`: design under CC0 1.0, DiceBear code MIT
- `bottts`: design marked as free for personal and commercial use, DiceBear code MIT

Suggested usage in this game:

- Player portraits:
  - `personas` for modern, readable profile portraits
  - `open-peeps` for more expressive human characters
  - `adventurer` for a playful fantasy-adjacent style
- Monster portraits:
  - `bottts` for modular machine or summoned enemies
  - `pixel-art-neutral` for retro enemy portraits
  - `croodles-neutral` for weird doodle monsters and cursed NPCs

Example:

```ts
import { createAvatar } from '@dicebear/core';
import { personas, bottts } from '@dicebear/collection';

const playerAvatar = createAvatar(personas, { seed: 'player:alice' }).toString();
const monsterAvatar = createAvatar(bottts, { seed: 'monster:golem-01' }).toString();
```

Recommended split for this project:

- players: `personas` or `open-peeps`
- monsters: `bottts` or `pixel-art-neutral`
- rule of thumb: keep portraits in menus/dialogue cards, not on the combat board itself

## Fast fallback: Multiavatar

Why:

- Very fast to plug into a profile system
- Open source
- Huge deterministic output space from a simple string seed
- Free to use for profile pictures, gaming logos, and similar project usage according to the official site

Official site:

- https://www.multiavatar.com/

Suggested usage in this game:

- User profile portraits in menus, leaderboards, or multiplayer lobbies
- Placeholder NPC portraits before we move to a more art-directed system

When to prefer it:

- If we need profile icons immediately
- If we care more about speed than art direction

## Important note for this project

These libraries are best for:

- menu portraits
- dialogue heads
- player cards
- leaderboard icons

They are not a full replacement for in-battle sprites. For the combat board, we still want custom sprites or procedural silhouettes tailored to the game camera.
