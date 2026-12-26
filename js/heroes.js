// 角色與技能的資料。rig＝用哪個人物模型，sk＝三個技能（G、V、B）
export const SKILLS = {
  smoke: { n: '煙霧彈', cd: 26, ic: 'smoke', d: '落地後放出一團煙，14 秒內敵人看不穿', throw: 1 },
  nade: { n: '手雷', cd: 34, ic: 'nade', d: '2 秒後爆炸，7 公尺內都會受傷，自己也會', throw: 1 },
  recon: { n: '探測鏢', cd: 38, ic: 'recon', d: '黏在牆上掃描 24 公尺，隔牆標出敵人 8 秒，全隊都看得到', throw: 1 },
  flash: { n: '閃光彈', cd: 28, ic: 'flash', d: '讓看到閃光的敵人 3 秒無法瞄準，自己別看', throw: 1 },
  dash: { n: '衝刺', cd: 14, ic: 'dash', d: '往移動方向瞬間衝出 5 公尺' },
  wall: { n: '掩體', cd: 30, ic: 'wall', d: '在面前架一道半身高的牆，擋子彈 25 秒' },
  heal: { n: '治療區', cd: 45, ic: 'hp', d: '腳邊 4 公尺內每秒回復 9 點生命，持續 8 秒，隊友也有效' },
  stim: { n: '興奮劑', cd: 36, ic: 'stim', d: '8 秒內跑得更快、換彈更快、不消耗體力' },
};
export const HEROES = {
  wind: { n: '阿嵐', r: '突擊', rig: 'wind', c: '#ff8a4c', d: '衝進去、丟煙、再衝出來。', sk: ['smoke', 'dash', 'nade'] },
  owl: { n: '小梟', r: '偵查', rig: 'owl', c: '#6fc3ff', d: '先知道敵人在哪，再決定要不要打。', sk: ['recon', 'flash', 'dash'] },
  rock: { n: '老石', r: '重裝', rig: 'rock', c: '#ffd07a', d: '自己架掩體，守住一個點慢慢打。', sk: ['wall', 'nade', 'stim'] },
  doc: { n: '白芷', r: '醫護', rig: 'doc', c: '#7be0a0', d: '讓隊伍撐得更久，煙裡救人最安全。', sk: ['heal', 'smoke', 'stim'] },
};
export const hero = (id) => Object.hasOwn(HEROES, id) ? HEROES[id] : HEROES.wind;
export const SKEYS = ['KeyG', 'KeyV', 'KeyB'];
