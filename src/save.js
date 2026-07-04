export const SAVE_KEY = 'yamanote-td-save-v1';

export function getDefaultSave() {
  return {
    version: 1,
    power: 0,
    clears: {}, // { [stationIndex: string]: number }
    inventory: [], // [{ instanceId, itemId, obtainedAt }]
    equipped: [null, null, null], // 3スロット、instanceId or null
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return getDefaultSave();
    const parsed = JSON.parse(raw);
    return {
      ...getDefaultSave(),
      ...parsed,
      clears: { ...parsed.clears },
      inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
      equipped: Array.isArray(parsed.equipped) && parsed.equipped.length === 3 ? parsed.equipped : [null, null, null],
    };
  } catch (e) {
    return getDefaultSave();
  }
}

export function saveSave(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (e) {
    // 容量オーバー等は無視
  }
}
