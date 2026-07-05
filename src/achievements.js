import { STATIONS } from './stations.js';

// じっせき定義。conditionはsaveを受け取り達成していればtrue。
// 達成するとrewardPower分のわんこパワーがもらえる(1回きり)。
export const ACHIEVEMENTS = [
  {
    id: 'first_clear',
    name: 'はじめての制覇',
    desc: 'どこかの駅を1回クリアする',
    rewardPower: 50,
    condition: (save) => Object.values(save.clears).some((c) => c > 0),
  },
  {
    id: 'clears_10',
    name: 'かけだし車掌',
    desc: '累計10回クリアする',
    rewardPower: 150,
    condition: (save) => Object.values(save.clears).reduce((s, c) => s + c, 0) >= 10,
  },
  {
    id: 'rank7_clear',
    name: 'ターミナル制圧',
    desc: '★8の駅(池袋・新宿)をクリアする',
    rewardPower: 300,
    condition: (save) => STATIONS.some((s, i) => s.rank === 7 && (save.clears[String(i)] || 0) > 0),
  },
  {
    id: 'kills_100',
    name: 'わんわん番犬',
    desc: '敵を累計100体たおす',
    rewardPower: 100,
    condition: (save) => (save.totalKills || 0) >= 100,
  },
  {
    id: 'kills_1000',
    name: '伝説の番犬',
    desc: '敵を累計1000体たおす',
    rewardPower: 500,
    condition: (save) => (save.totalKills || 0) >= 1000,
  },
  {
    id: 'all_stations',
    name: '山手線一周',
    desc: '30駅ぜんぶをクリアする',
    rewardPower: 1000,
    condition: (save) => STATIONS.every((s, i) => (save.clears[String(i)] || 0) > 0),
  },
];

// 未達成→達成になったものにフラグを立て、報酬を加算して新規達成リストを返す。
// 呼び出し側でsaveSaveすること。
export function checkAchievements(save) {
  const newlyUnlocked = [];
  for (const a of ACHIEVEMENTS) {
    if (save.achievements[a.id]) continue;
    if (a.condition(save)) {
      save.achievements[a.id] = true;
      save.power += a.rewardPower;
      newlyUnlocked.push(a);
    }
  }
  return newlyUnlocked;
}
