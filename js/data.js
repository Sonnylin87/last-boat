// 物品、武器、掉落表、商店、任務的數值都在這裡，要調平衡改這個檔就好
// 每局天氣：p 機率、sun 日照、sky 天空變灰的程度、fog 霧的濃度（0＝照地圖原本）、see 敵人看得多遠
export const WX = { clear: { n: '晴天', p: 4, sun: 1, sky: 0, fog: 0, see: 1 }, cloud: { n: '陰天', p: 2, sun: .36, sky: .72, fog: .006, see: 1 }, rain: { n: '下雨', p: 2, sun: .24, sky: .86, fog: .0095, see: .85, rain: 1 }, fog: { n: '濃霧', p: 1.5, sun: .3, sky: .8, fog: .026, see: .6 } };
export const MAPIDS = ['harbor', 'airport', 'valley', 'oldtown', 'resort', 'snow'];
export const RC = ['#9aa3a8', '#5fae6b', '#4c8fd6', '#9a6be0', '#e0a43a', '#e0483f'], RN = ['普通', '常見', '精良', '稀有', '史詩', '傳說'];
// w,h＝佔幾格；v＝賣價；r＝稀有度。圖示在 assets/icons
export const ITEMS = {
  // 收藏與零件
  screw: { n: '螺絲包', w: 1, h: 1, v: 180, r: 0 }, tape: { n: '絕緣膠帶', w: 1, h: 1, v: 150, r: 0 }, can: { n: '鯖魚罐頭', w: 1, h: 1, v: 210, r: 0 },
  rope: { n: '船用繩索', w: 2, h: 1, v: 320, r: 0 }, bulb: { n: '工業燈泡', w: 1, h: 1, v: 260, r: 0 }, wrench: { n: '活動扳手', w: 1, h: 2, v: 480, r: 1 },
  battery: { n: '車用電瓶', w: 2, h: 2, v: 1500, r: 1 }, coffee: { n: '莊園咖啡豆', w: 1, h: 1, v: 620, r: 1 }, radio: { n: '手持無線電', w: 1, h: 2, v: 1150, r: 1 },
  drill: { n: '電動鑽', w: 2, h: 1, v: 1300, r: 1 }, whisky: { n: '陳年威士忌', w: 1, h: 2, v: 2100, r: 2 }, ram: { n: '伺服器記憶體', w: 1, h: 1, v: 1700, r: 2 },
  manifest: { n: '走私貨單', w: 1, h: 1, v: 1900, r: 2 }, camera: { n: '底片相機', w: 2, h: 1, v: 3000, r: 2 }, gpu: { n: '運算顯示卡', w: 2, h: 1, v: 5600, r: 3 },
  watch: { n: '潛水機械錶', w: 1, h: 1, v: 5200, r: 3 }, compass: { n: '黃銅羅盤', w: 1, h: 1, v: 4300, r: 3 }, drive: { n: '加密硬碟', w: 1, h: 1, v: 7800, r: 3 },
  gold: { n: '金條', w: 1, h: 1, v: 12500, r: 4 }, jade: { n: '翡翠印章', w: 1, h: 1, v: 14800, r: 4 }, blueprint: { n: '軍規藍圖', w: 2, h: 2, v: 26000, r: 4 },
  core: { n: '海神核心', w: 2, h: 2, v: 68000, r: 5 }, star: { n: '「南十字」藍鑽', w: 1, h: 1, v: 52000, r: 5 },
  // 2026-12-26 新寶物：小的值錢好帶，大的更值錢但很佔背包
  lighter: { n: '黃銅打火機', w: 1, h: 1, v: 980, r: 1 }, coin: { n: '古銀幣', w: 1, h: 1, v: 1800, r: 2 }, chip: { n: '軍用晶片', w: 1, h: 1, v: 6400, r: 3 },
  pearl: { n: '黑珍珠', w: 1, h: 1, v: 9800, r: 3 }, ring: { n: '紅寶石戒指', w: 1, h: 1, v: 23000, r: 4 },
  toy: { n: '鐵皮機器人', w: 1, h: 2, v: 2600, r: 2 }, satphone: { n: '衛星電話', w: 1, h: 2, v: 4800, r: 2 }, lamp: { n: '船用油燈', w: 1, h: 2, v: 1250, r: 1 },
  umbrella: { n: '老紳士雨傘', w: 1, h: 3, v: 420, r: 0 }, dagger: { n: '寶石短劍', w: 1, h: 3, v: 17500, r: 4 }, chart: { n: '手繪古海圖', w: 3, h: 1, v: 8200, r: 3 }, spyglass: { n: '船長望遠鏡', w: 2, h: 1, v: 4600, r: 2 },
  teapot: { n: '老紫砂壺', w: 2, h: 2, v: 5400, r: 2 }, clock: { n: '船艙銅鐘', w: 2, h: 2, v: 3200, r: 1 }, mask: { n: '黃金面具', w: 2, h: 2, v: 42000, r: 4 }, crown: { n: '沉船王冠', w: 2, h: 2, v: 98000, r: 5 },
  vase: { n: '青花大花瓶', w: 2, h: 3, v: 24000, r: 3 }, bust: { n: '大理石胸像', w: 2, h: 3, v: 18500, r: 3 }, tv: { n: '老電視機', w: 3, h: 2, v: 2400, r: 0 }, horse: { n: '青銅馬', w: 3, h: 2, v: 21000, r: 3 }, goldbox: { n: '整箱金條', w: 3, h: 2, v: 150000, r: 5 },
  violin: { n: '名家小提琴', w: 4, h: 2, v: 46000, r: 4 }, engine: { n: '船外機', w: 3, h: 3, v: 7600, r: 1 }, wheel: { n: '古董舵輪', w: 3, h: 3, v: 12500, r: 2 }, painting: { n: '油畫《末班船》', w: 4, h: 3, v: 120000, r: 5 },
  keycard: { n: '機房門禁卡', w: 1, h: 1, v: 2600, r: 3, buy: 16000, card: 1, d: '可打開每張地圖的機房和管制室，用一次就報廢' },
  goldcard: { n: '金庫卡', w: 1, h: 1, v: 9500, r: 4, buy: 58000, card: 1, d: '可打開每張地圖的金庫，裡面有大金庫和珠寶，用一次就報廢' },
  // 藥品
  bandage: { n: '繃帶', w: 1, h: 1, v: 200, r: 0, use: { hp: 30, t: 2.2 }, stack: 3, buy: 320 }, medkit: { n: '醫療包', w: 2, h: 1, v: 900, r: 2, use: { hp: 80, t: 4.2 }, buy: 1500 },
  pep: { n: '體能藥', w: 1, h: 1, v: 380, r: 1, use: { st: 30, t: 1.4 }, stack: 2, buy: 650 },
  plate: { n: '護甲修補片', w: 1, h: 1, v: 480, r: 1, use: { ar: 45, t: 3 }, stack: 2, buy: 800 },
  // 彈藥
  a9: { n: '手槍彈', w: 1, h: 1, v: 3, r: 0, stack: 90, buy: 6, ammo: 1 }, a556: { n: '步槍彈', w: 1, h: 1, v: 6, r: 1, stack: 90, buy: 11, ammo: 1 },
  a12: { n: '霰彈', w: 1, h: 1, v: 12, r: 1, stack: 24, buy: 24, ammo: 1 }, a762: { n: '精準彈', w: 1, h: 1, v: 22, r: 2, stack: 30, buy: 45, ammo: 1 },
  // 武器（dmg 單發、rpm 射速、hip/ads 散布(弧度)、rec 後座、rng 衰減開始距離、pen 穿甲）
  p9: { n: 'P9 手槍', w: 2, h: 1, v: 900, r: 0, buy: 1500, slot: 'side', gun: { ammo: 'a9', dmg: 25, rpm: 380, mag: 15, rl: 1.5, hip: .022, ads: .005, rec: .017, rng: 18, pen: .25, fov: 55, k: 'pistol' } },
  bee: { n: '短蜂 衝鋒槍', w: 3, h: 2, v: 3600, r: 1, buy: 6000, slot: 'main', gun: { ammo: 'a9', dmg: 21, rpm: 800, mag: 32, rl: 2, auto: 1, hip: .026, ads: .0065, rec: .0095, rng: 20, pen: .3, fov: 52, k: 'smg' } },
  k4: { n: 'K4 突擊步槍', w: 4, h: 2, v: 7800, r: 2, buy: 13000, slot: 'main', gun: { ammo: 'a556', dmg: 30, rpm: 680, mag: 30, rl: 2.4, auto: 1, hip: .034, ads: .0035, rec: .0125, rng: 45, pen: .55, fov: 45, k: 'rifle' } },
  sea: { n: '海獅 霰彈槍', w: 4, h: 1, v: 4200, r: 1, buy: 7000, slot: 'main', gun: { ammo: 'a12', dmg: 13, pel: 9, rpm: 85, mag: 7, rl: 3, hip: .05, ads: .034, rec: .05, rng: 10, pen: .2, fov: 58, k: 'shotgun' } },
  needle: { n: '長針 精準步槍', w: 5, h: 2, v: 15500, r: 3, buy: 26000, slot: 'main', gun: { ammo: 'a762', dmg: 78, rpm: 130, mag: 10, rl: 2.9, hip: .06, ads: .0006, rec: .05, rng: 100, pen: .9, fov: 18, k: 'dmr' } },
  horn: { n: '霧笛 狙擊槍', w: 5, h: 2, v: 29000, r: 4, buy: 48000, slot: 'main', d: '爆頭一槍倒地', gun: { ammo: 'a762', dmg: 165, rpm: 42, mag: 5, rl: 3.5, hip: .1, ads: .0001, rec: .085, rng: 160, pen: 1, fov: 11, k: 'sniper', hs: 1 } },
  crab: { n: '螃蟹 衝鋒手槍', w: 2, h: 2, v: 2900, r: 2, buy: 4800, slot: 'side', d: '放副武器格的連發槍，後座會往上跳', gun: { ammo: 'a9', dmg: 17, rpm: 1050, mag: 25, rl: 1.6, auto: 1, hip: .03, ads: .011, rec: .0125, rng: 13, pen: .22, fov: 55, k: 'mp' } },
  eel: { n: '電鰻 無托步槍', w: 4, h: 2, v: 9600, r: 3, buy: 16000, slot: 'main', d: '射速快、舉槍快，換彈比較慢', gun: { ammo: 'a556', dmg: 27, rpm: 820, mag: 30, rl: 2.8, auto: 1, hip: .03, ads: .004, rec: .0115, rng: 40, pen: .55, fov: 45, k: 'bullpup' } },
  bull: { n: '蠻牛 戰鬥步槍', w: 4, h: 2, v: 11500, r: 3, buy: 19000, slot: 'main', d: '單發很痛，後座也很大', gun: { ammo: 'a762', dmg: 47, rpm: 520, mag: 20, rl: 2.6, auto: 1, hip: .042, ads: .0032, rec: .0225, rng: 60, pen: .75, fov: 42, k: 'battle' } },
  whale: { n: '大鯨 輕機槍', w: 5, h: 2, v: 14500, r: 3, buy: 24500, slot: 'main', d: '一百發彈箱，舉槍和換彈都慢', gun: { ammo: 'a556', dmg: 29, rpm: 720, mag: 100, rl: 5.2, auto: 1, hip: .05, ads: .0055, rec: .0115, rng: 50, pen: .6, fov: 46, k: 'lmg' } },
  clam: { n: '大蛤 自動霰彈槍', w: 4, h: 2, v: 9800, r: 3, buy: 16500, slot: 'main', d: '彈匣供彈，近距離連續開火', gun: { ammo: 'a12', dmg: 10, pel: 9, rpm: 230, mag: 8, rl: 2.5, hip: .055, ads: .04, rec: .036, rng: 9, pen: .2, fov: 57, k: 'auto12' } },
  // 改槍配件：mod.s 裝在哪一格、g 哪些槍能用；其他是倍率（rec 後座、hip/ads 散布、mag 彈匣、rl 換彈時間、adsT 舉槍速度、loud 槍聲傳多遠）
  sup: { n: '消音器', w: 2, h: 1, v: 6400, r: 3, buy: 10500, d: '敵人幾乎聽不到槍聲，傷害略減', mod: { s: 'muz', g: ['p9', 'bee', 'k4', 'needle', 'horn', 'crab', 'eel', 'bull', 'whale'], loud: .35, dmg: .95, quiet: 1 } },
  brake: { n: '補償器', w: 1, h: 1, v: 2600, r: 2, buy: 4300, d: '後座力 -24%', mod: { s: 'muz', g: ['bee', 'k4', 'needle', 'horn', 'eel', 'bull', 'whale'], rec: .76 } }, choke: { n: '霰彈縮喉', w: 1, h: 1, v: 1800, r: 1, buy: 3000, d: '彈丸更集中，打得更遠', mod: { s: 'muz', g: ['sea', 'clam'], hip: .7, ads: .68, rng: 1.4 } },
  holo: { n: '全息瞄具', w: 1, h: 1, v: 2800, r: 2, buy: 4600, d: '舉槍快 30%，瞄準更準', mod: { s: 'opt', g: ['bee', 'k4', 'sea', 'eel', 'bull', 'whale', 'clam'], ads: .75, adsT: 1.3, holo: 1 } }, x4: { n: '四倍鏡', w: 2, h: 1, v: 5200, r: 3, buy: 8600, d: '四倍放大，舉槍較慢', mod: { s: 'opt', g: ['bee', 'k4', 'sea', 'eel', 'bull', 'whale', 'clam'], ads: .4, adsT: 1.2, fovT: 20, zoom: 1 } },
  exmag: { n: '加長彈匣', w: 1, h: 2, v: 2400, r: 2, buy: 4000, d: '彈匣容量 +50%，換彈略慢', mod: { s: 'mag', g: ['p9', 'bee', 'k4', 'needle', 'horn', 'crab', 'eel', 'bull', 'clam'], mag: 1.5, rl: 1.08 } }, fmag: { n: '快拔彈匣', w: 1, h: 1, v: 1500, r: 1, buy: 2500, d: '換彈快 30%', mod: { s: 'mag', g: ['p9', 'bee', 'k4', 'needle', 'horn', 'crab', 'eel', 'bull', 'clam', 'whale'], rl: .7 } }, drum: { n: '大彈鼓', w: 2, h: 2, v: 12500, r: 4, buy: 21000, d: '彈匣容量 2.5 倍，換彈和舉槍變慢', mod: { s: 'mag', g: ['bee', 'k4', 'eel'], mag: 2.5, rl: 1.45, adsT: .8 } },
  vgrip: { n: '垂直握把', w: 1, h: 1, v: 1300, r: 1, buy: 2200, d: '後座力 -16%', mod: { s: 'grip', g: ['bee', 'k4', 'eel', 'clam'], rec: .84 } }, agrip: { n: '斜角握把', w: 1, h: 1, v: 1600, r: 1, buy: 2700, d: '舉槍快 20%，腰射更準', mod: { s: 'grip', g: ['bee', 'k4', 'eel', 'clam'], hip: .82, adsT: 1.2, rec: .95 } },
  laser: { n: '雷射指示器', w: 1, h: 1, v: 2000, r: 2, buy: 3300, d: '腰射散布 -38%，會看到紅點', mod: { s: 'side', g: ['p9', 'bee', 'k4', 'sea', 'needle', 'horn', 'crab', 'eel', 'bull', 'whale', 'clam'], hip: .62, laser: 1 } },
  // 裝備
  ar1: { n: '輕型防彈衣', w: 2, h: 2, v: 1500, r: 1, buy: 2500, slot: 'armor', dur: 50 }, ar2: { n: '戰術背心', w: 2, h: 3, v: 5200, r: 2, buy: 8500, slot: 'armor', dur: 85 }, ar3: { n: '重型陶瓷甲', w: 3, h: 3, v: 14500, r: 4, buy: 24000, slot: 'armor', dur: 130 },
  he1: { n: '工地安全帽', vw: '帽簷遮住一點上方', w: 2, h: 2, v: 700, r: 0, buy: 1200, slot: 'helm', red: .25 }, he2: { n: '戰術頭盔', vw: '不遮視野', w: 2, h: 2, v: 4600, r: 2, buy: 7600, slot: 'helm', red: .5 },
  ar0: { n: '碼頭工作背心', w: 2, h: 2, v: 700, r: 0, buy: 1300, slot: 'armor', dur: 30 }, ar4: { n: '深潛突擊甲', w: 2, h: 3, v: 9200, r: 3, buy: 15000, slot: 'armor', dur: 106 }, ar5: { n: '鎮海重甲', w: 3, h: 3, v: 27000, r: 5, buy: 46000, slot: 'armor', dur: 165 },
  he3: { n: '防暴頭盔', vw: '面罩邊緣變暗', w: 2, h: 2, v: 2200, r: 1, buy: 3800, slot: 'helm', red: .36 }, he4: { n: '護目戰術盔', vw: '護目鏡框遮住四周', w: 2, h: 2, v: 7800, r: 3, buy: 13000, slot: 'helm', red: .58 }, he5: { n: '鐵面盔', vw: '只能從眼縫看出去', w: 2, h: 2, v: 13500, r: 4, buy: 23000, slot: 'helm', red: .67 }, he6: { n: '深海指揮盔', vw: '不遮視野', w: 2, h: 2, v: 25000, r: 5, buy: 43000, slot: 'helm', red: .75 },
  aed: { n: '救生電擊器', w: 2, h: 2, v: 5800, r: 2 }, vent: { n: '攜帶呼吸器', w: 2, h: 2, v: 9800, r: 3 }, cells: { n: '動力電池組', w: 3, h: 2, v: 7400, r: 2 }, carbon: { n: '碳纖板', w: 2, h: 2, v: 6200, r: 2 }, laptop: { n: '軍用筆電', w: 2, h: 2, v: 14500, r: 3 }, vdr: { n: '航行紀錄器', w: 2, h: 2, v: 21000, r: 4 },
  cutter: { n: '巡邏艇模型', w: 3, h: 2, v: 12500, r: 3 }, station: { n: '大型電台', w: 3, h: 2, v: 11000, r: 3 }, radar: { n: '攜帶雷達', w: 2, h: 3, v: 33000, r: 4 }, terminal: { n: '軍情終端機', w: 3, h: 2, v: 46000, r: 4 }, server: { n: '機密伺服器', w: 3, h: 2, v: 64000, r: 5 }, reactor: { n: '微型反應爐', w: 2, h: 3, v: 150000, r: 5 },
  bg1: { n: '帆布背包', w: 3, h: 3, v: 900, r: 0, buy: 1500, slot: 'bag', cap: [5, 4] }, bg2: { n: '登山背包', w: 4, h: 3, v: 4200, r: 2, buy: 7000, slot: 'bag', cap: [6, 6] }, bg3: { n: '遠征大背包', w: 4, h: 4, v: 11000, r: 3, buy: 18000, slot: 'bag', cap: [7, 8] },
};
for (const k in ITEMS) ITEMS[k].id = k;
// 子彈四級：同口徑都能裝。x 傷害倍率、pe 多出的穿甲、m 價錢倍率。1 級沿用原本的代號（舊存檔相容）
export const GRADE = [null, { x: 1, pe: 0, m: 1, r: 0 }, { x: 1.15, pe: .12, m: 2.5, r: 1 }, { x: 1.32, pe: .25, m: 5, r: 3 }, { x: 1.55, pe: .4, m: 10, r: 4 }];
export const AMMO = ['a9', 'a12', 'a556', 'a762'], grades = (id) => [id, id + '_2', id + '_3', id + '_4'];
for (const id of AMMO) { const b = ITEMS[id], n = b.n; for (const lv of [4, 3, 2, 1]) { const g = GRADE[lv], d = { ...b, n: `${lv}級${n}`, lv, cal: id, ic: id, r: g.r, v: Math.round(b.v * g.m), buy: Math.round(b.buy * g.m), d: `傷害 ×${g.x}${g.pe ? `，穿甲 +${g.pe * 100}%` : ''}` }; ITEMS[grades(id)[lv - 1]] = d; } }
// 槍皮：只用遊戲裡的錢買或抽，買到後每把槍都能套用。圖在 assets/skins
export const SKINS = {
  mist: { n: '海霧', r: 1, buy: 9000 }, olive: { n: '山林', r: 1, buy: 9000 }, dune: { n: '沙丘', r: 1, buy: 9000 }, rust: { n: '鏽船身', r: 2, buy: 22000 }, hazard: { n: '碼頭警示', r: 2, buy: 22000 }, ice: { n: '冰裂', r: 2, buy: 22000 },
  neon: { n: '夜市霓虹', r: 3, buy: 52000 }, cobalt: { n: '青花', r: 3, buy: 52000 }, floral: { n: '阿嬤花布', r: 3, buy: 52000 }, marble: { n: '黑金石', r: 4, buy: 130000 }, scale: { n: '翠鱗', r: 4, buy: 130000 }, lastboat: { n: '末班船夕照', r: 5, buy: 380000 },
};
// 刀型：模型在 js/blades.js，只有外觀不同，傷害和速度都一樣
export const KNIVES = { fish: { n: '魚刀', r: 1, buy: 15000 }, dagger: { n: '雙刃匕首', r: 2, buy: 30000 }, kukri: { n: '狗腿刀', r: 3, buy: 55000 }, claw: { n: '爪刀', r: 4, buy: 130000 }, tanto: { n: '和式短刀', r: 4, buy: 130000 }, fly: { n: '蝴蝶刀', r: 5, buy: 260000 } };
// 刀皮：花紋在 js/knives.js 現畫。h 刀柄顏色、m 金屬感
export const KSKINS = {
  barnacle: { n: '藤壺鏽', r: 1, buy: 8000, h: 0x4a3628 }, navy: { n: '水手藍', r: 1, buy: 8000, h: 0x1a2f4c }, marsh: { n: '濕地迷彩', r: 1, buy: 8000, h: 0x3a4228 }, weave: { n: '黑纖維', r: 2, buy: 20000, h: 0x202428 }, tiger: { n: '虎斑', r: 2, buy: 20000, h: 0x7a3a10 }, net: { n: '漁網', r: 2, buy: 20000, h: 0x0e4a50 },
  fold: { n: '千層鋼', r: 3, buy: 48000, h: 0x4a2c1a, m: 1 }, temper: { n: '回火藍', r: 4, buy: 120000, h: 0x20264a, m: 1 }, aurora: { n: '極光', r: 4, buy: 120000, h: 0x241a58, m: 1 }, wave: { n: '金浪', r: 5, buy: 350000, h: 0x6a1416, m: 1 },
};
export const ODDS = [[1, 52], [2, 28], [3, 14], [4, 4.8], [5, 1.2]], PITY = 40;
export const GUNS = ['main', 'main2', 'side']; // 數字鍵 1、2、4（3 是刀）
export const MSLOT = { muz: '槍口', opt: '瞄具', mag: '彈匣', grip: '握把', side: '側掛' }, MODIDS = Object.keys(ITEMS).filter((k) => ITEMS[k].mod), modFits = (gid, mid) => !!ITEMS[mid]?.mod?.g.includes(gid), modSlots = (gid) => Object.keys(MSLOT).filter((s) => MODIDS.some((m) => ITEMS[m].mod.s === s && modFits(gid, m)));
export const SLOTS = { main: '主武器 1', side: '手槍', main2: '主武器 2', helm: '頭盔', armor: '護甲', bag: '背包' };
export const SHOP = [['武器', ['p9', 'crab', 'bee', 'sea', 'k4', 'eel', 'clam', 'bull', 'whale', 'needle', 'horn']], ['改槍配件', ['sup', 'brake', 'choke', 'holo', 'x4', 'exmag', 'fmag', 'drum', 'vgrip', 'agrip', 'laser']], ['彈藥', AMMO.flatMap(grades)], ['防具與背包', ['ar0', 'ar1', 'ar2', 'ar4', 'ar3', 'ar5', 'he1', 'he3', 'he2', 'he4', 'he5', 'he6', 'bg1', 'bg2', 'bg3']], ['醫療', ['bandage', 'medkit', 'plate', 'pep']], ['門禁卡', ['keycard', 'goldcard']]];
export const BUYN = {}; for (const [id, n] of [['a9', 60], ['a556', 60], ['a12', 14], ['a762', 20]]) for (const q of grades(id)) BUYN[q] = n;
const modl = (k) => [['brake', 1.6], ['choke', 1], ['holo', 1.6], ['x4', .9], ['exmag', 1.5], ['fmag', 1.5], ['drum', .35], ['vgrip', 1.8], ['agrip', 1.5], ['laser', 1.5], ['sup', .8]].map(([id, w]) => [id, w * k]);
const junk = [['screw', 9], ['tape', 9], ['can', 9], ['bulb', 7], ['rope', 6]], tools = [['wrench', 8], ['drill', 6], ['battery', 5], ['radio', 4]], ammo = [['a9', 8], ['a556', 6], ['a12', 4], ['a762', 2]].flatMap(([id, w]) => grades(id).map((q, i) => [q, w * [.62, .25, .1, .03][i]])), med = [['aed', 1.6], ['vent', .8], ['bandage', 9], ['medkit', 4], ['plate', 5], ['pep', 5]];
// 容器：n 名稱、g 格子、c 件數、t 每件搜索秒數、l 掉落表 [物品, 權重]
export const BOX = {
  crate: { n: '武器箱', g: [6, 4], c: [2, 4], l: [['ar0', 1.6], ['he3', 1.4], ['ar4', .35], ['he4', .4], ['carbon', 1.4], ...ammo, ['p9', 4], ['bee', 3], ['sea', 3], ['k4', 1.6], ['crab', 1.6], ['eel', .9], ['clam', .8], ['bull', .6], ['whale', .4], ['needle', .5], ['horn', .2], ['plate', 4], ['ar1', 2], ['he2', 1], ['ar2', .8], ...modl(1)] },
  tool: { n: '工具櫃', g: [4, 4], c: [2, 4], l: [['cells', 2], ['carbon', 1.2], ['he1', 2], ...junk, ...tools, ['ram', 1.2], ['compass', .5], ['lamp', 4], ['engine', 1.6], ...modl(.35)] },
  safe: { n: '保險箱', g: [4, 3], c: [2, 3], l: [['manifest', 8], ['watch', 6], ['compass', 5], ['drive', 4], ['gold', 3.2], ['jade', 1.8], ['camera', 6], ['blueprint', .8], ['star', .28], ['keycard', 1.5], ['goldcard', .35], ['coin', 6], ['pearl', 2.4], ['ring', 1], ['crown', .12]] },
  desk: { n: '辦公桌', g: [4, 3], c: [1, 3], l: [['laptop', .5], ['coffee', 8], ['manifest', 5], ['tape', 6], ['ram', 3], ['camera', 2], ['bandage', 4], ['watch', .7], ['keycard', 1], ['radio', 3], ['lighter', 5], ['coin', 2]] },
  carton: { n: '紙箱', g: [4, 3], c: [1, 3], l: [...junk, ['coffee', 4], ['whisky', 1.5], ['bandage', 3], ['drill', 2], ['bg1', .8], ['toy', 1.5], ['umbrella', 3]] },
  chest: { n: '走私木箱', g: [5, 4], c: [2, 4], l: [['cutter', .6], ['station', .8], ['vdr', .25], ['whisky', 7], ['camera', 5], ['coffee', 6], ['manifest', 5], ['compass', 2.4], ['gpu', 2.4], ['gold', .9], ['jade', .6], ['bg2', 1], ['spyglass', 3], ['chart', 1.8], ['lamp', 4], ['teapot', 2], ['dagger', .5], ['wheel', .9], ...modl(.25)] },
  med: { n: '急救箱', g: [4, 2], c: [2, 3], l: med }, server: { n: '伺服器機櫃', g: [5, 4], c: [3, 4], l: [['server', .35], ['laptop', 2], ['terminal', .3], ['ram', 8], ['gpu', 6], ['drive', 6], ['blueprint', 1.6], ['core', .5], ['chip', 6]] },
  // 2026-12-26 新容器（位置在 spots.js，由 tools/tests 的 spots 情境算出來）
  trash: { n: '垃圾桶', g: [4, 4], c: [1, 3], l: [...junk, ['umbrella', 7], ['lighter', 2.5], ['toy', 1.4], ['bandage', 3], ['coin', .8], ['ring', .08]] },
  locker: { n: '置物櫃', g: [4, 5], c: [1, 4], l: [['ar0', 2], ['he3', 1], ['aed', 1], ['umbrella', 6], ['lighter', 6], ['coffee', 5], ['radio', 4], ['bandage', 5], ['pep', 4], ['p9', 2], ['crab', .6], ['ar1', 1.5], ['he1', 2], ['bg1', 2], ['watch', 1], ['satphone', 1.5], ['keycard', .5], ...modl(.3)] },
  file: { n: '檔案櫃', g: [5, 3], c: [1, 3], l: [['manifest', 9], ['tape', 6], ['coffee', 4], ['coin', 3], ['chart', 2.4], ['drive', 1.4], ['keycard', 1.4], ['blueprint', .5]] },
  fridge: { n: '冰箱', g: [4, 5], c: [2, 4], l: [['can', 12], ['coffee', 7], ['whisky', 5], ['pep', 6], ['bandage', 2], ['pearl', .5]] },
  cooler: { n: '保冷箱', g: [4, 3], c: [1, 3], l: [['can', 11], ['whisky', 5], ['rope', 5], ['pep', 4], ['pearl', 1.8], ['gold', .5]] },
  suit: { n: '行李箱', g: [5, 4], c: [2, 4], l: [['umbrella', 5], ['lighter', 6], ['camera', 5], ['toy', 4], ['whisky', 5], ['watch', 2.6], ['coin', 4], ['teapot', 2.4], ['pearl', 1.4], ['ring', .5], ['violin', .35], ['dagger', .4]] },
  mil: { n: '軍規氣密箱', g: [6, 4], c: [2, 4], l: [['ar4', .9], ['he4', 1], ['he5', .35], ['ar5', .1], ['he6', .12], ['laptop', 2], ['radar', .6], ['terminal', .35], ['station', 1.4], ['vdr', .8], ['reactor', .05], ['satphone', 7], ['chip', 5], ['radio', 6], ['plate', 6], ['medkit', 4], ['a556_3', 2.4], ['a762_3', 1.6], ['a9_3', 2.4], ['drive', 2.4], ['ar2', 1.6], ['he2', 1.8], ['k4', 1.2], ['eel', .8], ['bull', .7], ['whale', .5], ['clam', .5], ['needle', .5], ['horn', .25], ['blueprint', .9], ['ar3', .3], ...modl(1.1)] },
  jewel: { n: '珠寶櫃', g: [4, 3], c: [2, 3], l: [['coin', 9], ['lighter', 5], ['watch', 6], ['pearl', 4.5], ['ring', 2.2], ['jade', 1.4], ['dagger', 1.1], ['crown', .22], ['star', .3]] },
  art: { n: '藝術品木箱', g: [7, 5], c: [1, 2], l: [['cutter', 3], ['clock', 8], ['tv', 8], ['teapot', 7], ['wheel', 6], ['bust', 4], ['horse', 3.4], ['vase', 3.2], ['violin', 1.3], ['mask', 1], ['painting', .4]] },
  vault: { n: '大金庫', g: [7, 6], c: [3, 4], l: [['terminal', .5], ['server', .4], ['reactor', .14], ['vdr', 1.2], ['gold', 8], ['manifest', 5], ['drive', 5], ['coin', 6], ['ring', 2.6], ['jade', 2.4], ['mask', 1.2], ['vase', 1.6], ['crown', .4], ['goldbox', .35], ['painting', .35], ['star', .5], ['keycard', 2]] },
  body: { n: '遺體', g: [7, 6], c: [0, 0], l: [] },
};
export const TASKS = [
  { id: 'out1', t: '活著回來', d: '成功撤離 1 次', k: 'out', n: 1, m: 3000, it: [['bandage', 3]] },
  { id: 'open10', t: '翻箱倒櫃', d: '搜索 10 個容器', k: 'box', n: 10, m: 3500, it: [['bg1', 1]] },
  { id: 'kill6', t: '清理行動', d: '擊倒 6 名敵人', k: 'kill', n: 6, m: 5000, it: [['a556', 60]] },
  { id: 'val', t: '像樣的一趟', d: '單場帶出價值 20,000 的物資', k: 'val', n: 20000, m: 6000, it: [['plate', 2]] },
  { id: 'head5', t: '精準射手', d: '爆頭擊倒 5 名敵人', k: 'head', n: 5, m: 7000, it: [['he2', 1]] },
  { id: 'server', t: '斷線', d: '用門禁卡打開任一間刷卡房', k: 'server', n: 1, m: 10000, it: [['ar2', 1]] },
  { id: 'boss', t: '擒賊先擒王', d: '擊倒任一張地圖的頭目', k: 'boss', n: 1, m: 15000, it: [['k4', 1]] },
  { id: 'big', t: '最後一班船', d: '單場帶出價值 80,000 的物資', k: 'val', n: 80000, m: 40000, it: [['bg3', 1]] },
];
export const UPG = {
  stash: { n: '倉庫擴充', d: ['10×10 格', '10×14 格', '10×18 格', '10×24 格'], c: [8000, 22000, 50000], v: [10, 14, 18, 24] },
  safe: { n: '安全箱', d: ['2×1 格', '2×2 格', '3×2 格', '3×3 格'], c: [12000, 35000, 90000], v: [[2, 1], [2, 2], [3, 2], [3, 3]] },
  hand: { n: '搜索訓練', d: ['標準速度', '快 20%', '快 40%', '快 55%'], c: [6000, 18000, 45000], v: [1, .8, .6, .45] },
  body: { n: '體能訓練', d: ['體力 100', '體力 125', '體力 150', '體力 180'], c: [5000, 15000, 40000], v: [100, 125, 150, 180] },
};
export const MODES = { easy: { n: '普通行動', d: '敵人較少、反應較慢', fee: 0, hp: 1, dmg: .4, react: 1.5, loot: 1, time: 720, per: 1900, gang: .8, back: 150 }, hard: { n: '機密行動', d: '敵人更強更多，稀有物資機率大增，入場費 5,000', fee: 5000, hp: 1.2, dmg: .66, react: .95, loot: 2.4, time: 660, per: 1540, gang: .35, back: 110 } };
// 敵人：sk 角色模型、g 可能武器、ar 護甲、sp 散布倍率
export const FOE = {
  scav: { n: '拾荒者', sk: ['scav1', 'scav2'], hp: 75, g: ['p9', 'p9', 'bee', 'sea', 'crab'], ar: 0, sp: 1.6, xp: 1 }, guard: { n: '保全', sk: ['guard1', 'guard2'], hp: 95, g: ['bee', 'k4', 'bee', 'k4', 'eel', 'clam'], ar: 35, vest: 1, sp: 1.15 },
  rival: { n: '敵對行動員', sk: ['rival1', 'rival2'], hp: 100, g: ['k4', 'k4', 'sea', 'eel', 'bull', 'clam'], ar: 70, vest: 2, helm: 1, sp: .9 }, boss: { n: '頭目', sk: ['boss'], hp: 380, g: ['k4', 'whale', 'bull'], ar: 130, vest: 2, helm: 1, sp: .8 },
};
