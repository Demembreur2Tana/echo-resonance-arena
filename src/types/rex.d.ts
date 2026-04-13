// Augmente Phaser.Scene pour exposer le plugin rexUI typé
import RexUIPlugin from 'phaser3-rex-plugins/templates/ui/ui-plugin.js';

declare module 'phaser' {
  interface Scene {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rexUI: RexUIPlugin;
  }
}
