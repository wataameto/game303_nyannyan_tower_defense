import Phaser from 'phaser';
import { CAT_UNITS, ENEMY_UNITS, BOSS_UNIT, unitLevelBonus } from '../units.js';
import { Unit } from '../entities/Unit.js';
import { SFX } from '../sfx.js';
import { STATIONS, getStageDifficulty } from '../stations.js';
import { loadSave, saveSave } from '../save.js';
import { rollItemDrop, getItemById } from '../items.js';
import { checkAchievements } from '../achievements.js';
import { drawRoundedButton, BUTTON_FILL, BUTTON_FILL_HOVER } from '../ui.js';
import { chromaKeyWhite } from '../textures.js';

const PLAYER_BASE_HP = 1000;
const ENEMY_BASE_HP = 800;
// にゃんこ資金の上限。初期70で、駅に勝利するたびに+5ずつ恒久的に育つ(セーブに保存)
const MONEY_CAP_MAX = 990;
const MONEY_CAP_PER_WIN = 5;
const FONT_FAMILY = '"Kosugi Maru", sans-serif';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  preload() {
    this.load.image('dog1', '/assets/dog1.png');
    this.load.image('dog2', '/assets/dog2.png');
    this.load.image('dog3', '/assets/dog3.png');
    this.load.image('dog4', '/assets/dog4.png');
    this.load.image('enemyA', '/assets/basic.png');
    this.load.image('enemyB', '/assets/tank.png');
    this.load.image('enemyC', '/assets/attacker.png');
    this.load.image('playerBase', '/assets/k1.png');
    this.load.image('enemyBase', '/assets/k2.png');
  }

  create(data = {}) {
    this.stationIndex = data.stationIndex ?? 0;
    this.stationName = STATIONS[this.stationIndex].name;
    this.difficulty = getStageDifficulty(this.stationIndex);
    this.save = loadSave();
    this.computePlayerMultipliers();

    ['dog1', 'dog2', 'dog3', 'dog4', 'enemyA', 'enemyB', 'enemyC'].forEach((key) => chromaKeyWhite(this, key));
    // 拠点画像は背景が薄いグレー(白より少し暗い)なので、しきい値を下げて透過させる
    ['playerBase', 'enemyBase'].forEach((key) => chromaKeyWhite(this, key, 208, 188));

    const width = this.scale.width;
    const height = this.scale.height;
    this.laneY = height * 0.48;
    const laneWidth = Math.min(width * 0.5, 650) * 1.4;
    this.playerBaseX = width / 2 + laneWidth / 2;
    this.enemyBaseX = width / 2 - laneWidth / 2;

    this.sfx = new SFX();
    this.sfx.playTheme();
    this.input.once('pointerdown', () => this.sfx.playTheme());
    this.events.once('shutdown', () => this.sfx.stopTheme());

    this.money = 0;
    this.moneyCap = Math.min(MONEY_CAP_MAX, this.save.moneyCap);
    this.moneyTimer = 0;
    this.playerHp = PLAYER_BASE_HP;
    this.enemyHp = ENEMY_BASE_HP;
    this.enemySpawnTimer = 0;
    this.enemySpawnInterval = 4500 * this.difficulty.spawnIntervalMultiplier;
    this.enemySpawnFloor = Math.round(1800 * this.difficulty.spawnFloorMultiplier);
    this.elapsed = 0;
    this.gameOver = false;
    this.kills = 0;
    this.bossSpawned = false;

    this.playerUnits = [];
    this.enemyUnits = [];
    this.paused = false;

    // 出動クールダウン(ユニットキーごとの残り時間ms)
    this.cooldowns = {};
    Object.keys(CAT_UNITS).forEach((key) => (this.cooldowns[key] = 0));
    this.unitButtons = {};

    // バトル領域(見た目の背景)は拠点の位置は変えず、幅だけ短くする
    const boxWidth = laneWidth * 0.65;
    this.add.rectangle(width / 2, this.laneY, boxWidth, 260, 0xdedede).setDepth(-1);
    this.add
      .text(width / 2, 20, `${this.stationName}駅 制覇戦`, { fontFamily: FONT_FAMILY, fontSize: '34px', color: '#000' })
      .setOrigin(0.5, 0);

    // プレイ中でもいつでも駅選択に戻れるボタン(左上)
    const backButton = drawRoundedButton(this, 70, 26, 120, 40, { depth: 10 });
    this.add
      .text(70, 26, '← 選択', { fontFamily: FONT_FAMILY, fontSize: '18px', color: '#000' })
      .setOrigin(0.5)
      .setDepth(12);
    backButton.on('pointerdown', () => this.scene.start('StageSelectScene'));
    backButton.on('pointerover', () => backButton.setFillStyle(BUTTON_FILL_HOVER));
    backButton.on('pointerout', () => backButton.setFillStyle(BUTTON_FILL));
    this.statsText = this.add
      .text(width / 2, 62, '', { fontFamily: FONT_FAMILY, fontSize: '18px', color: '#333' })
      .setOrigin(0.5, 0)
      .setDepth(1);

    // 拠点(わんぱくの庭/てきの砦)。枠からはみ出すくらい大きく表示する
    const baseImgHeight = 262;
    const baseImgY = this.laneY - 40;
    this.playerBase = this.add.image(this.playerBaseX, baseImgY, 'playerBase').setDisplaySize(480, baseImgHeight).setDepth(2);
    this.enemyBase = this.add.image(this.enemyBaseX, baseImgY, 'enemyBase').setDisplaySize(480, baseImgHeight).setDepth(2);

    // ラベル・HPゲージは拠点画像とかぶらないよう画像の下に並べて描く
    const baseImgBottom = baseImgY + baseImgHeight / 2;
    const labelY = baseImgBottom + 25;
    const gaugeY = labelY + 28;
    this.add
      .text(this.playerBaseX, labelY, '本拠地', { fontFamily: FONT_FAMILY, fontSize: '20px', color: '#000' })
      .setOrigin(0.5)
      .setDepth(2);
    this.add
      .text(this.enemyBaseX, labelY, '敵拠点', { fontFamily: FONT_FAMILY, fontSize: '20px', color: '#000' })
      .setOrigin(0.5)
      .setDepth(2);

    this.playerHpGauge = this.createGaugeBar(this.playerBaseX, gaugeY, 150, 20);
    this.enemyHpGauge = this.createGaugeBar(this.enemyBaseX, gaugeY, 150, 20);
    this.playerHpText = this.add
      .text(this.playerBaseX, gaugeY, '', { fontFamily: FONT_FAMILY, fontSize: '14px', color: '#000' })
      .setOrigin(0.5)
      .setDepth(3);
    this.enemyHpText = this.add
      .text(this.enemyBaseX, gaugeY, '', { fontFamily: FONT_FAMILY, fontSize: '14px', color: '#000' })
      .setOrigin(0.5)
      .setDepth(3);

    this.createUnitButtons();

    // にゃんこ資金ゲージ(出動ボタンのすぐ上に表示)
    const buttonAreaY = height - 70;
    this.moneyGauge = this.createGaugeBar(width / 2, buttonAreaY - 70, 260, 26);
    this.moneyText = this.add
      .text(width / 2, buttonAreaY - 70, '', { fontFamily: FONT_FAMILY, fontSize: '18px', color: '#000' })
      .setOrigin(0.5)
      .setDepth(1);

    this.messageText = this.add
      .text(width / 2, this.laneY - 60, '', { fontFamily: FONT_FAMILY, fontSize: '52px', color: '#ff0000', fontStyle: 'bold' })
      .setOrigin(0.5)
      .setDepth(10);

    this.restartButton = drawRoundedButton(this, width / 2, this.laneY, 240, 64, { depth: 10 });
    this.restartButton.setVisible(false);
    this.restartText = this.add
      .text(width / 2, this.laneY, 'もう一度あそぶ', { fontFamily: FONT_FAMILY, fontSize: '24px', color: '#000' })
      .setOrigin(0.5)
      .setDepth(12)
      .setVisible(false);
    this.restartButton.on('pointerdown', () => this.scene.start('GameScene', { stationIndex: this.stationIndex }));
    this.restartButton.on('pointerover', () => this.restartButton.setFillStyle(BUTTON_FILL_HOVER));
    this.restartButton.on('pointerout', () => this.restartButton.setFillStyle(BUTTON_FILL));

    this.stageSelectButton = drawRoundedButton(this, width / 2, this.laneY + 80, 240, 64, { depth: 10 });
    this.stageSelectButton.setVisible(false);
    this.stageSelectText = this.add
      .text(width / 2, this.laneY + 80, 'ステージ選択に戻る', { fontFamily: FONT_FAMILY, fontSize: '22px', color: '#000' })
      .setOrigin(0.5)
      .setDepth(12)
      .setVisible(false);
    this.stageSelectButton.on('pointerdown', () => this.scene.start('StageSelectScene'));
    this.stageSelectButton.on('pointerover', () => this.stageSelectButton.setFillStyle(BUTTON_FILL_HOVER));
    this.stageSelectButton.on('pointerout', () => this.stageSelectButton.setFillStyle(BUTTON_FILL));

    const topButtonX = width - 100;
    this.pauseButton = drawRoundedButton(this, topButtonX, 115, 150, 44, { depth: 5 });
    this.pauseText = this.add
      .text(topButtonX, 115, '⏸ 一時停止', { fontFamily: FONT_FAMILY, fontSize: '18px', color: '#000' })
      .setOrigin(0.5)
      .setDepth(7);
    this.pauseButton.on('pointerdown', () => this.togglePause());
    this.pauseButton.on('pointerover', () => this.pauseButton.setFillStyle(BUTTON_FILL_HOVER));
    this.pauseButton.on('pointerout', () => this.pauseButton.setFillStyle(BUTTON_FILL));

    this.muteButton = drawRoundedButton(this, topButtonX, 170, 150, 44, { depth: 5 });
    this.muteText = this.add
      .text(topButtonX, 170, '🔊 音を消す', { fontFamily: FONT_FAMILY, fontSize: '18px', color: '#000' })
      .setOrigin(0.5)
      .setDepth(7);
    this.muteButton.on('pointerdown', () => {
      const muted = this.sfx.toggleMute();
      this.muteText.setText(muted ? '🔇 音を出す' : '🔊 音を消す');
    });
    this.muteButton.on('pointerover', () => this.muteButton.setFillStyle(BUTTON_FILL_HOVER));
    this.muteButton.on('pointerout', () => this.muteButton.setFillStyle(BUTTON_FILL));

    this.updateHud();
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

  drawGaugeFill(gauge, ratio, color, reverse = false) {
    const w = gauge.width;
    const h = gauge.height;
    const fillWidth = Math.max(w * Phaser.Math.Clamp(ratio, 0, 1), 0);
    gauge.fill.clear();
    if (fillWidth > 0) {
      gauge.fill.fillStyle(color, 1);
      const x = reverse ? w / 2 - fillWidth : -w / 2;
      gauge.fill.fillRoundedRect(x, -h / 2, fillWidth, h, 6);
    }
  }

  togglePause() {
    if (this.gameOver) return;
    this.paused = !this.paused;
    this.pauseText.setText(this.paused ? '▶ 再開' : '⏸ 一時停止');
    if (this.paused) {
      this.tweens.pauseAll();
    } else {
      this.tweens.resumeAll();
    }
  }


  createUnitButtons() {
    const keys = Object.keys(CAT_UNITS);
    const by = this.scale.height - 70;
    const width = this.scale.width;
    const margin = 20;
    const spacing = Math.min(280, (width - margin * 2) / keys.length);
    const btnWidth = Math.min(260, spacing - 10);
    const iconSize = btnWidth < 200 ? 50 : 70;
    const fontSize = btnWidth < 200 ? '16px' : '20px';
    keys.forEach((key, i) => {
      const data = CAT_UNITS[key];
      // 定義順=コスト昇順のまま、安いユニットほど右にくるように右端から並べる
      const bx = width - margin - spacing / 2 - i * spacing;
      const bg = drawRoundedButton(this, bx, by, btnWidth, 100);
      if (data.texture) {
        const icon = this.add.image(bx - btnWidth / 2 + iconSize / 2 + 10, by, data.texture).setDisplaySize(iconSize, iconSize);
        if (data.tint) icon.setTint(data.tint);
      }
      const textRightX = bx + btnWidth / 2 - 14;
      this.add
        .text(textRightX, by - 20, data.name, { fontFamily: FONT_FAMILY, fontSize, color: '#000' })
        .setOrigin(1, 0.5);
      this.add
        .text(textRightX, by + 20, `¥${data.cost}`, { fontFamily: FONT_FAMILY, fontSize, color: '#000' })
        .setOrigin(1, 0.5);

      // 出せない時のグレーオーバーレイ + クールダウン残り秒数
      const overlay = this.add
        .rectangle(bx, by, btnWidth, 100, 0x000000, 0.45)
        .setDepth(2)
        .setVisible(false);
      const cdText = this.add
        .text(bx, by, '', { fontFamily: FONT_FAMILY, fontSize: '28px', color: '#ffffff', fontStyle: 'bold' })
        .setOrigin(0.5)
        .setDepth(3)
        .setVisible(false);

      bg.on('pointerdown', () => this.deployUnit(key));
      bg.on('pointerover', () => bg.setFillStyle(BUTTON_FILL_HOVER));
      bg.on('pointerout', () => bg.setFillStyle(BUTTON_FILL));

      this.unitButtons[key] = { bg, overlay, cdText };
    });
  }

  updateButtonStates() {
    Object.keys(this.unitButtons).forEach((key) => {
      const data = CAT_UNITS[key];
      const { overlay, cdText } = this.unitButtons[key];
      const cd = this.cooldowns[key];
      if (cd > 0) {
        overlay.setVisible(true);
        cdText.setVisible(true).setText(`${Math.ceil(cd / 1000)}`);
      } else if (this.money < data.cost) {
        overlay.setVisible(true);
        cdText.setVisible(false);
      } else {
        overlay.setVisible(false);
        cdText.setVisible(false);
      }
    });
  }

  computePlayerMultipliers() {
    // わんこパワーの受動ボーナスは控えめにし(power1000で+50%)、
    // 恒久強化は「とっくん」(unitLevels、ユニットごとに消費)を主役にする
    const POWER_SCALE = 0.0005;
    let hpBonus = 0;
    let atkBonus = 0;
    for (const instanceId of this.save.equipped) {
      if (!instanceId) continue;
      const entry = this.save.inventory.find((e) => e.instanceId === instanceId);
      const item = entry && getItemById(entry.itemId);
      if (!item) continue;
      hpBonus += item.hpBonusPct;
      atkBonus += item.attackBonusPct;
    }
    this.playerHpMultiplier = 1 + this.save.power * POWER_SCALE + hpBonus;
    this.playerAttackMultiplier = 1 + this.save.power * POWER_SCALE + atkBonus;
  }

  getScaledPlayerData(key) {
    const base = CAT_UNITS[key];
    const levelBonus = unitLevelBonus(this.save.unitLevels[key] || 1);
    return {
      ...base,
      hp: Math.round(base.hp * (this.playerHpMultiplier + levelBonus)),
      attack: Math.round(base.attack * (this.playerAttackMultiplier + levelBonus)),
    };
  }

  deployUnit(key) {
    if (this.gameOver || this.paused) return;
    const cost = CAT_UNITS[key].cost;
    if (this.money < cost) return;
    if (this.cooldowns[key] > 0) return;
    this.money -= cost;
    this.cooldowns[key] = CAT_UNITS[key].cooldown || 0;
    this.sfx.deploy();
    const data = this.getScaledPlayerData(key);
    const unit = new Unit(this, {
      x: this.playerBaseX - 250,
      y: this.laneY,
      data,
      team: 'player',
      laneY: this.laneY,
    });
    this.playerUnits.push(unit);
  }

  getScaledEnemyData(key) {
    const base = ENEMY_UNITS[key];
    const mult = this.difficulty.enemyStatMultiplier;
    return { ...base, hp: Math.round(base.hp * mult), attack: Math.round(base.attack * mult) };
  }

  spawnEnemy() {
    // rankが高い駅ほど強敵の出現が早く・多くなる
    const rank = this.difficulty.rank;
    let key = 'grunt';
    if (this.elapsed > 15000 - rank * (10000 / 7) && Math.random() < 0.15 + rank * 0.04) {
      key = 'swift';
    }
    if (this.elapsed > 30000 - rank * (18000 / 7) && Math.random() < 0.15 + rank * 0.05) {
      key = 'brute';
    }
    const data = this.getScaledEnemyData(key);
    const unit = new Unit(this, {
      x: this.enemyBaseX + 250,
      y: this.laneY,
      data,
      team: 'enemy',
      laneY: this.laneY,
    });
    this.enemyUnits.push(unit);
  }

  spawnBoss() {
    this.bossSpawned = true;
    const mult = this.difficulty.enemyStatMultiplier;
    const data = {
      ...BOSS_UNIT,
      hp: Math.round(BOSS_UNIT.hp * mult),
      attack: Math.round(BOSS_UNIT.attack * mult),
    };
    const unit = new Unit(this, {
      x: this.enemyBaseX + 250,
      y: this.laneY,
      data,
      team: 'enemy',
      laneY: this.laneY,
    });
    this.enemyUnits.push(unit);

    this.cameras.main.shake(500, 0.008);
    this.sfx.bossAppear();
    this.showBattleMessage('ぬしが あらわれた!');
  }

  // 戦闘中の一時メッセージ。ゲーム終了メッセージ(messageText)を上書きしないよう2秒で消す
  showBattleMessage(text) {
    this.messageText.setText(text);
    this.time.delayedCall(2000, () => {
      if (!this.gameOver && this.messageText.text === text) {
        this.messageText.setText('');
      }
    });
  }

  findTarget(unit) {
    const opponents = unit.team === 'player' ? this.enemyUnits : this.playerUnits;
    let closest = null;
    let closestDist = Infinity;
    for (const other of opponents) {
      if (other.dead) continue;
      const dist =
        unit.team === 'player' ? unit.x - other.x : other.x - unit.x;
      if (dist >= -30 && dist < closestDist) {
        closestDist = dist;
        closest = other;
      }
    }
    return closest;
  }

  updateHud() {
    const playerHp = Math.ceil(Math.max(this.playerHp, 0));
    const enemyHp = Math.ceil(Math.max(this.enemyHp, 0));
    this.playerHpText.setText(`${playerHp}`);
    this.enemyHpText.setText(`${enemyHp}`);
    this.drawGaugeFill(this.playerHpGauge, this.playerHp / PLAYER_BASE_HP, 0x4477ff);
    this.drawGaugeFill(this.enemyHpGauge, this.enemyHp / ENEMY_BASE_HP, 0xaa2222);

    this.moneyText.setText(`¥${this.money} / ${Math.floor(this.moneyCap)}`);
    this.drawGaugeFill(this.moneyGauge, this.money / Math.floor(this.moneyCap), 0xffcc33, true);

    const seconds = Math.floor(this.elapsed / 1000);
    const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
    const ss = String(seconds % 60).padStart(2, '0');
    this.statsText.setText(`⏱ ${mm}:${ss}   🐾 撃破 ${this.kills}`);
  }

  endGame(won) {
    this.gameOver = true;
    this.sfx.stopTheme(); // BGMを止めてから勝利/敗北ジングルだけを鳴らす
    this.messageText.setText(won ? `${this.stationName} 制覇!` : 'ゲームオーバー');
    this.restartButton.setVisible(true);
    this.restartText.setVisible(true);
    this.stageSelectButton.setVisible(true);
    this.stageSelectText.setVisible(true);
    const width = this.scale.width;

    this.save.totalKills = (this.save.totalKills || 0) + this.kills;

    if (won) {
      const rank = this.difficulty.rank;
      const priorClears = this.save.clears[String(this.stationIndex)] || 0;
      const baseGain = Math.round(10 * Math.pow(1.35, rank));
      const gain = Math.max(1, Math.round(baseGain * Math.pow(0.5, priorClears)));
      this.save.power += gain;
      this.save.clears[String(this.stationIndex)] = priorClears + 1;

      const drop = rollItemDrop();
      this.save.inventory.push(drop);

      // 勝利するたびに資金上限が恒久的に少し育つ
      this.save.moneyCap = Math.min(MONEY_CAP_MAX, this.save.moneyCap + MONEY_CAP_PER_WIN);

      const droppedItem = getItemById(drop.itemId);
      this.add
        .text(width / 2, this.laneY - 130, `+${gain} わんこパワー   ${droppedItem.name} を手に入れた!`, {
          fontFamily: FONT_FAMILY,
          fontSize: '22px',
          color: '#006600',
        })
        .setOrigin(0.5)
        .setDepth(10);
      this.add
        .text(width / 2, this.laneY - 100, `にゃんこ資金の上限 +${MONEY_CAP_PER_WIN}(つぎから ¥${this.save.moneyCap})`, {
          fontFamily: FONT_FAMILY,
          fontSize: '18px',
          color: '#996600',
        })
        .setOrigin(0.5)
        .setDepth(10);

      this.sfx.victory();
    } else {
      this.sfx.gameOver();
    }

    // じっせきの達成チェック(負けても累計撃破系は進む)
    const unlocked = checkAchievements(this.save);
    saveSave(this.save);
    if (unlocked.length > 0) {
      const names = unlocked.map((a) => `「${a.name}」`).join(' ');
      const rewardTotal = unlocked.reduce((s, a) => s + a.rewardPower, 0);
      this.add
        .text(width / 2, this.laneY - 165, `🏆 じっせき ${names} たっせい!  +${rewardTotal} わんこパワー`, {
          fontFamily: FONT_FAMILY,
          fontSize: '20px',
          color: '#b8860b',
          fontStyle: 'bold',
        })
        .setOrigin(0.5)
        .setDepth(10);
    }

    // 全駅制覇の瞬間はお祝いのエンディング演出
    if (unlocked.some((a) => a.id === 'all_stations')) {
      this.playEnding();
    }
  }

  // 山手線一周(30駅制覇)のお祝い演出。星が降ってくる
  playEnding() {
    const width = this.scale.width;
    const height = this.scale.height;
    this.messageText.setText('🎉 山手線一周 かんせい!! 🎉');
    for (let i = 0; i < 18; i++) {
      const star = this.add
        .text(Math.random() * width, -30 - Math.random() * 200, ['⭐', '🌟', '✨'][i % 3], { fontSize: '28px' })
        .setOrigin(0.5)
        .setDepth(15);
      this.tweens.add({
        targets: star,
        y: height + 40,
        angle: 360 * (Math.random() > 0.5 ? 1 : -1),
        duration: 2200 + Math.random() * 1600,
        delay: Math.random() * 800,
        ease: 'Cubic.easeIn',
        onComplete: () => star.destroy(),
      });
    }
  }

  update(time, delta) {
    if (this.gameOver || this.paused) return;

    this.elapsed += delta;

    // 出動クールダウンを減らす
    for (const key of Object.keys(this.cooldowns)) {
      if (this.cooldowns[key] > 0) {
        this.cooldowns[key] = Math.max(0, this.cooldowns[key] - delta);
      }
    }

    // 資金は自動で増える(30秒ごとに増加量が少しずつ上がる)。上限を超えては貯まらない
    this.moneyTimer += delta;
    if (this.moneyTimer >= 1000) {
      this.moneyTimer -= 1000;
      this.money += 10 + Math.floor(this.elapsed / 30000) * 5;
    }
    this.money = Math.min(this.money, Math.floor(this.moneyCap));

    // 敵の出現
    this.enemySpawnTimer += delta;
    if (this.enemySpawnTimer >= this.enemySpawnInterval) {
      this.enemySpawnTimer = 0;
      this.spawnEnemy();
      this.enemySpawnInterval = Math.max(this.enemySpawnFloor, this.enemySpawnInterval - 50);
    }

    // ユニット更新
    for (const unit of this.playerUnits) {
      if (unit.dead) continue;
      const target = this.findTarget(unit);
      if (!target && unit.x <= this.enemyBaseX + 260) {
        this.enemyHp -= (unit.data.attack * delta) / 1000;
      } else {
        // 範囲攻撃ユニットには射程内の敵一覧も渡す
        const areaTargets = unit.data.areaAttack
          ? this.enemyUnits.filter((e) => !e.dead && Math.abs(e.x - unit.x) <= unit.data.attackRange + 20)
          : null;
        unit.update(delta, target, areaTargets);
      }
    }
    for (const unit of this.enemyUnits) {
      if (unit.dead) continue;
      const target = this.findTarget(unit);
      if (!target && unit.x >= this.playerBaseX - 260) {
        this.playerHp -= (unit.data.attack * delta) / 1000;
      } else {
        unit.update(delta, target);
      }
    }

    // 撃破ボーナス(倒した敵から資金と撃破数を得る)。こちらも上限まで
    for (const unit of this.enemyUnits) {
      if (unit.dead && !unit.counted) {
        unit.counted = true;
        this.money += unit.data.reward || 0;
        this.kills += 1;
        if (unit.data.key === 'boss') {
          this.showBattleMessage('ぬしを たおした!');
        }
      }
    }
    this.money = Math.min(this.money, Math.floor(this.moneyCap));

    this.playerUnits = this.playerUnits.filter((u) => !u.dead);
    this.enemyUnits = this.enemyUnits.filter((u) => !u.dead);

    this.updateHud();
    this.updateButtonStates();

    // 高rank駅では敵拠点HPが半分を切った瞬間にぬしが1体だけ現れる
    if (!this.bossSpawned && this.difficulty.rank >= 6 && this.enemyHp > 0 && this.enemyHp <= ENEMY_BASE_HP * 0.5) {
      this.spawnBoss();
    }

    if (this.enemyHp <= 0) {
      this.endGame(true);
    } else if (this.playerHp <= 0) {
      this.endGame(false);
    }
  }
}
