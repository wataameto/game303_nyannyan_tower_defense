export class Unit {
  constructor(scene, { x, y, data, team, laneY }) {
    this.scene = scene;
    this.team = team; // 'player' or 'enemy'
    this.data = data;
    this.hp = data.hp;
    this.maxHp = data.hp;
    this.laneY = laneY;
    this.direction = team === 'player' ? -1 : 1;
    this.attackCooldown = 0;
    this.dead = false;

    // sizeScale > 1 のユニットは中心を上げ、足元を通常ユニット(laneY+95)に揃える
    const sizeScale = data.sizeScale || 1;
    y -= 95 * (sizeScale - 1);

    if (data.texture) {
      this.sprite = scene.add.sprite(x, y, data.texture);
      const source = this.sprite.texture.getSourceImage();
      const fitScale = (190 / Math.max(source.width, source.height)) * sizeScale;
      this.sprite.setScale(fitScale);
      if (data.tint) this.sprite.setTint(data.tint);
      if (this.direction > 0) this.sprite.setFlipX(true);
      this.baseScaleX = this.sprite.scaleX;
      this.baseScaleY = this.sprite.scaleY;

      this.bobTween = scene.tweens.add({
        targets: this.sprite,
        y: y - 4,
        duration: 260,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.wiggleTween = scene.tweens.add({
        targets: this.sprite,
        angle: this.direction > 0 ? { from: -2, to: 2 } : { from: 2, to: -2 },
        duration: 320,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    } else {
      this.circle = scene.add.circle(x, y, 18, data.color).setStrokeStyle(2, 0x000000);
      this.label = scene.add.text(x, y, data.emoji, { fontSize: '20px' }).setOrigin(0.5);
    }
    this.hpBarY = data.texture ? y - 105 * sizeScale : y - 26;
    this.hpBarWidth = 44;
    this.hpBarHeight = 10;

    // 背景(白ベース+パステルピンクの縁取り)は形が変わらないので一度だけ描画
    this.hpBarBg = scene.add.graphics();
    const w = this.hpBarWidth;
    const h = this.hpBarHeight;
    this.hpBarBg.fillStyle(0xffffff, 1);
    this.hpBarBg.fillRoundedRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4, 6);
    this.hpBarBg.lineStyle(2, 0xff9ec9, 1);
    this.hpBarBg.strokeRoundedRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4, 6);
    this.hpBarBg.fillStyle(0xf3f3f3, 1);
    this.hpBarBg.fillRoundedRect(-w / 2, -h / 2, w, h, 4);
    this.hpBarBg.setPosition(x, this.hpBarY);

    // 前景(残量に応じて色とサイズが変わる)は毎回描き直す
    this.hpBarFill = scene.add.graphics();
    this.hpBarFill.setPosition(x, this.hpBarY);
    this.drawHpFill(1);
  }

  drawHpFill(ratio) {
    const w = this.hpBarWidth;
    const h = this.hpBarHeight;
    const fillWidth = Math.max(w * ratio, 0);
    const color = ratio > 0.5 ? 0x8ee06b : ratio > 0.25 ? 0xffd166 : 0xff6f91;
    this.hpBarFill.clear();
    if (fillWidth > 0) {
      this.hpBarFill.fillStyle(color, 1);
      this.hpBarFill.fillRoundedRect(-w / 2, -h / 2, fillWidth, h, 4);
    }
  }

  get x() {
    return this.sprite ? this.sprite.x : this.circle.x;
  }

  get y() {
    return this.sprite ? this.sprite.y : this.circle.y;
  }

  set x(value) {
    if (this.sprite) {
      this.sprite.x = value;
    } else {
      this.circle.x = value;
      this.label.x = value;
    }
    this.hpBarBg.x = value;
    this.hpBarFill.x = value;
  }

  takeDamage(amount) {
    this.hp -= amount;
    const ratio = Math.max(this.hp / this.maxHp, 0);
    this.drawHpFill(ratio);
    this.spawnDamagePop(amount);
    this.spawnHitSpark();
    if (this.hp <= 0 && !this.dead) {
      this.die();
    }
  }

  // ダメージ量が上に浮きながらフェードして消える数字ポップ
  spawnDamagePop(amount) {
    const text = this.scene.add
      .text(this.x, this.hpBarY - 6, `-${Math.round(amount)}`, {
        fontFamily: '"Kosugi Maru", sans-serif',
        fontSize: '16px',
        color: '#ff3b3b',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(20);
    this.scene.tweens.add({
      targets: text,
      y: text.y - 32,
      alpha: 0,
      duration: 600,
      ease: 'Cubic.easeOut',
      onComplete: () => text.destroy(),
    });
  }

  // 命中時にパッと散る簡易ヒットエフェクト
  spawnHitSpark() {
    const spark = this.scene.add.text(this.x, this.y - 10, '✨', { fontSize: '18px' }).setOrigin(0.5).setDepth(19);
    this.scene.tweens.add({
      targets: spark,
      scale: 1.7,
      alpha: 0,
      duration: 220,
      ease: 'Cubic.easeOut',
      onComplete: () => spark.destroy(),
    });
  }

  die() {
    this.dead = true;
    this.scene.sfx.death();
    this.hpBarBg.destroy();
    this.hpBarFill.destroy();
    // 吹き飛びながらフェードして消える死亡演出
    if (this.sprite) {
      this.scene.tweens.killTweensOf(this.sprite);
      this.scene.tweens.add({
        targets: this.sprite,
        angle: this.direction > 0 ? -110 : 110,
        y: this.sprite.y - 36,
        alpha: 0,
        duration: 380,
        ease: 'Cubic.easeIn',
        onComplete: () => this.sprite.destroy(),
      });
    } else {
      this.scene.tweens.add({
        targets: [this.circle, this.label],
        y: '-=36',
        alpha: 0,
        duration: 380,
        ease: 'Cubic.easeIn',
        onComplete: () => {
          this.circle.destroy();
          this.label.destroy();
        },
      });
    }
  }

  punch() {
    if (!this.sprite) return;
    this.scene.tweens.add({
      targets: this.sprite,
      scaleX: this.baseScaleX * 1.25,
      scaleY: this.baseScaleY * 0.85,
      duration: 80,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  update(dt, target, areaTargets) {
    if (this.dead) return;

    if (target && Math.abs(target.x - this.x) <= this.data.attackRange + 20) {
      // 射程内なら攻撃。areaAttackユニットは射程内の敵全体に同時ヒット
      this.attackCooldown -= dt;
      if (this.attackCooldown <= 0) {
        const victims = this.data.areaAttack && areaTargets && areaTargets.length ? areaTargets : [target];
        victims.forEach((v) => v.takeDamage(this.data.attack));
        this.scene.sfx.hit();
        this.attackCooldown = this.data.attackInterval;
        this.punch();
      }
    } else {
      this.x += this.direction * (this.data.speed * dt) / 1000;
    }
  }
}
