export const ITEM_POOL = [
  // コモン(同ランクでもこの中からランダムに1つ)
  { id: 'hp_charm_common', name: 'HPのおまもり(小)', rarity: 'common', weight: 25, hpBonusPct: 0.05, attackBonusPct: 0 },
  { id: 'atk_charm_common', name: 'ちからのおまもり(小)', rarity: 'common', weight: 25, hpBonusPct: 0, attackBonusPct: 0.05 },
  { id: 'guard_charm_common', name: 'まもりのおまもり(小)', rarity: 'common', weight: 25, hpBonusPct: 0.04, attackBonusPct: 0 },
  { id: 'quick_charm_common', name: 'すばしっこのおまもり(小)', rarity: 'common', weight: 25, hpBonusPct: 0, attackBonusPct: 0.04 },
  // レア
  { id: 'hp_charm_rare', name: 'HPのおまもり(中)', rarity: 'rare', weight: 10, hpBonusPct: 0.12, attackBonusPct: 0 },
  { id: 'atk_charm_rare', name: 'ちからのおまもり(中)', rarity: 'rare', weight: 10, hpBonusPct: 0, attackBonusPct: 0.12 },
  { id: 'balance_charm', name: 'バランスのおまもり', rarity: 'rare', weight: 10, hpBonusPct: 0.06, attackBonusPct: 0.06 },
  { id: 'iron_charm_rare', name: 'がんじょうのおまもり', rarity: 'rare', weight: 10, hpBonusPct: 0.15, attackBonusPct: 0 },
  { id: 'sharp_charm_rare', name: 'するどさのおまもり', rarity: 'rare', weight: 10, hpBonusPct: 0, attackBonusPct: 0.15 },
  // エピック
  { id: 'hp_charm_epic', name: 'HPのおまもり(大)', rarity: 'epic', weight: 4, hpBonusPct: 0.25, attackBonusPct: 0 },
  { id: 'atk_charm_epic', name: 'ちからのおまもり(大)', rarity: 'epic', weight: 4, hpBonusPct: 0, attackBonusPct: 0.25 },
  { id: 'balance_charm_epic', name: 'バランスのおまもり(大)', rarity: 'epic', weight: 4, hpBonusPct: 0.15, attackBonusPct: 0.15 },
  // レジェンダリー
  { id: 'legendary_charm', name: '伝説のおまもり', rarity: 'legendary', weight: 1, hpBonusPct: 0.2, attackBonusPct: 0.2 },
  { id: 'ultimate_charm', name: '至高のおまもり', rarity: 'legendary', weight: 1, hpBonusPct: 0.3, attackBonusPct: 0.3 },
];

export const RARITY_COLOR = { common: 0xaaaaaa, rare: 0x4488ff, epic: 0xaa44ff, legendary: 0xffaa00 };

export function getItemById(id) {
  return ITEM_POOL.find((it) => it.id === id) ?? null;
}

export function makeInstanceId() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function rollItemDrop() {
  const total = ITEM_POOL.reduce((s, it) => s + it.weight, 0);
  let r = Math.random() * total;
  for (const it of ITEM_POOL) {
    if (r < it.weight) return { instanceId: makeInstanceId(), itemId: it.id, obtainedAt: Date.now() };
    r -= it.weight;
  }
  return { instanceId: makeInstanceId(), itemId: ITEM_POOL[0].id, obtainedAt: Date.now() };
}
