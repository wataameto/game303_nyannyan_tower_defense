// 山手線30駅(高輪ゲートウェイ含む)、東京から時計回り
export const STATIONS = [
  { name: '東京' }, { name: '神田' }, { name: '秋葉原' }, { name: '御徒町' },
  { name: '上野' }, { name: '鶯谷' }, { name: '日暮里' }, { name: '西日暮里' },
  { name: '田端' }, { name: '駒込' }, { name: '巣鴨' }, { name: '大塚' },
  { name: '池袋' }, { name: '目白' }, { name: '高田馬場' }, { name: '新大久保' },
  { name: '新宿' }, { name: '代々木' }, { name: '原宿' }, { name: '渋谷' },
  { name: '恵比寿' }, { name: '目黒' }, { name: '五反田' }, { name: '大崎' },
  { name: '品川' }, { name: '高輪ゲートウェイ' }, { name: '田町' }, { name: '浜松町' },
  { name: '新橋' }, { name: '有楽町' },
];

export function getStageDifficulty(stationIndex) {
  const t = stationIndex / (STATIONS.length - 1); // 0(東京) 〜 1(最後の駅)
  return {
    enemyStatMultiplier: 1 + t * 1.2,
    spawnIntervalMultiplier: 1 - t * 0.4,
    spawnFloorMultiplier: 1 - t * 0.3,
  };
}
