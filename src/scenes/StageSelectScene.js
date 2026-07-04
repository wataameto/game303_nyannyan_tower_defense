import Phaser from 'phaser';
import { STATIONS, getStageDifficulty } from '../stations.js';

const FONT_FAMILY = '"Kosugi Maru", sans-serif';

export class StageSelectScene extends Phaser.Scene {
  constructor() {
    super('StageSelectScene');
  }

  create() {
    const width = this.scale.width;
    const height = this.scale.height;

    this.add
      .text(width / 2, 30, '山手線制覇 ステージ選択', { fontFamily: FONT_FAMILY, fontSize: '34px', color: '#000' })
      .setOrigin(0.5, 0);

    const cols = width > height ? 6 : 3;
    const rows = Math.ceil(STATIONS.length / cols);

    const top = 110;
    const bottom = height - 30;
    const areaHeight = bottom - top;
    const cellW = Math.min(220, (width - 40) / cols);
    const cellH = Math.min(90, areaHeight / rows);
    const gridWidth = cellW * cols;
    const startX = (width - gridWidth) / 2 + cellW / 2;

    STATIONS.forEach((station, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const bx = startX + col * cellW;
      const by = top + cellH / 2 + row * cellH;

      const bg = this.add
        .rectangle(bx, by, cellW - 10, cellH - 10, 0xffffff)
        .setStrokeStyle(3, 0x000000)
        .setInteractive();

      const stars = Math.round(getStageDifficulty(i).enemyStatMultiplier * 2 - 2) + 1;
      this.add
        .text(bx, by - 14, `${i + 1}. ${station.name}`, {
          fontFamily: FONT_FAMILY,
          fontSize: cellW < 150 ? '13px' : '16px',
          color: '#000',
        })
        .setOrigin(0.5);
      this.add
        .text(bx, by + 14, '★'.repeat(Math.max(1, Math.min(5, stars))), {
          fontFamily: FONT_FAMILY,
          fontSize: '12px',
          color: '#e08a00',
        })
        .setOrigin(0.5);

      bg.on('pointerdown', () => this.scene.start('GameScene', { stationIndex: i }));
      bg.on('pointerover', () => bg.setFillStyle(0xeeeeee));
      bg.on('pointerout', () => bg.setFillStyle(0xffffff));
    });
  }
}
