export type EffectType = 'damage' | 'heal' | 'push';

export interface SpellEffect {
  type: EffectType;
  minVal: number;
  maxVal: number;
  pushDist?: number;
}

export interface Spell {
  id: string;
  name: string;
  desc: string;
  paCost: number;
  minRange: number;
  maxRange: number;
  effect: SpellEffect;
  cooldown: number;
  iconKey: string;
  targetSelf: boolean;
}

export const PLAYER_SPELLS: Spell[] = [
  {
    id: 'strike',
    name: 'Strike',
    desc: '8-12 dmg | Range 1-3',
    paCost: 1,
    minRange: 1,
    maxRange: 3,
    effect: { type: 'damage', minVal: 8, maxVal: 12 },
    cooldown: 0,
    iconKey: 'icon_strike',
    targetSelf: false,
  },
  {
    id: 'overload',
    name: 'Overload',
    desc: '20-28 dmg | Range 2-5 | Cooldown 2',
    paCost: 3,
    minRange: 2,
    maxRange: 5,
    effect: { type: 'damage', minVal: 20, maxVal: 28 },
    cooldown: 2,
    iconKey: 'icon_overload',
    targetSelf: false,
  },
  {
    id: 'mend',
    name: 'Mend',
    desc: '+20-28 HP | Self only',
    paCost: 2,
    minRange: 0,
    maxRange: 0,
    effect: { type: 'heal', minVal: 20, maxVal: 28 },
    cooldown: 3,
    iconKey: 'icon_mend',
    targetSelf: true,
  },
  {
    id: 'repulse',
    name: 'Repulse',
    desc: '5-8 dmg | Push 2 | Range 1-2',
    paCost: 2,
    minRange: 1,
    maxRange: 2,
    effect: { type: 'push', minVal: 5, maxVal: 8, pushDist: 2 },
    cooldown: 1,
    iconKey: 'icon_repulse',
    targetSelf: false,
  },
];

export const ENEMY_SPELLS: Record<string, Spell> = {
  melee: {
    id: 'raider_swipe',
    name: 'Swipe',
    desc: '10-15 dmg | Range 1',
    paCost: 2,
    minRange: 1,
    maxRange: 1,
    effect: { type: 'damage', minVal: 10, maxVal: 15 },
    cooldown: 0,
    iconKey: 'icon_strike',
    targetSelf: false,
  },
  tir: {
    id: 'seer_bolt',
    name: 'Bolt',
    desc: '8-12 dmg | Range 2-5',
    paCost: 2,
    minRange: 2,
    maxRange: 5,
    effect: { type: 'damage', minVal: 8, maxVal: 12 },
    cooldown: 0,
    iconKey: 'icon_strike',
    targetSelf: false,
  },
  ecrasement: {
    id: 'colossus_crush',
    name: 'Crush',
    desc: '18-24 dmg | Range 1',
    paCost: 3,
    minRange: 1,
    maxRange: 1,
    effect: { type: 'damage', minVal: 18, maxVal: 24 },
    cooldown: 0,
    iconKey: 'icon_strike',
    targetSelf: false,
  },
};
