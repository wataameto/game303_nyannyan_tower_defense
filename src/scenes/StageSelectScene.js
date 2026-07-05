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

    // わんこパワーゲージ(右上)
    const gauge = this.createGaugeBar(width - 160, 95, 240, 28);
    this.drawGaugeFill(gauge, save.power / POWER_VISUAL_CAP, 0xffcc33);
    this.add
      .text(width - 160, 95, `わんこパワー: ${save.power}`, { fontFamily: FONT_FAMILY, fontSize: '18px', color: '#000' })
      .setOrigin(0.5)
      .setDepth(1);

    // 6角形状に30駅を配置(実際の山手線のループをイメージ)。品川を下の頂点、駒込を上の頂点にし、
    // 品川⇄田町(下のとんがり、高輪ゲートウェイを経由)、
    // 田町⇄西日暮里(右まっすぐ、浜松町・新橋・有楽町・東京・神田・秋葉原・御徒町・上野・鶯谷・日暮里を経由)、
    // 西日暮里⇄駒込(上のとんがり、田端を経由)、
    // 駒込⇄大塚(上のとんがり、巣鴨を経由)、
    // 大塚⇄五反田(左まっすぐ、池袋・目白・高田馬場・新大久保・新宿・代々木・原宿・渋谷・恵比寿・目黒を経由)、
    // 五反田⇄品川(下のとんがり、大崎を経由)、の6区間で一周する。
    const centerX = width / 2;
    const centerY = height / 2 + 40;
    const topMargin = 150;
    const bottomMargin = 30;
    const sideMargin = 50;
    const radiusY = Phaser.Math.Clamp((height - topMargin - bottomMargin) / 2, 100, 10000);
    const n = STATIONS.length;
    const findStationIndex = (name) => STATIONS.findIndex((s) => s.name === name);

    const ASPECT = 6.0; // ボタンの横長比率(幅/高さ)。以前の2倍。
    // まっすぐ区間(12駅・間隔11個)の駅間隔を「ボタン高さ×この倍率」に固定し、隙間を詰める。
    const TIGHT_FACTOR = 1.12;
    const STRAIGHT_GAPS = 11;
    // 斜め区間(品川⇄田町等)は隣同士をX方向に1/3ほど重ね、Y方向は少しだけ隙間をあけて隣接させる。
    const OVERLAP_FRACTION = 1 / 3;
    const GAP_Y_RATIO = 1.15;
    const DIAGONAL_STEPS = 2; // 頂点(品川・駒込)から肩(直線区間の始点)までの駅数分の段差

    // ボタン高さhを与えると、斜め区間はX方向1/3重ね・Y方向は少し隙間で隣接、
    // まっすぐ区間はh基準でタイトになるように頂点を配置する
    const buildPoints = (h) => {
      const buttonWidth = h * ASPECT;
      const radiusX = buttonWidth * (1 - OVERLAP_FRACTION) * DIAGONAL_STEPS;
      const shoulderY = radiusY - h * GAP_Y_RATIO * DIAGONAL_STEPS;
      const vertexDefs = [
        { name: '品川', pos: { x: 0, y: radiusY } },
        { name: '田町', pos: { x: radiusX, y: shoulderY } },
        { name: '西日暮里', pos: { x: radiusX, y: -shoulderY } },
        { name: '駒込', pos: { x: 0, y: -radiusY } },
        { name: '大塚', pos: { x: -radiusX, y: -shoulderY } },
        { name: '五反田', pos: { x: -radiusX, y: shoulderY } },
      ];
      const vertexIndices = vertexDefs.map((v) => findStationIndex(v.name));
      const pts = new Array(n);
      vertexDefs.forEach((seg, k) => {
        const startIdx = vertexIndices[k];
        const endIdx = vertexIndices[(k + 1) % vertexDefs.length];
        const startPos = seg.pos;
        const endPos = vertexDefs[(k + 1) % vertexDefs.length].pos;
        pts[startIdx] = { x: centerX + startPos.x, y: centerY + startPos.y };
        const interior = [];
        for (let i = (startIdx + 1) % n; i !== endIdx; i = (i + 1) % n) interior.push(i);
        interior.forEach((stationIdx, i) => {
          const t = (i + 1) / (interior.length + 1);
          pts[stationIdx] = {
            x: centerX + startPos.x + (endPos.x - startPos.x) * t,
            y: centerY + startPos.y + (endPos.y - startPos.y) * t,
          };
        });
      });
      return pts;
    };

    // 「高さh・幅h*ASPECT」のボタンを全駅に置いたとき重なりが出ないかを判定
    const countOverlaps = (h) => {
      const w = h * ASPECT;
      const pts = buildPoints(h);
      let overlaps = 0;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const dx = Math.abs(pts[i].x - pts[j].x);
          const dy = Math.abs(pts[i].y - pts[j].y);
          if (w - dx > 0 && h - dy > 0) overlaps++;
        }
      }
      return overlaps;
    };

    // 二分探索で「重ならない最大の高さ」を求め、安全マージンとして少しだけ控える
    // (斜め区間のradiusXが画面幅に収まる範囲、shoulderYが正の範囲にも収める)
    const hMaxByWidth = (width / 2 - sideMargin) / (ASPECT * (1 - OVERLAP_FRACTION) * DIAGONAL_STEPS);
    const hMaxByHeight = (radiusY - 10) / (GAP_Y_RATIO * DIAGONAL_STEPS);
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
