import Phaser from 'phaser';
import { GameScene } from './scenes/GameScene.js';
import { StageSelectScene } from './scenes/StageSelectScene.js';
import { InventoryScene } from './scenes/InventoryScene.js';
import { TrainingScene } from './scenes/TrainingScene.js';
import { AchievementScene } from './scenes/AchievementScene.js';
import { SaveDataScene } from './scenes/SaveDataScene.js';

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: window.innerWidth,
  height: window.innerHeight,
  backgroundColor: '#87ceeb',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: { debug: false },
  },
  scene: [StageSelectScene, GameScene, InventoryScene, TrainingScene, AchievementScene, SaveDataScene],
};

new Phaser.Game(config);
