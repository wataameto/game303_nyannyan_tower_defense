import Phaser from 'phaser';
import { loadSave, saveSave } from '../save.js';
import { ACHIEVEMENTS, checkAchievements } from '../achievements.js';
import { drawRoundedButton, BUTTON_FILL, BUTTON_FILL_HOVER, ACCENT_STROKE } from '../ui.js';

const FONT_FAMILY = '"Kosugi Maru", sans-serif';

export class AchievementScene extends Phaser.Scene {
  constructor() {
    super('AchievementScene');
  }

  create() {
    const width = this.scale.width;
    const height = this.scale.height;
    const save = loadSave();
    // 過去のプレイ分も含めて画面を開いたタイミングで達成判定する(古いセーブの救済)
    if (checkAchievements(save).length > 0) saveSave(save);

    this.add
      .text(width / 2, 20, '🏆 じっせき', { fontFamily: FONT_FAMILY, fontSize: '30px', color: '#000' })
      .setOrigin(0.5, 0);

    const unlockedCount = ACHIEVEMENTS.filter((a) => save.achievements[a.id]).length;
    this.add
      .text(width / 2, 62, `たっせい: ${unlockedCount} / ${ACHIEVEMENTS.length}`, {
        fontFamily: FONT_FAMILY,
        fontSize: '18px',
        color: '#333',
      })
      .setOrigin(0.5, 0);

    const cardTop = 110;
    const cardH = 88;
    const cardW = Math.min(620, width - 60);
    const cardX = width / 2;

    ACHIEVEMENTS.forEach((a, i) => {
      const cy = cardTop + i * (cardH + 12) + cardH / 2;
      const unlocked = !!save.achievements[a.id];

      this.add
        .rectangle(cardX, cy, cardW, cardH, unlocked ? 0xfff2cc : 0xf1ede4, 1)
        .setStrokeStyle(2, unlocked ? ACCENT_STROKE : 0xbbb5a8)
        .setDepth(0);

      this.add
        .text(cardX - cardW / 2 + 24, cy, unlocked ? '🏆' : '🔒', { fontSize: '30px' })
        .setOrigin(0.5)
        .setDepth(1);
      this.add
        .text(cardX - cardW / 2 + 55, cy - 20, a.name, {
          fontFamily: FONT_FAMILY,
          fontSize: '18px',
          color: unlocked ? '#000' : '#888',
        })
        .setDepth(1);
      this.add
        .text(cardX - cardW / 2 + 55, cy + 6, a.desc, { fontFamily: FONT_FAMILY, fontSize: '13px', color: '#888' })
        .setDepth(1);
      this.add
        .text(cardX + cardW / 2 - 16, cy, `+${a.rewardPower} わんこパワー`, {
          fontFamily: FONT_FAMILY,
          fontSize: '14px',
          color: unlocked ? '#b8860b' : '#aaa',
        })
        .setOrigin(1, 0.5)
        .setDepth(1);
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
}
