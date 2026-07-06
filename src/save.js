export const SAVE_KEY = 'yamanote-td-save-v1';
const ACTIVE_SLOT_KEY = 'yamanote-td-active-slot';
export const SLOT_COUNT = 3;

export function getDefaultSave() {
  return {
    version: 1,
    power: 0,
    clears: {}, // { [stationIndex: string]: number }
    inventory: [], // [{ instanceId, itemId, obtainedAt }]
    equipped: [null, null, null], // 3スロット、instanceId or null
    unitLevels: {}, // { [unitKey: string]: number } 未設定は1扱い
    achievements: {}, // { [achievementId: string]: true }
    totalKills: 0,
    moneyCap: 70, // 戦闘中のにゃんこ資金の上限。勝利するたびに少しずつ育つ
  };
}

// 欠けたフィールドや壊れた値をデフォルトで埋めて安全な形に整える
function sanitizeSave(parsed) {
  return {
    ...getDefaultSave(),
    ...parsed,
    clears: parsed.clears && typeof parsed.clears === 'object' ? { ...parsed.clears } : {},
    inventory: Array.isArray(parsed.inventory) ? parsed.inventory : [],
    equipped: Array.isArray(parsed.equipped) && parsed.equipped.length === 3 ? parsed.equipped : [null, null, null],
    unitLevels: parsed.unitLevels && typeof parsed.unitLevels === 'object' ? { ...parsed.unitLevels } : {},
    achievements: parsed.achievements && typeof parsed.achievements === 'object' ? { ...parsed.achievements } : {},
    totalKills: typeof parsed.totalKills === 'number' ? parsed.totalKills : 0,
    moneyCap: typeof parsed.moneyCap === 'number' ? parsed.moneyCap : 70,
  };
}

// スロット0は従来のキーをそのまま使う(既存セーブがスロット1として引き継がれる)
export function slotKey(index) {
  return index === 0 ? SAVE_KEY : `${SAVE_KEY}-slot${index + 1}`;
}

export function getActiveSlot() {
  const n = parseInt(localStorage.getItem(ACTIVE_SLOT_KEY), 10);
  return Number.isInteger(n) && n >= 0 && n < SLOT_COUNT ? n : 0;
}

export function setActiveSlot(index) {
  try {
    localStorage.setItem(ACTIVE_SLOT_KEY, String(index));
  } catch (e) {
    // 保存できなくても致命的ではない
  }
}

// 指定スロットのセーブを返す。データがなければnull
export function loadSlot(index) {
  try {
    const raw = localStorage.getItem(slotKey(index));
    if (!raw) return null;
    return sanitizeSave(JSON.parse(raw));
  } catch (e) {
    return null;
  }
}

export function deleteSlot(index) {
  try {
    localStorage.removeItem(slotKey(index));
  } catch (e) {
    // 無視
  }
}

// エクスポート用のJSON文字列。データがなければnull
export function exportSlot(index) {
  try {
    return localStorage.getItem(slotKey(index));
  } catch (e) {
    return null;
  }
}

// JSON文字列を検証してスロットに取り込む。壊れていれば例外を投げる
export function importToSlot(index, text) {
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('invalid save data');
  }
  const clean = sanitizeSave(parsed);
  localStorage.setItem(slotKey(index), JSON.stringify(clean));
  return clean;
}

export function loadSave() {
  return loadSlot(getActiveSlot()) ?? getDefaultSave();
}

export function saveSave(data) {
  try {
    localStorage.setItem(slotKey(getActiveSlot()), JSON.stringify(data));
  } catch (e) {
    // 容量オーバー等は無視
  }
}
