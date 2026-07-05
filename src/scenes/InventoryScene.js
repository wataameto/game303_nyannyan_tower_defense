import Phaser from 'phaser';
import { loadSave, saveSave } from '../save.js';
import { getItemById, RARITY_COLOR } from '../items.js';
import { drawRoundedButton, BUTTON_FILL, BUTTON_FILL_HOVER } from '../ui.js';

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

    // 所持アイテム一覧
    this.add
      .text(width / 2, 190, 'しょじひん(クリックで装備)', { fontFamily: FONT_FAMILY, fontSize: '16px', color: '#333' })
      .setOrigin(0.5, 0);

    const gridTop = 230;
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
}
