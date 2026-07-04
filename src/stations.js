// 山手線30駅(高輪ゲートウェイ含む)、東京から時計回り。
// rank(0〜9)は実際の利用者数の感覚に基づく概略(新宿・池袋が最高、鶯谷・高輪ゲートウェイが最低)。
export const STATIONS = [
  { name: '東京', rank: 8 },
  { name: '神田', rank: 3 },
  { name: '秋葉原', rank: 6 },
  { name: '御徒町', rank: 1 },
  { name: '上野', rank: 6 },
  { name: '鶯谷', rank: 0 },
  { name: '日暮里', rank: 1 },
  { name: '西日暮里', rank: 1 },
  { name: '田端', rank: 1 },
  { name: '駒込', rank: 1 },
  { name: '巣鴨', rank: 2 },
  { name: '大塚', rank: 2 },
  { name: '池袋', rank: 9 },
  { name: '目白', rank: 1 },
  { name: '高田馬場', rank: 4 },
  { name: '新大久保', rank: 2 },
  { name: '新宿', rank: 9 },
  { name: '代々木', rank: 2 },
  { name: '原宿', rank: 2 },
  { name: '渋谷', rank: 8 },
  { name: '恵比寿', rank: 4 },
  { name: '目黒', rank: 3 },
  { name: '五反田', rank: 4 },
  { name: '大崎', rank: 5 },
  { name: '品川', rank: 7 },
  { name: '高輪ゲートウェイ', rank: 0 },
  { name: '田町', rank: 2 },
  { name: '浜松町', rank: 3 },
  { name: '新橋', rank: 7 },
  { name: '有楽町', rank: 5 },
];

const GROWTH_FACTOR = Math.pow(50, 1 / 9); // ≈1.5314 (rank9で約50倍になる)

export function getStageDifficultyForRank(rank) {
  const t = rank / 9;
  return {
    rank,
    enemyStatMultiplier: Math.pow(GROWTH_FACTOR, rank),
    spawnIntervalMultiplier: 1 - t * 0.55,
    spawnFloorMultiplier: 1 - t * 0.45,
  };
}

export function getStageDifficulty(stationIndex) {
  return getStageDifficultyForRank(STATIONS[stationIndex].rank);
}
