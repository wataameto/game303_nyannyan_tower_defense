import Phaser from 'phaser';
import { loadSave, saveSave } from '../save.js';
import { getItemById, RARITY_COLOR, makeInstanceId } from '../items.js';
import { drawRoundedButton, BUTTON_FILL, BUTTON_FILL_HOVER, ACCENT_STROKE } from '../ui.js';

const FONT_FAMILY = '"Kosugi Maru", sans-serif';

export class InventoryScene extends Phaser.Scene {
  constructor() {
    super('InventoryScene');
  }

  create() {
    const width = this.scale.width;
    const height = this.scale.height;
    this.save = loadSave();

    this.add
      .text(width / 2, 20, 'そうび', { fontFamily: FONT_FAMILY, fontSize: '30px', color: '#000' })
      .setOrigin(0.5, 0);

    // 装備スロット3枠
    const slotY = 110;
    const slotSpacing = 180;
    const slotStartX = width / 2 - slotSpacing;
    for (let slot = 0; slot < 3; slot++) {
      const sx = slotStartX + slot * slotSpacing;
      const instanceId = this.save.equipped[slot];
      const entry = instanceId ? this.save.inventory.find((e) => e.instanceId === instanceId) : null;
      const item = entry ? getItemById(entry.itemId) : null;

      const strokeColor = item ? RARITY_COLOR[item.rarity] : 0xc98a54;
      const bg = drawRoundedButton(this, sx, slotY, 160, 80, { strokeColor, strokeWidth: 3 });
      this.add
        .text(sx, slotY, item ? item.name : '空き', { fontFamily: FONT_FAMILY, fontSize: '14px', color: '#000' })
        .setDepth(2)
        .setOrigin(0.5);

      bg.on('pointerdown', () => {
        if (item) this.unequipSlot(slot);
      });
      bg.on('pointerover', () => bg.setFillStyle(BUTTON_FILL_HOVER));
      bg.on('pointerout', () => bg.setFillStyle(BUTTON_FILL));
    }

    // ごうせい: 装備していない同じそうびが2個以上あれば1ランク上に合成できる
    let nextY = 170;
    const unequippedCounts = {};
    for (const entry of this.save.inventory) {
      if (this.save.equipped.includes(entry.instanceId)) continue;
      unequippedCounts[entry.itemId] = (unequippedCounts[entry.itemId] || 0) + 1;
    }
    const mergeCandidates = Object.keys(unequippedCounts).filter((itemId) => {
      const item = getItemById(itemId);
      return item && item.upgradeTo && unequippedCounts[itemId] >= 2;
    });

    if (mergeCandidates.length > 0) {
      this.add
        .text(width / 2, nextY, '🔨 ごうせい(同じそうび2個 → 1ランクうえ)', { fontFamily: FONT_FAMILY, fontSize: '16px', color: '#333' })
        .setOrigin(0.5, 0);
      nextY += 32;

      const mBtnW = 250;
      const mCols = Math.max(1, Math.floor((width - 60) / (mBtnW + 10)));
      mergeCandidates.forEach((itemId, i) => {
        const item = getItemById(itemId);
        const col = i % mCols;
        const row = Math.floor(i / mCols);
        const totalW = Math.min(mergeCandidates.length - row * mCols, mCols) * (mBtnW + 10);
        const bx = width / 2 - totalW / 2 + col * (mBtnW + 10) + mBtnW / 2;
        const by = nextY + 22 + row * 52;
        const btn = drawRoundedButton(this, bx, by, mBtnW, 44, { strokeColor: ACCENT_STROKE });
        this.add
          .text(bx, by, `${item.name} ×2 をごうせい`, { fontFamily: FONT_FAMILY, fontSize: '13px', color: '#000' })
          .setDepth(2)
          .setOrigin(0.5);
        btn.on('pointerdown', () => this.mergeItems(itemId));
        btn.on('pointerover', () => btn.setFillStyle(BUTTON_FILL_HOVER));
        btn.on('pointerout', () => btn.setFillStyle(BUTTON_FILL));
      });
      nextY += 22 + Math.ceil(mergeCandidates.length / mCols) * 52 + 10;
    }

    // 所持アイテム一覧
    this.add
      .text(width / 2, nextY, 'しょじひん(クリックで装備)', { fontFamily: FONT_FAMILY, fontSize: '16px', color: '#333' })
      .setOrigin(0.5, 0);

    const gridTop = nextY + 40;
    const cols = Math.max(3, Math.floor((width - 60) / 160));
    const cellW = Math.min(160, (width - 60) / cols);
    const cellH = 70;

    this.save.inventory.forEach((entry, i) => {
      const item = getItemById(entry.itemId);
      if (!item) return;
      const col = i % cols;
      const row = Math.floor(i / cols);
      const bx = 30 + cellW / 2 + col * cellW;
      const by = gridTop + cellH / 2 + row * cellH;
      const equippedSlot = this.save.equipped.indexOf(entry.instanceId);
      const isEquipped = equippedSlot !== -1;

      const cellFill = isEquipped ? 0xe0dccf : BUTTON_FILL;
      const cellFillHover = isEquipped ? 0xd4cfbd : BUTTON_FILL_HOVER;
      const bg = drawRoundedButton(this, bx, by, cellW - 10, cellH - 10, {
        fillColor: cellFill,
        strokeColor: RARITY_COLOR[item.rarity],
        strokeWidth: 3,
      });
      this.add
        .text(bx, by - 12, item.name, { fontFamily: FONT_FAMILY, fontSize: '12px', color: '#000' })
        .setDepth(2)
        .setOrigin(0.5);
      this.add
        .text(bx, by + 12, isEquipped ? '装備中' : item.rarity, {
          fontFamily: FONT_FAMILY,
          fontSize: '11px',
          color: isEquipped ? '#006600' : '#666',
        })
        .setDepth(2)
        .setOrigin(0.5);

      bg.on('pointerdown', () => {
        if (isEquipped) {
          this.unequipSlot(equippedSlot);
        } else {
          this.equipItem(entry.instanceId);
        }
      });
      bg.on('pointerover', () => bg.setFillStyle(cellFillHover));
      bg.on('pointerout', () => bg.setFillStyle(cellFill));
    });

    if (this.save.inventory.length === 0) {
      this.add
        .text(width / 2, gridTop + 20, 'まだアイテムがありません。ステージをクリアすると手に入ります。', {
          fontFamily: FONT_FAMILY,
          fontSize: '14px',
          color: '#666',
        })
        .setOrigin(0.5, 0);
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

  equipItem(instanceId) {
    const emptySlot = this.save.equipped.findIndex((s) => s === null);
    const targetSlot = emptySlot !== -1 ? emptySlot : 0;
    this.save.equipped[targetSlot] = instanceId;
    saveSave(this.save);
    this.scene.restart();
  }

  unequipSlot(slotIndex) {
    this.save.equipped[slotIndex] = null;
    saveSave(this.save);
    this.scene.restart();
  }

  // 装備していない同じアイテム2個を消費して上位1個を得る
  mergeItems(itemId) {
    const item = getItemById(itemId);
    if (!item || !item.upgradeTo) return;
    const targets = this.save.inventory.filter(
      (e) => e.itemId === itemId && !this.save.equipped.includes(e.instanceId)
    );
    if (targets.length < 2) return;
    const consumeIds = new Set([targets[0].instanceId, targets[1].instanceId]);
    this.save.inventory = this.save.inventory.filter((e) => !consumeIds.has(e.instanceId));
    this.save.inventory.push({ instanceId: makeInstanceId(), itemId: item.upgradeTo, obtainedAt: Date.now() });
    saveSave(this.save);
    this.scene.restart();
  }
}
