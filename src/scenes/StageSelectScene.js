import Phaser from 'phaser';
import { STATIONS, getStageDifficulty } from '../stations.js';
import { loadSave } from '../save.js';

const FONT_FAMILY = '"Kosugi Maru", sans-serif';
const POWER_VISUAL_CAP = 500;

export class StageSelectScene extends Phaser.Scene {
  constructor() {
    super('StageSelectScene');
  }

  create() {
    const width = this.scale.width;
    const height = this.scale.height;
    const save = loadSave();

    this.add
      .text(width / 2, 20, '山手線制覇 ステージ選択', { fontFamily: FONT_FAMILY, fontSize: '30px', color: '#000' })
      .setOrigin(0.5, 0);

    // そうびボタン(左上)
    const invButton = this.add
      .rectangle(90, 90, 150, 50, 0xffffff)
      .setStrokeStyle(2, 0x000000)
      .setInteractive();
    this.add
      .text(90, 90, '🎒 そうび', { fontFamily: FONT_FAMILY, fontSize: '18px', color: '#000' })
      .setOrigin(0.5);
    invButton.on('pointerdown', () => this.scene.start('InventoryScene'));
    invButton.on('pointerover', () => invButton.setFillStyle(0xeeeeee));
    invButton.on('pointerout', () => invButton.setFillStyle(0xffffff));

    // ちからゲージ(右上)
    const gauge = this.createGaugeBar(width - 150, 90, 220, 24);
    this.drawGaugeFill(gauge, save.power / POWER_VISUAL_CAP, 0xffcc33);
    this.add
      .text(width - 150, 90, `ちから: ${save.power}`, { fontFamily: FONT_FAMILY, fontSize: '16px', color: '#000' })
      .setOrigin(0.5)
      .setDepth(1);

    // 円形に30駅を配置(実際の山手線のループをイメージ)
    const centerX = width / 2;
    const centerY = height / 2 + 30;
    const radius = Math.min(width, height) * 0.36;
    const n = STATIONS.length;
    const maxButtonSize = 2 * radius * Math.sin(Math.PI / n) * 0.85;
    const buttonSize = Phaser.Math.Clamp(maxButtonSize, 30, 66);

    STATIONS.forEach((station, i) => {
      const angle = (i / n) * Math.PI * 2 - Math.PI / 2;
      const bx = centerX + radius * Math.cos(angle);
      const by = centerY + radius * Math.sin(angle);

      const rank = getStageDifficulty(i).rank;
      const clears = save.clears[String(i)] || 0;

      const bg = this.add
        .rectangle(bx, by, buttonSize, buttonSize, 0xffffff)
        .setStrokeStyle(2, 0x000000)
        .setInteractive();

      const nameFontSize = buttonSize < 45 ? '9px' : '12px';
      this.add
        .text(bx, by - buttonSize * 0.22, station.name, { fontFamily: FONT_FAMILY, fontSize: nameFontSize, color: '#000' })
        .setOrigin(0.5);

      const stars = Math.max(1, Math.round(((rank + 1) / 10) * 5));
      this.add
        .text(bx, by + buttonSize * 0.22, '★'.repeat(stars), { fontFamily: FONT_FAMILY, fontSize: '8px', color: '#e08a00' })
        .setOrigin(0.5);

      if (clears > 0) {
        this.add
          .text(bx + buttonSize / 2 - 2, by - buttonSize / 2 + 2, `×${clears}`, {
            fontFamily: FONT_FAMILY,
            fontSize: '9px',
            color: '#006600',
          })
          .setOrigin(1, 0);
      }

      bg.on('pointerdown', () => this.scene.start('GameScene', { stationIndex: i }));
      bg.on('pointerover', () => bg.setFillStyle(0xeeeeee));
      bg.on('pointerout', () => bg.setFillStyle(0xffffff));
    });
  }

  createGaugeBar(x, y, width, height) {
    const bg = this.add.graphics();
    bg.fillStyle(0xffffff, 1);
    bg.fillRoundedRect(-width / 2 - 3, -height / 2 - 3, width + 6, height + 6, 8);
    bg.lineStyle(3, 0xff9ec9, 1);
    bg.strokeRoundedRect(-width / 2 - 3, -height / 2 - 3, width + 6, height + 6, 8);
    bg.fillStyle(0xf3f3f3, 1);
    bg.fillRoundedRect(-width / 2, -height / 2, width, height, 6);
    bg.setPosition(x, y);
    const fill = this.add.graphics();
    fill.setPosition(x, y);
    return { bg, fill, width, height };
  }

  drawGaugeFill(gauge, ratio, color) {
    const w = gauge.width;
    const h = gauge.height;
    const fillWidth = Math.max(w * Phaser.Math.Clamp(ratio, 0, 1), 0);
    gauge.fill.clear();
    if (fillWidth > 0) {
      gauge.fill.fillStyle(color, 1);
      gauge.fill.fillRoundedRect(-w / 2, -h / 2, fillWidth, h, 6);
    }
  }
}
