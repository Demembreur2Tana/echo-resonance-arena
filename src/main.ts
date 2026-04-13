import Phaser from 'phaser';
// @ts-ignore — les types ESM de rex sont déclarés dans src/types/rex.d.ts
import RexUIPlugin from 'phaser3-rex-plugins/templates/ui/ui-plugin.js';

import { WIDTH, HEIGHT, COLORS } from './config';
import BootScene     from './scenes/BootScene';
import MenuScene     from './scenes/MenuScene';
import GameScene     from './scenes/GameScene';
import GameOverScene from './scenes/GameOverScene';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: COLORS.BG_HEX,
  parent: 'game-container',
  physics: {
    default: 'arcade',
    arcade: { debug: false, gravity: { x: 0, y: 0 } },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  plugins: {
    scene: [{
      key: 'rexUI',
      plugin: RexUIPlugin,
      mapping: 'rexUI',
    }],
  },
  scene: [BootScene, MenuScene, GameScene, GameOverScene],
};

new Phaser.Game(config);
