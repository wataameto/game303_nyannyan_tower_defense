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
      .text(width / 2, 20, '山手線制覇 ステージ選択', { fontFamily: FONT_FAMILY, fontSize: '36px', color: '#000' })
      .setOrigin(0.5, 0);

    // そうびボタン(左上)
    const invButton = this.add
      .rectangle(100, 95, 170, 56, 0xffffff)
      .setStrokeStyle(2, 0x000000)
      .setInteractive();
    this.add
      .text(100, 95, '🎒 そうび', { fontFamily: FONT_FAMILY, fontSize: '22px', color: '#000' })
      .setOrigin(0.5);
    invButton.on('pointerdown', () => this.scene.start('InventoryScene'));
    invButton.on('pointerover', () => invButton.setFillStyle(0xeeeeee));
    invButton.on('pointerout', () => invButton.setFillStyle(0xffffff));

    // ちからゲージ(右上)
    const gauge = this.createGaugeBar(width - 160, 95, 240, 28);
    this.drawGaugeFill(gauge, save.power / POWER_VISUAL_CAP, 0xffcc33);
    this.add
      .text(width - 160, 95, `ちから: ${save.power}`, { fontFamily: FONT_FAMILY, fontSize: '20px', color: '#000' })
      .setOrigin(0.5)
      .setDepth(1);

    // 縦に細長い楕円状に30駅を配置(実際の山手線のループをイメージ)。品川(index 24)が最下部にくるよう回転
    const centerX = width / 2;
    const centerY = height / 2 + 40;
    const topMargin = 150;
    const bottomMargin = 30;
    const sideMargin = 50;
    const radiusY = Phaser.Math.Clamp((height - topMargin - bottomMargin) / 2, 100, 10000);
    const radiusX = Phaser.Math.Clamp(Math.min((width - sideMargin * 2) / 2, radiusY * 0.85), 80, 10000);
    const n = STATIONS.length;
    const shinagawaIndex = STATIONS.findIndex((s) => s.name === '品川');
    const minRadius = Math.min(radiusX, radiusY);
    // 上下の頂点付近は左右方向の実間隔(radiusX×角度)が一番詰まるので、それを基準に横幅の上限を決める
    const poleSpacingX = radiusX * ((2 * Math.PI) / n);
    const maxButtonHeight = 2 * minRadius * Math.sin(Math.PI / n) * 0.65;
    const buttonHeight = Phaser.Math.Clamp(maxButtonHeight, 34, 60);
    const buttonWidth = Phaser.Math.Clamp(Math.min(buttonHeight * 1.6, poleSpacingX * 0.85), 34, 90);

    STATIONS.forEach((station, i) => {
      // 実際の地理順(index増加)が地図上で反時計回りになるよう、角度は差分を反転させる
      const angle = ((shinagawaIndex - i) / n) * Math.PI * 2 + Math.PI / 2;
      const bx = centerX + radiusX * Math.cos(angle);
      const by = centerY + radiusY * Math.sin(angle);

      const rank = getStageDifficulty(i).rank;
      const clears = save.clears[String(i)] || 0;

      const bg = this.add
        .rectangle(bx, by, buttonWidth, buttonHeight, 0xffffff)
        .setStrokeStyle(2, 0x000000)
        .setInteractive();

      const nameFontSize = buttonHeight < 45 ? '16px' : '20px';
      this.add
        .text(bx, by - buttonHeight * 0.22, station.name, { fontFamily: FONT_FAMILY, fontSize: nameFontSize, color: '#000' })
        .setOrigin(0.5);

      const stars = Math.max(1, Math.round(((rank + 1) / 10) * 5));
      this.add
        .text(bx, by + buttonHeight * 0.28, '★'.repeat(stars), { fontFamily: FONT_FAMILY, fontSize: '11px', color: '#e08a00' })
        .setOrigin(0.5);

      if (clears > 0) {
        this.add
          .text(bx + buttonWidth / 2 - 2, by - buttonHeight / 2 + 2, `×${clears}`, {
            fontFamily: FONT_FAMILY,
            fontSize: '11px',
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
