import Phaser from 'phaser';
import { loadSave, saveSave } from '../save.js';
import { CAT_UNITS, MAX_UNIT_LEVEL, unitLevelBonus, unitLevelUpCost } from '../units.js';
import { drawRoundedButton, BUTTON_FILL, BUTTON_FILL_HOVER, ACCENT_STROKE } from '../ui.js';
import { chromaKeyWhite } from '../textures.js';

const FONT_FAMILY = '"Kosugi Maru", sans-serif';

export class TrainingScene extends Phaser.Scene {
  constructor() {
    super('TrainingScene');
  }

  preload() {
    this.load.image('dog1', '/assets/dog1.png');
    this.load.image('dog2', '/assets/dog2.png');
    this.load.image('dog3', '/assets/dog3.png');
    this.load.image('dog4', '/assets/dog4.png');
  }

  create() {
    const width = this.scale.width;
    const height = this.scale.height;
    this.save = loadSave();

    ['dog1', 'dog2', 'dog3', 'dog4'].forEach((key) => chromaKeyWhite(this, key));

    this.add
      .text(width / 2, 20, '🐶 とっくん', { fontFamily: FONT_FAMILY, fontSize: '30px', color: '#000' })
      .setOrigin(0.5, 0);

    this.powerText = this.add
      .text(width / 2, 62, `わんこパワー: ${this.save.power}`, { fontFamily: FONT_FAMILY, fontSize: '18px', color: '#333' })
      .setOrigin(0.5, 0);

    const keys = Object.keys(CAT_UNITS);
    const cardTop = 110;
    const cardH = 110;
    const cardW = Math.min(560, width - 60);
    const cardX = width / 2;

    keys.forEach((key, i) => {
      const data = CAT_UNITS[key];
      const cy = cardTop + i * (cardH + 16) + cardH / 2;
      const level = this.save.unitLevels[key] || 1;
      const isMax = level >= MAX_UNIT_LEVEL;
      const bonusPct = Math.round(unitLevelBonus(level) * 100);
      const cost = isMax ? null : unitLevelUpCost(key, level);
      const canAfford = !isMax && this.save.power >= cost;

      this.add.rectangle(cardX, cy, cardW, cardH, 0xfff6ec, 1).setStrokeStyle(2, 0xc98a54).setDepth(0);

      if (data.texture) {
        this.add.image(cardX - cardW / 2 + 55, cy, data.texture).setDisplaySize(80, 80).setDepth(1);
      }

      this.add
        .text(cardX - cardW / 2 + 110, cy - 28, `${data.name}  Lv.${level}${isMax ? '(MAX)' : ''}`, {
          fontFamily: FONT_FAMILY,
          fontSize: '18px',
          color: '#000',
        })
        .setDepth(1);
      this.add
        .text(cardX - cardW / 2 + 110, cy, `HP+${bonusPct}% / こうげき+${bonusPct}%`, {
          fontFamily: FONT_FAMILY,
          fontSize: '14px',
          color: '#666',
        })
        .setDepth(1);

      const btnW = 150;
      const btnX = cardX + cardW / 2 - btnW / 2 - 16;
      const btnLabel = isMax ? 'MAXレベル' : `パワー${cost} で強化`;
      const btn = drawRoundedButton(this, btnX, cy, btnW, 48, {
        fillColor: isMax || !canAfford ? 0xe6e0d4 : BUTTON_FILL,
        strokeColor: canAfford && !isMax ? ACCENT_STROKE : 0xc98a54,
      });
      this.add
        .text(btnX, cy, btnLabel, { fontFamily: FONT_FAMILY, fontSize: '14px', color: canAfford && !isMax ? '#000' : '#999' })
        .setOrigin(0.5)
        .setDepth(2);

      if (!isMax && canAfford) {
        btn.on('pointerdown', () => this.levelUp(key, cost));
        btn.on('pointerover', () => btn.setFillStyle(BUTTON_FILL_HOVER));
        btn.on('pointerout', () => btn.setFillStyle(BUTTON_FILL));
      }
    });

    // もどるボタン
    const backButton = drawRoundedButton(this, width / 2, height - 50, 200, 56);
    this.add
      .text(width / 2, height - 50, 'もどる', { fontFamily: FONT_FAMILY, fontSize: '20px', color: '#000' })
      .setDepth(2)
      .setOrigin(0.5);
    backButton.on('pointerdown', () => this.scene.start('StageSelectScene'));
    backButton.on('pointerover', () => backButton.setFillStyle(BUTTON_FILL_HOVER));
    backButton.on('pointerout', () => backButton.setFillStyle(BUTTON_FILL));
  }

  levelUp(key, cost) {
    if (this.save.power < cost) return;
    this.save.power -= cost;
    this.save.unitLevels[key] = (this.save.unitLevels[key] || 1) + 1;
    saveSave(this.save);
    this.scene.restart();
  }
}
