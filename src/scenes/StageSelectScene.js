import Phaser from 'phaser';
import { STATIONS, getStageDifficulty } from '../stations.js';
import { loadSave } from '../save.js';
import { drawRoundedButton, BUTTON_FILL, BUTTON_FILL_HOVER, BUTTON_STROKE, ACCENT_STROKE } from '../ui.js';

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
    const invButton = drawRoundedButton(this, 100, 95, 170, 56);
    this.add
      .text(100, 95, '🎒 そうび', { fontFamily: FONT_FAMILY, fontSize: '22px', color: '#000' })
      .setDepth(1)
      .setOrigin(0.5);
    invButton.on('pointerdown', () => this.scene.start('InventoryScene'));
    invButton.on('pointerover', () => invButton.setFillStyle(BUTTON_FILL_HOVER));
    invButton.on('pointerout', () => invButton.setFillStyle(BUTTON_FILL));

    // とっくんボタン(そうびの下)
    const trainButton = drawRoundedButton(this, 100, 160, 170, 56);
    this.add
      .text(100, 160, '🐶 とっくん', { fontFamily: FONT_FAMILY, fontSize: '22px', color: '#000' })
      .setDepth(1)
      .setOrigin(0.5);
    trainButton.on('pointerdown', () => this.scene.start('TrainingScene'));
    trainButton.on('pointerover', () => trainButton.setFillStyle(BUTTON_FILL_HOVER));
    trainButton.on('pointerout', () => trainButton.setFillStyle(BUTTON_FILL));

    // じっせきボタン(とっくんの下)
    const achieveButton = drawRoundedButton(this, 100, 225, 170, 56);
    this.add
      .text(100, 225, '🏆 じっせき', { fontFamily: FONT_FAMILY, fontSize: '22px', color: '#000' })
      .setDepth(1)
      .setOrigin(0.5);
    achieveButton.on('pointerdown', () => this.scene.start('AchievementScene'));
    achieveButton.on('pointerover', () => achieveButton.setFillStyle(BUTTON_FILL_HOVER));
    achieveButton.on('pointerout', () => achieveButton.setFillStyle(BUTTON_FILL));

    // セーブデータ管理ボタン(じっせきの下)
    const saveButton = drawRoundedButton(this, 100, 290, 170, 56);
    this.add
      .text(100, 290, '💾 データ', { fontFamily: FONT_FAMILY, fontSize: '22px', color: '#000' })
      .setDepth(1)
      .setOrigin(0.5);
    saveButton.on('pointerdown', () => this.scene.start('SaveDataScene'));
    saveButton.on('pointerover', () => saveButton.setFillStyle(BUTTON_FILL_HOVER));
    saveButton.on('pointerout', () => saveButton.setFillStyle(BUTTON_FILL));

    // わんこパワーゲージ(右上)
    const gauge = this.createGaugeBar(width - 160, 95, 240, 28);
    this.drawGaugeFill(gauge, save.power / POWER_VISUAL_CAP, 0xffcc33);
    this.add
      .text(width - 160, 95, `わんこパワー: ${save.power}`, { fontFamily: FONT_FAMILY, fontSize: '18px', color: '#000' })
      .setOrigin(0.5)
      .setDepth(1);

    // 角丸長方形の輪っかに30駅を配置(実際の山手線のループをイメージ)。
    // 上の辺:巣鴨・駒込・田端の3駅、下の辺:大崎・品川・高輪ゲートウェイの3駅が横並びで、
    // 駒込・品川はそれぞれ左右両方のまっすぐ区間に1/3だけ重なる形でつなぐ。
    // 右まっすぐ:田端⇄高輪ゲートウェイ(西日暮里・日暮里・鶯谷・上野・御徒町・秋葉原・神田・東京・有楽町・新橋・浜松町・田町を経由)、
    // 左まっすぐ:巣鴨⇄大崎(大塚・池袋・目白・高田馬場・新大久保・新宿・代々木・原宿・渋谷・恵比寿・目黒・五反田を経由)。
    const centerX = width / 2;
    const centerY = height / 2 + 40;
    const topMargin = 150;
    const bottomMargin = 30;
    const sideMargin = 50;
    const n = STATIONS.length;
    const findStationIndex = (name) => STATIONS.findIndex((s) => s.name === name);

    const ASPECT = 6.0; // ボタンの横長比率(幅/高さ)。
    // まっすぐ区間(14駅・間隔13個)の駅間隔を「ボタン高さ×この倍率」に固定し、隙間を詰める。
    const TIGHT_FACTOR = 1.12;
    const STRAIGHT_GAPS = 13;
    // 上下の辺は隣同士(駒込⇄田端・駒込⇄巣鴨・品川⇄高輪ゲートウェイ・品川⇄大崎)をX方向に1/3だけ重ねる。
    const OVERLAP_FRACTION = 1 / 3;

    // ボタン高さhを与えると、駒込・品川はX方向だけ両隣の列に1/3重ね(Y方向はさらに外側に離す)、
    // 左右のまっすぐ区間はh基準でタイトになるように配置する
    const Y_GAP_RATIO = 1.05; // 駒込・品川をまっすぐ区間の端からY方向に離す量(ボタン高さ基準)
    const buildPoints = (h) => {
      const buttonWidth = h * ASPECT;
      const radiusX = buttonWidth * (1 - OVERLAP_FRACTION);
      const radiusY = (h * TIGHT_FACTOR * STRAIGHT_GAPS) / 2;
      const yGap = h * Y_GAP_RATIO;
      const pts = new Array(n);
      const idx = (name) => findStationIndex(name);

      pts[idx('巣鴨')] = { x: centerX - radiusX, y: centerY - radiusY };
      pts[idx('駒込')] = { x: centerX, y: centerY - radiusY - yGap };
      pts[idx('田端')] = { x: centerX + radiusX, y: centerY - radiusY };
      pts[idx('大崎')] = { x: centerX - radiusX, y: centerY + radiusY };
      pts[idx('品川')] = { x: centerX, y: centerY + radiusY + yGap };
      pts[idx('高輪ゲートウェイ')] = { x: centerX + radiusX, y: centerY + radiusY };

      const fillStraight = (fromName, toName, x) => {
        const fromIdx = idx(fromName);
        const toIdx = idx(toName);
        const y0 = pts[fromIdx].y;
        const y1 = pts[toIdx].y;
        const interior = [];
        for (let i = (fromIdx + 1) % n; i !== toIdx; i = (i + 1) % n) interior.push(i);
        interior.forEach((stationIdx, i) => {
          const t = (i + 1) / (interior.length + 1);
          pts[stationIdx] = { x: centerX + x, y: y0 + (y1 - y0) * t };
        });
      };
      fillStraight('高輪ゲートウェイ', '田端', radiusX);
      fillStraight('巣鴨', '大崎', -radiusX);

      return pts;
    };

    // 上下の辺で意図的に1/3重ねているペアは重なり判定から除外する
    const intentionalOverlapPairs = new Set(
      [
        ['品川', '高輪ゲートウェイ'],
        ['品川', '大崎'],
        ['駒込', '田端'],
        ['駒込', '巣鴨'],
      ].map(([a, b]) => [findStationIndex(a), findStationIndex(b)].sort((x, y) => x - y).join(','))
    );

    // 「高さh・幅h*ASPECT」のボタンを全駅に置いたとき重なりが出ないかを判定
    const countOverlaps = (h) => {
      const w = h * ASPECT;
      const pts = buildPoints(h);
      let overlaps = 0;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          if (intentionalOverlapPairs.has(`${i},${j}`)) continue;
          const dx = Math.abs(pts[i].x - pts[j].x);
          const dy = Math.abs(pts[i].y - pts[j].y);
          if (w - dx > 0 && h - dy > 0) overlaps++;
        }
      }
      return overlaps;
    };

    // 二分探索で「重ならない最大の高さ」を求め、安全マージンとして少しだけ控える
    // (radiusXが画面幅に、radiusYが画面高さに収まる範囲にも収める)
    const hMaxByWidth = (width / 2 - sideMargin) / (ASPECT * (1 - OVERLAP_FRACTION));
    const hMaxByHeight = (height - topMargin - bottomMargin) / 2 / ((TIGHT_FACTOR * STRAIGHT_GAPS) / 2 + Y_GAP_RATIO);
    let lo = 10;
    let hi = Math.min(200, hMaxByWidth, hMaxByHeight);
    for (let iter = 0; iter < 30; iter++) {
      const mid = (lo + hi) / 2;
      if (countOverlaps(mid) === 0) lo = mid;
      else hi = mid;
    }
    const buttonHeight = Phaser.Math.Clamp(lo * 0.96, 20, 200);
    const buttonWidth = buttonHeight * ASPECT;
    const points = buildPoints(buttonHeight);

    // 山手線らしい路線カラーの線で駅を結ぶ(ボタンの背後に描画)
    const ROUTE_COLOR = 0x9acd32;
    const routeLine = this.add.graphics();
    routeLine.lineStyle(6, ROUTE_COLOR, 1);
    routeLine.beginPath();
    points.forEach((p, i) => (i === 0 ? routeLine.moveTo(p.x, p.y) : routeLine.lineTo(p.x, p.y)));
    routeLine.closePath();
    routeLine.strokePath();

    // 頂点駅(品川・駒込)は起点/終点として少し目立たせる
    const terminalNames = ['品川', '駒込'];

    STATIONS.forEach((station, i) => {
      const { x: bx, y: by } = points[i];

      const rank = getStageDifficulty(i).rank;
      const clears = save.clears[String(i)] || 0;
      const isTerminal = terminalNames.includes(station.name);
      const baseColor = clears > 0 ? 0xeaf6df : BUTTON_FILL;
      const hoverColor = clears > 0 ? 0xdcf0c8 : BUTTON_FILL_HOVER;

      const bg = drawRoundedButton(this, bx, by, buttonWidth, buttonHeight, {
        fillColor: baseColor,
        strokeColor: isTerminal ? ACCENT_STROKE : BUTTON_STROKE,
        strokeWidth: isTerminal ? 4 : 2,
      });

      const nameFontSize = buttonHeight < 45 ? '16px' : '20px';
      const nameText = this.add
        .text(bx - 8, by, station.name, { fontFamily: FONT_FAMILY, fontSize: nameFontSize, color: '#000' })
        .setDepth(2)
        .setOrigin(1, 0.5);
      // 「高輪ゲートウェイ」のような長い駅名が左半分からはみ出さないよう縮小する
      const maxNameWidth = buttonWidth * 0.5 - 16;
      if (nameText.width > maxNameWidth) {
        nameText.setScale(maxNameWidth / nameText.width);
      }

      const stars = rank + 1; // rankは0〜7の8段階なので、そのまま★1〜8に対応させる
      // 6個以上は★を並べず「⭐N」のようにまとめて表示する
      const starDisplay = stars >= 6 ? `⭐${stars}` : '★'.repeat(stars);
      this.add
        .text(bx + 8, by, starDisplay, { fontFamily: FONT_FAMILY, fontSize: '14px', color: '#e08a00' })
        .setDepth(2)
        .setOrigin(0, 0.5);

      if (clears > 0) {
        this.add
          .text(bx + buttonWidth / 2 - 2, by - buttonHeight / 2 + 2, `×${clears}`, {
            fontFamily: FONT_FAMILY,
            fontSize: '18px',
            color: '#006600',
            fontStyle: 'bold',
          })
          .setDepth(2)
          .setOrigin(1, 0);
      }

      bg.on('pointerdown', () => this.scene.start('GameScene', { stationIndex: i }));
      bg.on('pointerover', () => bg.setFillStyle(hoverColor));
      bg.on('pointerout', () => bg.setFillStyle(baseColor));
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
