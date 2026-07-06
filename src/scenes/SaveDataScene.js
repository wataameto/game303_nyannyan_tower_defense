import Phaser from 'phaser';
import { SLOT_COUNT, getActiveSlot, setActiveSlot, loadSlot, deleteSlot, exportSlot, importToSlot } from '../save.js';
import { STATIONS } from '../stations.js';
import { ACHIEVEMENTS } from '../achievements.js';
import { drawRoundedButton, BUTTON_FILL, BUTTON_FILL_HOVER, ACCENT_STROKE } from '../ui.js';

const FONT_FAMILY = '"Kosugi Maru", sans-serif';

export class SaveDataScene extends Phaser.Scene {
  constructor() {
    super('SaveDataScene');
  }

  create() {
    const width = this.scale.width;
    const height = this.scale.height;
    const activeSlot = getActiveSlot();

    this.add
      .text(width / 2, 20, '💾 セーブデータ', { fontFamily: FONT_FAMILY, fontSize: '30px', color: '#000' })
      .setOrigin(0.5, 0);
    this.add
      .text(width / 2, 62, 'スロットをクリックで切りかえ(オートセーブ)', { fontFamily: FONT_FAMILY, fontSize: '16px', color: '#333' })
      .setOrigin(0.5, 0);

    const cardTop = 110;
    const cardH = 130;
    const cardW = Math.min(640, width - 60);
    const cardX = width / 2;

    for (let i = 0; i < SLOT_COUNT; i++) {
      const cy = cardTop + i * (cardH + 14) + cardH / 2;
      const save = loadSlot(i);
      const isActive = i === activeSlot;

      const card = this.add
        .rectangle(cardX, cy, cardW, cardH, isActive ? 0xfff2cc : 0xfff6ec, 1)
        .setStrokeStyle(isActive ? 4 : 2, isActive ? ACCENT_STROKE : 0xc98a54)
        .setInteractive({ useHandCursor: true });
      card.on('pointerdown', () => {
        if (i !== getActiveSlot()) {
          setActiveSlot(i);
          this.scene.restart();
        }
      });

      this.add
        .text(cardX - cardW / 2 + 20, cy - cardH / 2 + 16, `スロット${i + 1}${isActive ? '  ✅ つかってる' : ''}`, {
          fontFamily: FONT_FAMILY,
          fontSize: '18px',
          color: '#000',
        })
        .setDepth(1);

      let summary;
      if (save) {
        const clearCount = STATIONS.filter((s, idx) => (save.clears[String(idx)] || 0) > 0).length;
        const achieveCount = ACHIEVEMENTS.filter((a) => save.achievements[a.id]).length;
        summary = `クリア ${clearCount}/${STATIONS.length}駅   わんこパワー ${save.power}   資金上限 ¥${save.moneyCap}   じっせき ${achieveCount}/${ACHIEVEMENTS.length}`;
      } else {
        summary = 'データなし';
      }
      this.add
        .text(cardX - cardW / 2 + 20, cy - 6, summary, { fontFamily: FONT_FAMILY, fontSize: '13px', color: save ? '#555' : '#999' })
        .setDepth(1);

      // スロット操作ボタン(エクスポート/インポート/初期化)
      const btnY = cy + cardH / 2 - 26;
      const btnW = 130;
      const btnDefs = [
        { label: 'エクスポート', onClick: () => this.exportSlotToClipboard(i) },
        { label: 'インポート', onClick: () => this.importSlotFromPrompt(i) },
      ];
      btnDefs.forEach((def, bi) => {
        const bx = cardX - cardW / 2 + btnW / 2 + 16 + bi * (btnW + 10);
        const btn = drawRoundedButton(this, bx, btnY, btnW, 34, { depth: 1 });
        this.add
          .text(bx, btnY, def.label, { fontFamily: FONT_FAMILY, fontSize: '13px', color: '#000' })
          .setOrigin(0.5)
          .setDepth(3);
        btn.on('pointerdown', def.onClick);
        btn.on('pointerover', () => btn.setFillStyle(BUTTON_FILL_HOVER));
        btn.on('pointerout', () => btn.setFillStyle(BUTTON_FILL));
      });

      // 初期化は誤操作防止の2段階(3秒以内にもう一度クリックで実行)
      const initX = cardX - cardW / 2 + btnW / 2 + 16 + 2 * (btnW + 10);
      const initBtn = drawRoundedButton(this, initX, btnY, btnW, 34, { depth: 1, strokeColor: 0xcc4444 });
      const initText = this.add
        .text(initX, btnY, '初期化', { fontFamily: FONT_FAMILY, fontSize: '13px', color: '#cc0000' })
        .setOrigin(0.5)
        .setDepth(3);
      let confirming = false;
      let confirmTimer = null;
      initBtn.on('pointerdown', () => {
        if (!confirming) {
          confirming = true;
          initText.setText('ほんとに消す?');
          confirmTimer = this.time.delayedCall(3000, () => {
            confirming = false;
            initText.setText('初期化');
          });
        } else {
          if (confirmTimer) confirmTimer.remove();
          deleteSlot(i);
          this.scene.restart();
        }
      });
      initBtn.on('pointerover', () => initBtn.setFillStyle(BUTTON_FILL_HOVER));
      initBtn.on('pointerout', () => initBtn.setFillStyle(BUTTON_FILL));
    }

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

  // 画面下に少しだけ出て消えるお知らせ
  toast(message) {
    const width = this.scale.width;
    const height = this.scale.height;
    const text = this.add
      .text(width / 2, height - 110, message, {
        fontFamily: FONT_FAMILY,
        fontSize: '16px',
        color: '#fff',
        backgroundColor: '#555',
        padding: { x: 14, y: 8 },
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.tweens.add({
      targets: text,
      alpha: 0,
      delay: 1600,
      duration: 400,
      onComplete: () => text.destroy(),
    });
  }

  exportSlotToClipboard(index) {
    const json = exportSlot(index);
    if (!json) {
      this.toast('このスロットにはデータがありません');
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(json)
        .then(() => this.toast('クリップボードにコピーしました!'))
        .catch(() => window.prompt('このテキストをコピーしてね', json));
    } else {
      window.prompt('このテキストをコピーしてね', json);
    }
  }

  importSlotFromPrompt(index) {
    const text = window.prompt('セーブデータ(エクスポートした文字列)を貼り付けてね');
    if (!text) return;
    try {
      importToSlot(index, text.trim());
      this.toast('インポートしました!');
      this.time.delayedCall(600, () => this.scene.restart());
    } catch (e) {
      this.toast('読み込めなかった…データを確認してね');
    }
  }
}
