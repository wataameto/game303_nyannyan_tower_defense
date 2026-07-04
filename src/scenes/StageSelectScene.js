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

    // 角丸長方形(スーパー楕円)状に30駅を配置(実際の山手線のループをイメージ)。品川(index 24)が最下部にくるよう回転
    const centerX = width / 2;
    const centerY = height / 2 + 40;
    const topMargin = 150;
    const bottomMargin = 30;
    const sideMargin = 50;
    const radiusY = Phaser.Math.Clamp((height - topMargin - bottomMargin) / 2, 100, 10000);
    const radiusX = Phaser.Math.Clamp(Math.min((width - sideMargin * 2) / 2, radiusY * 0.9), 80, 10000);
    const n = STATIONS.length;
    const shinagawaIndex = STATIONS.findIndex((s) => s.name === '品川');
    // 角の丸みの半径。小さいほど上下の直線部分が短く、左右の直線部分が長い「角丸長方形」になる。
    // 六角形(頂点を尖らせる)も試したが、尖った頂点の両側で駅同士がかえって接近してしまい、
    // 実測で安全に取れる最大サイズが角丸長方形より小さくなったため不採用。角丸みは実測で
    // 一番間隔を稼げた0.07に設定。
    const cornerRadius = Math.min(radiusX, radiusY) * 0.07;

    // 角丸長方形の符号付き距離関数(SDF)。0が輪郭線。
    const sdRoundedRect = (x, y) => {
      const qx = Math.abs(x) - (radiusX - cornerRadius);
      const qy = Math.abs(y) - (radiusY - cornerRadius);
      const outX = Math.max(qx, 0);
      const outY = Math.max(qy, 0);
      return Math.sqrt(outX * outX + outY * outY) + Math.min(Math.max(qx, qy), 0) - cornerRadius;
    };

    // 角度θ方向の光線が輪郭線と交わる点を二分探索で求める
    const curvePoint = (angle) => {
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      let lo = 0;
      let hi = Math.max(radiusX, radiusY) * 1.5;
      for (let k = 0; k < 40; k++) {
        const mid = (lo + hi) / 2;
        if (sdRoundedRect(mid * dx, mid * dy) < 0) lo = mid;
        else hi = mid;
      }
      const t = (lo + hi) / 2;
      return { x: t * dx, y: t * dy };
    };

    // 角度を細かく刻んで実際の弧長(道のり)の累積テーブルを作る。
    // 単純に角度を等分するだけだと、角丸長方形の直線部分と角の部分で
    // 駅同士の間隔が大きくばらついてしまうため、弧長ベースで等間隔に並べる。
    const SAMPLES = 3600;
    const sampleAngles = [];
    const samplePoints = [];
    const cumLength = [0];
    for (let k = 0; k <= SAMPLES; k++) {
      const a = (k / SAMPLES) * Math.PI * 2;
      sampleAngles.push(a);
      samplePoints.push(curvePoint(a));
      if (k > 0) {
        const dx = samplePoints[k].x - samplePoints[k - 1].x;
        const dy = samplePoints[k].y - samplePoints[k - 1].y;
        cumLength.push(cumLength[k - 1] + Math.sqrt(dx * dx + dy * dy));
      }
    }
    const totalLength = cumLength[SAMPLES];

    const angleAtArcLength = (s) => {
      s = ((s % totalLength) + totalLength) % totalLength;
      let lo = 0;
      let hi = SAMPLES;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (cumLength[mid] < s) lo = mid + 1;
        else hi = mid;
      }
      const idx = Math.max(1, lo);
      const s0 = cumLength[idx - 1];
      const s1 = cumLength[idx];
      const t = s1 > s0 ? (s - s0) / (s1 - s0) : 0;
      return sampleAngles[idx - 1] + t * (sampleAngles[idx] - sampleAngles[idx - 1]);
    };

    const refArcLength = cumLength[SAMPLES / 4]; // angle = π/2(品川を最下部に)

    const pointAt = (i) => {
      const s = refArcLength - ((i - shinagawaIndex) / n) * totalLength;
      const angle = angleAtArcLength(s);
      const p = curvePoint(angle);
      return { x: centerX + p.x, y: centerY + p.y };
    };

    const points = STATIONS.map((_, i) => pointAt(i));

    // 「高さh・幅h*ASPECT」のボタンを全駅に置いたとき重なりが出ないかを判定
    const ASPECT = 2.0; // 横長の比率(幅/高さ)
    const countOverlaps = (h) => {
      const w = h * ASPECT;
      let overlaps = 0;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const dx = Math.abs(points[i].x - points[j].x);
          const dy = Math.abs(points[i].y - points[j].y);
          if (w - dx > 0 && h - dy > 0) overlaps++;
        }
      }
      return overlaps;
    };

    // 二分探索で「重ならない最大の高さ」を求め、安全マージンとして少しだけ控える
    let lo = 10;
    let hi = 200;
    for (let iter = 0; iter < 30; iter++) {
      const mid = (lo + hi) / 2;
      if (countOverlaps(mid) === 0) lo = mid;
      else hi = mid;
    }
    const buttonHeight = Phaser.Math.Clamp(lo * 0.96, 20, 200);
    const buttonWidth = buttonHeight * ASPECT;

    STATIONS.forEach((station, i) => {
      const { x: bx, y: by } = points[i];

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
