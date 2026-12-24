/* 灵犀公寓 主程序（进楼时加载）*/

/* =========================================================================
   窗边花盆农场 v2  ——  4×4 花盆架：播种 / 浇水 / 收获 / 出售
   ========================================================================= */

const ASSET = {
 "assets/scene.jpg": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/GDfkb3T5loSplUxplCSc2J2ynue",
 "assets/pot-plain.png": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/B17ybIoGcoNdAHxWB5xcM32Zn8e",
 "assets/pot-gold.png": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/Psd5b0GkAoOsNfxji9EcDVWynmJ",
 "assets/mut-jade.png": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/LF1hbVxL7ovVxHxDDPscy8Z3nse",
 "assets/mut-crystal.png": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/GheebYiZioMqgIx4qxicr9iqn0b",
 "assets/mut-flame.png": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/ELpvbDo4woaZQvxguvXcZYU6nMS",
 "assets/cabbage-1.png": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/HthGb1E4koBA7Tx6u84cHHOyntb",
 "assets/cabbage-2.png": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/FZsebxqyJoxmvFxDIOYcWdHwngD",
 "assets/cabbage-3.png": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/G728bd6eOoV7IcxWtZ5cLPODnLg",
 "assets/potato-1.png": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/VM0WbWAcmoeGTix2898cFRjLnsb",
 "assets/potato-2.png": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/B8Kwb1PJAoRRy6xVDPXc92oZnwc",
 "assets/potato-3.png": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/WlpcbpR30ofoA8xfLrVcyhsanBg",
 "assets/tomato-1.png": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/H41XbRtrKotkkTx9BS9ctUchnDb",
 "assets/tomato-2.png": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/Af57b63WoowjHWxSIUTc3dx8nIf",
 "assets/tomato-3.png": "https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/Ex7dbt2ZNoymLSxQJbkcM9X2ntJ"
};

/* ---------- 1. 作物 ---------- */
const CROPS = {
  cabbage: {name:'白菜', seed:1,  unit:1.2, total:60,  yieldMin:2, yieldMax:3, icon:ASSET['assets/cabbage-3.png'],
            mutName:'翡翠白菜', mutIcon:ASSET['assets/mut-jade.png']},
  potato:  {name:'土豆', seed:10, unit:13,  total:300, yieldMin:2, yieldMax:3, icon:ASSET['assets/potato-3.png'],
            mutName:'水晶土豆', mutIcon:ASSET['assets/mut-crystal.png']},
  tomato:  {name:'番茄', seed:50, unit:70,  total:900, yieldMin:1, yieldMax:2, icon:ASSET['assets/tomato-3.png'],
            mutName:'烈焰番茄', mutIcon:ASSET['assets/mut-flame.png']}
};
const CROP_KEYS = ['cabbage','potato','tomato'];
const CROP_EMOJI = { cabbage:'🥬', potato:'🥔', tomato:'🍅' };
const MOIST_SEC = 180;             // 一次浇水够长 3 分钟
const SAVE_KEY = 'lingxi_balcony_v1';

/* ---------- 后端地址：?api=https://xxx 或 window.LINGXI_API，留空=纯本地试玩 ---------- */
const API_BASE = String(
  (new URLSearchParams(location.search).get('api') || window.LINGXI_API || '')
).replace(/\/+$/, '');
const ONLINE = !!API_BASE;

/* ---------- 2. 花盆架布局（据背景图测量，单位：场景宽/高的百分比） ---------- */
// 逐格测量：每排因透视不同，四列中心位置有位移
const CELL_X = [
  [13.7, 36.3, 56.6, 77.2],
  [14.3, 36.2, 56.6, 77.3],
  [16.0, 36.8, 55.6, 75.2],
  [17.0, 37.0, 55.3, 74.0]
];
const CELL_Y = [32.9, 51.4, 66.9, 80.4];   // 每排盆底基线
const POT_W = 11.8;                        // 盆宽（占场景宽）

/* ---------- 3. 状态 ---------- */
/* 第 79 版：灵犀币显示统一格式，最多保留两位小数（整数不带 .00） */
function fmtCoin(n){
  var v = +n || 0;
  var r = Math.round(v * 100) / 100;
  if (Math.abs(r - Math.round(r)) < 1e-9) return String(Math.round(r));
  return r.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
}
try{ window.__fmtCoin = fmtCoin; }catch(e){}
const N = 16;
/* 第 65 版：自动浇水道具 —— 拥有 1 件以上，作物永远保持 100% 水分，不需要浇水 */
const AUTO_WATER = ()=> !!(state && state.tools && (+state.tools.autoWater || 0) > 0);
let state = {
  coins: 100,
  bag: {cabbage:0, potato:0, tomato:0},
  seeds: {cabbage:0, potato:0, tomato:0},   // 背包种子库存
  seed: 'cabbage',
  plots: Array.from({length:N},()=>({crop:null, growth:0, moist:0})),
  muted: false,
  mut: [],           // 异变记录 [{k, score, t}]
  user: {room:null, roomName:'', mates:[], shareOpen:false, applicants:[], gangName:'', pots:null, lingxi:false},    // 入住信息
  board: {cabbage:0, potato:0, tomato:0},      // 展示栏上卡片的分数
  tools: {autoWater:0},                        // 第 65 版：自动浇水等道具
  friends: [],                                 // 好友房号
  friendOut: [],                               // 我发出、等对方同意的申请 {id,due}
  friendIn: [],                                // 别人申请加我 {id,t}
  visitors: [],                                // 最近来访 {id,t}
  pos: 'lobby',                                // 上次所在的界面
  nb: {}                                       // 邻居家状态（偷菜标记等）
};
let PLOTS = [];                 // 当前正在查看的 16 个花盆（自己 / 邻居）
function idx(r,c){ return r*4 + c; }
function isSpecial(i){ return i < 4; }

/* ---------- 金纹盆：锁位 + 随机增益 ---------- */
/* 第 77 版：左1 = 2000 灵犀币买断 / 左2 左3 = 帮派认证 / 左4 = 灵犀专属 */
const POT_DEFAULT_LOCKS = ['coin', 'gang', 'gang', 'lingxi'];
const POT_COIN_FEE = 2000;
const BUFFS = {
  double:  {name:'产量翻倍', icon:'🌾', desc:'这一盆收获时产量 ×2'},
  mut:     {name:'必定异变', icon:'🍀', desc:'这一盆收获必定异变，还能抽高分'},
  instant: {name:'立刻成熟', icon:'⚡', desc:'种下就熟，马上可以收'},
  fast:    {name:'成熟减半', icon:'⏩', desc:'生长时间只要一半'},
  nosteal: {name:'无法被偷', icon:'🛡', desc:'别人来串门偷不走这一盆'},
  nowater: {name:'无需浇水', icon:'💤', desc:'不用浇水也会一直长'}
};
const BUFF_KEYS = Object.keys(BUFFS);

function potLock(i){
  const list = (state.user && Array.isArray(state.user.pots)) ? state.user.pots : null;
  if(list && list[i] && list[i].lock) return list[i].lock;
  return POT_DEFAULT_LOCKS[i] || 'open';
}
function potPaid(i){
  const list = (state.user && Array.isArray(state.user.pots)) ? state.user.pots : null;
  return !!(list && list[i] && list[i].paid);
}
function entLingxi(){
  const u = state.user || {};
  return (u.entLingxi != null) ? !!u.entLingxi : !!u.lingxi;
}
function entGang(){
  const u = state.user || {};
  if(u.entGang != null) return !!u.entGang;
  return !!gangNameOf();
}
function potUnlocked(i){
  const lk = potLock(i);
  if(lk === 'open') return true;
  if(lk === 'coin') return potPaid(i);              // 2000 币买断：只认已购，不认身份
  if(lk === 'gang') return entGang() || entLingxi(); // 帮派盆：同住有人认证帮派 / 有灵犀身份
  if(lk === 'lingxi') return entLingxi();            // 灵犀专属：同住有人是灵犀身份
  return true;
}
function potReqText(i){
  const lk = potLock(i);
  if(lk === 'coin') return potPaid(i) ? '' : `🪙${POT_COIN_FEE}`;
  if(lk === 'gang') return '🏯帮派';
  if(lk === 'lingxi') return '✨灵犀';
  return '';
}
function gangNameOf(){
  const g = (state.user && state.user.gangName) ? String(state.user.gangName).trim() : '';
  return g;
}
function gangLineHtml(){
  const g = gangNameOf();
  return g ? `<div class="gangline">🏯 ${escapeHtml(g)}</div>` : '<div class="gangline"></div>';
}
function showBuff(key){
  const b = BUFFS[key];
  if(!b) return;
  document.getElementById('buffTitle').textContent = `${b.icon} 金纹盆 · ${b.name}`;
  document.getElementById('buffDesc').textContent = b.desc + '。这只盆每次播种都会重新随机一种效果。';
  maskEl.classList.add('show');
  document.getElementById('buffSheet').classList.add('show');
}
function lockedPotTip(i){
  const lk = potLock(i);
  SFX.no();
  if(lk === 'coin'){
    openPotBuy(i);
  }else if(lk === 'gang'){
    toast('这只金纹盆要认证帮派后解锁 🏯');
    openGangSheet();
  }else{
    toast('这只金纹盆是灵犀专属，拥有灵犀身份才能解锁 ✨');
  }
  return true;
}

/* 第 77 版：左 1 金纹盆 —— 2000 灵犀币一次性买断 */
let potBuyIdx = 0;
function openPotBuy(i){
  potBuyIdx = i;
  const have = Math.max(0, +state.coins || 0);
  const gap = POT_COIN_FEE - have;
  const desc = document.getElementById('potBuyDesc');
  if(desc) desc.innerHTML =
    `第一排左起第 ${i + 1} 只是<b>灵犀币金纹盆</b>：一次性支付 <b>${POT_COIN_FEE}</b> 灵犀币即可永久解锁，` +
    `之后这一盆每次播种都会随机触发一种增益（产量翻倍 / 必定异变 / 立刻成熟 / 成熟减半 / 无法被偷 / 无需浇水）。<br><br>` +
    `当前余额：<b>${fmtCoin(have)}</b> 灵犀币` +
    (gap > 0 ? `<br><span style="color:#C0392B">还差 ${fmtCoin(gap)} 灵犀币，去卖点作物或兑换再来～</span>` : `<br>解锁后余额：<b>${fmtCoin(have - POT_COIN_FEE)}</b>`);
  const btn = document.getElementById('potBuyGo');
  if(btn) btn.textContent = (gap > 0 ? '灵犀币不够' : `花 ${POT_COIN_FEE} 解锁`);
  maskEl.classList.add('show');
  document.getElementById('potBuySheet').classList.add('show');
  beep(620, .09, 'sine', .04);
}
function closePotBuy(){
  document.getElementById('potBuySheet').classList.remove('show');
  if(!document.getElementById('sheet').classList.contains('show') &&
     !document.getElementById('roomSheet').classList.contains('show') &&
     !document.getElementById('gangSheet').classList.contains('show') &&
     !document.getElementById('buffSheet').classList.contains('show')) maskEl.classList.remove('show');
}
async function buyPotNow(){
  if(potUnlocked(potBuyIdx)) return closePotBuy();
  if((+state.coins || 0) < POT_COIN_FEE){ SFX.no(); return toast(`还差 ${fmtCoin(POT_COIN_FEE - (+state.coins || 0))} 灵犀币`); }
  const btn = document.getElementById('potBuyGo');
  const old = btn ? btn.textContent : '';
  if(btn){ btn.disabled = true; btn.textContent = '解锁中…'; }
  try{
    if(ONLINE){
      const d = await api('POST', '/pots/buy', { i: potBuyIdx });
      state.coins = +d.coins || 0;
      if(Array.isArray(d.pots)) state.user.pots = d.pots;
      renderCoins(true);
      paintAll();
      closePotBuy();
      toast(`🪙 金纹盆解锁成功，余额 ${fmtCoin(state.coins)}；种下去就会随机出增益 ✨`);
      SFX.mut();
    }else{
      state.coins -= POT_COIN_FEE;
      const pots = Array.isArray(state.user.pots) ? state.user.pots.slice() : POT_DEFAULT_LOCKS.map((lock, k)=>({i:k, lock}));
      while(pots.length < 4) pots.push({ i: pots.length, lock: POT_DEFAULT_LOCKS[pots.length] || 'open' });
      pots[potBuyIdx] = Object.assign({}, pots[potBuyIdx], { i: potBuyIdx, lock: 'coin', paid: true });
      state.user.pots = pots;
      save(); renderCoins(true); paintAll(); closePotBuy();
      toast(`🪙 金纹盆解锁成功，余额 ${fmtCoin(state.coins)}（本地试玩）`);
      SFX.mut();
    }
  }catch(e){
    SFX.no();
    toast(e.message || '解锁失败，稍后再试');
  }finally{
    if(btn){ btn.disabled = false; btn.textContent = old || `花 ${POT_COIN_FEE} 解锁`; }
  }
}
function openGangSheet(){
  maskEl.classList.add('show');
  document.getElementById('gangSheet').classList.add('show');
  beep(560,.09,'sine',.04);
}
document.getElementById('gangClose').addEventListener('click', ()=>{
  document.getElementById('gangSheet').classList.remove('show');
  if(!document.getElementById('sheet').classList.contains('show') &&
     !document.getElementById('roomSheet').classList.contains('show')) maskEl.classList.remove('show');
});
document.getElementById('gangGo').addEventListener('click', ()=>{
  document.getElementById('gangSheet').classList.remove('show');
  maskEl.classList.remove('show');
  if(!ONLINE && !state.user.gangName){
    state.user.gangName = '试玩帮派';
    save(); renderRoom();
    toast('本地试玩版已临时解锁；线上认证通过后会写入帮派名');
  }else{
    toast('填完表后等待审核，通过就会显示你的帮派名');
  }
});
document.getElementById('rsGang').addEventListener('click', ()=>openGangSheet());
(function(){
  const demo = document.getElementById('lingxiDemo');
  if(ONLINE){ demo.style.display = 'none'; return; }   // 线上必须由运营在后台开通
  demo.addEventListener('click', ()=>{
    state.user.lingxi = true;
    save(); renderRoom(); paintAll();
    document.getElementById('gangSheet').classList.remove('show');
    maskEl.classList.remove('show');
    toast('试玩：灵犀身份已开通，帮派盆 + 灵犀专属盆解锁（左1 仍需 2000 币） ✨');
  });
})();
document.getElementById('gangBtn').addEventListener('click', ()=>openGangSheet());
document.getElementById('buffClose').addEventListener('click', ()=>{
  document.getElementById('buffSheet').classList.remove('show');
  maskEl.classList.remove('show');
});
document.getElementById('potBuyGo').addEventListener('click', buyPotNow);
document.getElementById('potBuyClose').addEventListener('click', closePotBuy);

function load(){
  if(ONLINE){
    try{
      const d = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      if(CROPS[d.seed]) state.seed = d.seed;
      state.muted = !!d.muted;
      if(typeof d.pos === 'string') state.pos = d.pos;
    }catch(e){}
    return;
  }
  try{
    const raw = localStorage.getItem(SAVE_KEY);
    if(!raw) return;
    const d = JSON.parse(raw);
    if(!d || !Array.isArray(d.plots)) return;
    state.coins = d.coins ?? 100;
    state.bag = Object.assign({cabbage:0,potato:0,tomato:0}, d.bag||{});
    state.seeds = Object.assign({cabbage:0,potato:0,tomato:0}, d.seeds||{});
    state.seed = CROPS[d.seed] ? d.seed : 'cabbage';
    state.muted = !!d.muted;
    state.mut = Array.isArray(d.mut) ? d.mut.filter(m=>CROPS[m.k]&&m.score>0).slice(0,200) : [];
    if(d.user && d.user.room) state.user = {room:d.user.room, roomName:d.user.roomName||d.user.name||'我的小窝',
      mates:Array.isArray(d.user.mates)?d.user.mates:[], shareOpen:!!d.user.shareOpen,
      applicants:Array.isArray(d.user.applicants)?d.user.applicants:[],
      gangName: typeof d.user.gangName === 'string' ? d.user.gangName : '',
      pots: Array.isArray(d.user.pots) ? d.user.pots : null,
      lingxi: !!d.user.lingxi};
    if(d.tools && typeof d.tools === 'object') state.tools = {autoWater: Math.max(0, Math.round(+d.tools.autoWater || 0))};
    if(d.board) state.board = Object.assign({cabbage:0,potato:0,tomato:0}, d.board);
    if(typeof d.pos === 'string') state.pos = d.pos;
    if(Array.isArray(d.friends)) state.friends = d.friends.filter(x=>typeof x === 'string').slice(0,60);
    if(Array.isArray(d.friendOut)) state.friendOut = d.friendOut.filter(o=>o&&o.id).slice(0,20);
    if(Array.isArray(d.friendIn)) state.friendIn = d.friendIn.filter(o=>o&&o.id).slice(0,20);
    if(Array.isArray(d.visitors)) state.visitors = d.visitors.filter(o=>o&&o.id).slice(0,12);
    if(d.nb && typeof d.nb === 'object') state.nb = d.nb;
    state.plots = d.plots.slice(0,N).map(p=>{
      const crop = CROPS[p.crop] ? p.crop : null;
      const total = crop ? CROPS[crop].total : 0;
      let growth = Math.max(0, Math.min(total || 0, +p.growth || 0));
      if (crop && total - growth < RIPE_EPS) growth = total;   // 老数据差一点点也算熟
      return {
        crop, growth, moist: Math.max(0, Math.min(100, +p.moist || 0)),
        buff: (p.buff && BUFFS[p.buff]) ? p.buff : null
      };
    });
    while(state.plots.length < N) state.plots.push({crop:null,growth:0,moist:0});
    if(AUTO_WATER()) state.plots.forEach(p=>{ if(p.crop) p.moist = 100; });
    const dt = Math.min(90, Math.max(0,(Date.now() - (d.at||Date.now()))/1000));
    if(dt > 0.5){
      state.plots.forEach(p=>{
        if(!p.crop) return;
        const total = CROPS[p.crop].total;
        const freeWater = p.buff === 'nowater' || AUTO_WATER();
        const grow = freeWater
          ? Math.min(dt, total - p.growth)
          : Math.min(dt, p.moist/100*MOIST_SEC, total - p.growth);
        if(grow > 0){
          p.growth += grow;
          if(!freeWater) p.moist = Math.max(0, p.moist - grow/MOIST_SEC*100);
          if(total - p.growth < RIPE_EPS) p.growth = total;
        }
      });
    }
  }catch(e){}
}
function save(){
  if(ONLINE){
    try{ localStorage.setItem(SAVE_KEY, JSON.stringify({seed:state.seed, muted:state.muted, pos:state.pos})); }catch(e){}
    return;
  }
  try{
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      coins:state.coins, bag:state.bag, seeds:state.seeds, seed:state.seed, muted:state.muted, mut:state.mut, tools:state.tools,
      user:state.user, board:state.board, pos:state.pos, nb:state.nb, friends:state.friends,
      friendOut:state.friendOut, friendIn:state.friendIn, visitors:state.visitors,
      plots:state.plots.map(p=>({crop:p.crop, growth:+p.growth.toFixed(1), moist:+p.moist.toFixed(1)})),
      at:Date.now()
    }));
  }catch(e){}
}

/* ---------- 4. 音效 ---------- */
let actx=null;
function beep(f,dur,type,vol){
  if(state.muted) return;
  try{
    if(!actx) actx=new (window.AudioContext||window.webkitAudioContext)();
    const o=actx.createOscillator(), g=actx.createGain();
    o.type=type||'sine'; o.frequency.value=f;
    g.gain.setValueAtTime(vol||.07, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime+dur);
    o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime+dur);
  }catch(e){}
}
const SFX={
  plant(){ beep(520,.12,'sine',.06); setTimeout(()=>beep(700,.12,'sine',.05),80); },
  water(){ beep(900,.08,'sine',.045); setTimeout(()=>beep(680,.1,'sine',.04),70); },
  harvest(){ beep(660,.1,'triangle',.06); setTimeout(()=>beep(880,.1,'triangle',.05),80); setTimeout(()=>beep(1040,.15,'triangle',.05),160); },
  coin(){ beep(1046,.07,'square',.035); setTimeout(()=>beep(1318,.1,'square',.03),65); },
  no(){ beep(180,.14,'sine',.05); },
  mut(){ beep(880,.08,'triangle',.06); setTimeout(()=>beep(1108,.09,'triangle',.055),80);
         setTimeout(()=>beep(1318,.09,'triangle',.05),160); setTimeout(()=>beep(1760,.22,'triangle',.05),240); }
};

/* ---------- 5. 渲染 ---------- */
const stageEl = document.getElementById('stage');
const cellsEl = document.getElementById('cells');
const coinNumEl = document.getElementById('coinNum');
const coinBoxEl = document.getElementById('coinBox');
const seedbarEl = document.getElementById('seedbar');
const bagCountEl = document.getElementById('bagCount');
const bubbleEl = document.getElementById('bubble');
const cellEls = [];

function buildCells(){
  cellsEl.innerHTML='';
  for(let r=0;r<4;r++){
    for(let c=0;c<4;c++){
      const i = idx(r,c);
      const el = document.createElement('div');
      el.className = 'cell empty';
      el.dataset.i = i;
      el.style.left = CELL_X[r][c] + '%';
      el.style.top  = CELL_Y[r] + '%';
      el.style.width = POT_W + '%';
      el.style.zIndex = 10 + r*3;
      el.innerHTML = `
        <div class="shadow"></div>
        <img class="pot" src="${isSpecial(i)?'https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/Psd5b0GkAoOsNfxji9EcDVWynmJ':'https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/B17ybIoGcoNdAHxWB5xcM32Zn8e'}" alt="">
        <span class="badge"></span>
        <span class="lockicon"></span>
        <span class="reqtag"></span>
        <span class="buff"></span>
        <div class="bar"><i></i></div>
        <div class="hit"></div>`;
      el.addEventListener('click', ()=>onCell(i, el));
      cellsEl.appendChild(el);
      cellEls[i] = {
        root: el,
        pot: el.querySelector('.pot'),
        bar: el.querySelector('.bar'),
        barFill: el.querySelector('.bar i'),
        badge: el.querySelector('.badge'),
        buff: el.querySelector('.buff'),
        lock: el.querySelector('.lockicon'),
        req: el.querySelector('.reqtag'),
        plant: null
      };
      cellEls[i].buff.addEventListener('click', ev=>{
        ev.stopPropagation();
        const p = PLOTS[i];
        if(p && p.buff) showBuff(p.buff);
      });
    }
  }
}

function buildSeeds(){
  if(!seedbarEl) return;   // 第20版：阳台种子栏已移除
  seedbarEl.innerHTML = CROP_KEYS.map(k=>{
    const c = CROPS[k];
    return `<div class="seed" data-k="${k}">
      <div class="pic"><img src="${c.icon}" alt=""></div>
      <div class="info"><div class="nm">${c.name}</div><div class="pr"><img class="ic" src="https://media.doubao.com/space/api/box/stream/download/all_by_mount_point/YurFb12fpoeNfCxpxX3c6Q5mnfT" alt=""><span>${c.seed}</span></div></div>
    </div>`;
  }).join('');
  seedbarEl.querySelectorAll('.seed').forEach(el=>{
    el.addEventListener('click', ()=>{
      const k = el.dataset.k;
      if(state.coins < CROPS[k].seed){ SFX.no(); toast('灵犀币不够啦，先卖点作物吧～'); return; }
      state.seed = k; renderSeeds(); beep(600,.08,'sine',.045);
      toast(`已选中${CROPS[k].name}，点空花盆就能种下～`);
    });
  });
  renderSeeds();
}
function renderSeeds(){
  if(!seedbarEl) return;   // 第20版：阳台种子栏已移除，这里安全退出
  seedbarEl.querySelectorAll('.seed').forEach(el=>{
    const k = el.dataset.k;
    el.classList.toggle('on', state.seed===k);
    el.classList.toggle('poor', state.coins < CROPS[k].seed);
  });
}
function renderCoins(pop){
  coinNumEl.textContent = fmtCoin(state.coins);
  const gcn = document.getElementById('ghCoinNum'); if(gcn) gcn.textContent = fmtCoin(state.coins);
  if(pop){ coinBoxEl.classList.remove('pop'); void coinBoxEl.offsetWidth; coinBoxEl.classList.add('pop'); }
}
function renderBag(){
  const n = Object.values(state.bag).reduce((a,b)=>a+b,0);
  bagCountEl.textContent = n;
  bagCountEl.classList.toggle('zero', n===0);
}

const RIPE_EPS = 0.5;              // 差这么点就算熟，避免「看着熟了收不了」
function isRipe(p){
  if(!p || !p.crop || !CROPS[p.crop]) return false;
  return p.growth >= CROPS[p.crop].total - RIPE_EPS;
}
function stageOf(p){
  if(!p.crop) return 0;
  const r = p.growth / CROPS[p.crop].total;
  if(p.growth >= CROPS[p.crop].total - RIPE_EPS) return 3;
  if(r >= 0.45) return 2;
  return 1;
}

function paintCell(i){
  const p = PLOTS[i], el = cellEls[i];
  if(!el) return;
  if(!p.crop){
    const lk = isSpecial(i) && !potUnlocked(i);
    el.root.className = 'cell empty' + (lk ? ' locked' : '');
    if(el.lock){
      const txt = lk ? '🔒' : '';
      if(el._lock !== txt){ el._lock = txt; el.lock.textContent = txt; }
    }
    if(el.req){
      const req = lk ? potReqText(i) : '';
      if(el._req !== req){ el._req = req; el.req.textContent = req; }
      el.req.style.display = req ? 'flex' : 'none';
    }
    if(el.plant){ el.plant.remove(); el.plant=null; }
    if(el._badge){ el._badge=''; el.badge.textContent=''; }
    if(el._w !== 0){ el._w = 0; el.barFill.style.transform='scaleX(0)'; }
    el._cls = 'cell empty';
    return;
  }
  const ripe = isRipe(p);
  const st = stageOf(p);
  const key = p.crop+st;
  // 不仅比对缓存 key，还要求图片节点真的还在、且没加载失败，
  // 否则会出现「种下去了但盆里空着」的情况
  if(el.root.dataset.art !== key || !el.plant || !el.plant.isConnected){
    el.root.dataset.art = key;
    if(el.plant) el.plant.remove();
    if(el.fallback){ el.fallback.remove(); el.fallback = null; }
    const img = document.createElement('img');
    img.className = 'plant';
    img.alt = '';
    img.onerror = ()=>{
      // 贴图挂了就用文字兜底，绝不留一个空盆
      img.style.display = 'none';
      if(!el.fallback || !el.fallback.isConnected){
        const f = document.createElement('span');
        f.className = 'plantfallback';
        f.textContent = { 1:'🌱', 2:'🌿', 3:'🥬' }[st] || '🌱';
        el.root.insertBefore(f, el.root.querySelector('.badge'));
        el.fallback = f;
      }
    };
    img.src = ASSET['assets/'+p.crop+'-'+st+'.png'];
    el.root.insertBefore(img, el.root.querySelector('.badge'));
    el.plant = img;
  }
  let cls = 'cell s'+st + (ripe ? ' ripe' : ' growing');
  const autoW = AUTO_WATER();
  if(!ripe && p.moist <= 0.5 && p.buff !== 'nowater' && !autoW) cls += ' thirsty';
  if(p.stolen && visiting) cls += ' stolen';
  if(p.buff) cls += ' hasbuff';
  if(p.buff === 'nowater') cls += ' nowater';
  if(el._lock){ el._lock = ''; if(el.lock) el.lock.textContent = ''; }
  if(el.req && el._req !== ''){ el._req = ''; el.req.textContent = ''; el.req.style.display = 'none'; }
  if(el._cls !== cls){ el._cls = cls; el.root.className = cls; }
  const needWater = p.buff !== 'nowater' && !autoW && p.moist <= 0.5;
  const badgeTxt = visiting
    ? (p.stolen ? '🙈' : (ripe ? '✨' : (needWater ? '💧' : '')))
    : (ripe ? '✓' : (needWater ? '💧' : ''));
  if(el._badge !== badgeTxt){ el._badge = badgeTxt; el.badge.textContent = badgeTxt; }
  const buffIcon = p.buff && BUFFS[p.buff] ? BUFFS[p.buff].icon : '';
  if(el._buff !== buffIcon){ el._buff = buffIcon; if(el.buff) el.buff.textContent = buffIcon; }
  const w = Math.max(0, Math.min(100, autoW && p.crop ? 100 : p.moist)) / 100;
  if(el._w === undefined || Math.abs(el._w - w) > 0.01){ el._w = w; el.barFill.style.transform = `scaleX(${w.toFixed(3)})`; }
}
function paintAll(){ for(let i=0;i<N;i++) paintCell(i); }

/* ---------- 6. 交互 ---------- */
function center(el){
  const r = el.getBoundingClientRect();
  return {x:r.left + r.width/2, y:r.top + r.height*0.42};
}
function floater(el, text, cls){
  const c = center(el);
  const d = document.createElement('div');
  d.className = cls||'float';
  d.textContent = text;
  d.style.left = c.x+'px'; d.style.top = c.y+'px';
  document.body.appendChild(d);
  setTimeout(()=>d.remove(), 1050);
}
function droplets(el){
  const c = center(el);
  for(let i=0;i<4;i++){
    const d = document.createElement('div');
    d.className = 'drop';
    d.textContent = '💧';
    d.style.left = (c.x + (Math.random()*30-15)) + 'px';
    d.style.top  = (c.y + (Math.random()*10-6)) + 'px';
    d.style.animationDelay = (i*45)+'ms';
    document.body.appendChild(d);
    setTimeout(()=>d.remove(), 950);
  }
}
let toastTimer=null;
function toast(msg){
  let el = document.getElementById('toastTip');
  if(!el){
    el = document.createElement('div');
    el.id = 'toastTip';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>el.classList.remove('on'), 2000);
}

let seedPicked = false;      // 选完种子后放行一次种植
let seedPendingPlot = null;  // 从空花盆跳去物业买种子时记住这个盆

function seedsOf(k){ return (state.seeds && state.seeds[k]) || 0; }
function seedsTotal(){ return CROP_KEYS.reduce((a,k)=>a+seedsOf(k),0); }
function setSeeds(d){
  if(!d) return;
  state.seeds = Object.assign({cabbage:0,potato:0,tomato:0}, d);
  renderBag();
}
// 买种子：调后端，toast 结果；cb(k) 用于买完直接种
async function buySeed(k, n, cb){
  n = Math.max(1, Math.min(99, Math.floor(n)||1));
  try{
    const d = await api('POST','/shop/buy-seed',{crop:k, n});
    if(d.coins != null){ state.coins = d.coins; renderCoins(true); }
    setSeeds(d.seeds);
    toast(`买了 ${n} 颗${CROPS[k].name}种子，已经放进背包`);
    if(cb) cb(k);
    return true;
  }catch(e){
    SFX.no();
    toast(e.message || '买不了，稍后再试');
    return false;
  }
}

function openSeedPicker(i, el){
  const have = CROP_KEYS.filter(k=>seedsOf(k) > 0);
  if(!have.length){
    // 背包里一颗种子都没有 → 直接打开物业，买完回来种
    seedPendingPlot = {i, el};
    toast('背包里没种子啦，先去物业买');
    const openProp = window.__openProperty || (typeof openProperty === 'function' ? openProperty : null);
    if(!openProp){ toast('物业界面还没准备好，先点上面的「物业」买种子'); seedPendingPlot = null; return; }
    openProp((k)=>{
      seedPendingPlot = null;
      state.seed = k;
      seedPicked = true;
      onCell(i, el);
    });
    return;
  }
  const panelEl = document.getElementById('sheetPanel'), maskEl2 = document.getElementById('gxMask');
  const shut = ()=>{ maskEl2.classList.remove('on'); panelEl.classList.remove('on'); panelEl.classList.remove('bagMode'); };
  panelEl.innerHTML = `<div id="panelBody">
    <h3>🧺 选种子</h3>
    <div class="sub">背包里的种子：共 ${seedsTotal()} 颗 · 点一种就种下</div>
    <div class="buyGrid">${have.map(k=>{ const c = CROPS[k];
      return `<div class="buyCell" data-k="${k}">
        <div class="ic">${CROP_EMOJI[k]||'🌱'}</div>
        <b>${c.name}种子</b>
        <i>${c.total<90 ? c.total+' 秒' : Math.round(c.total/60)+' 分钟'}</i>
        <em>库存 ${seedsOf(k)} 颗</em>
      </div>`; }).join('')}</div>
    <div class="tipBox">种子用完了？可以直接去「🏢 物业」买，一次最多买 99 颗。</div>
    <button class="gxBtn" id="spProp" style="margin-bottom:7px">🏢 去物业买种子</button>
    <button class="gxBtn ghost" id="spClose">先不种</button></div>`;
  panelEl.classList.remove('bagMode');
  maskEl2.classList.add('on'); panelEl.classList.add('on');
  document.getElementById('spClose').onclick = shut;
  document.getElementById('spProp').onclick = ()=>{
    seedPendingPlot = {i, el};
    shut();
    const openProp = window.__openProperty || (typeof openProperty === 'function' ? openProperty : null);
    if(!openProp){ toast('物业界面还没准备好'); seedPendingPlot = null; return; }
    openProp((k)=>{
      seedPendingPlot = null;
      state.seed = k;
      seedPicked = true;
      onCell(i, el);
    });
  };
  Array.prototype.forEach.call(panelEl.querySelectorAll('.buyCell'), cell=>{
    cell.onclick = ()=>{
      state.seed = cell.dataset.k;
      shut();
      seedPicked = true;
      onCell(i, el);
    };
  });
}

/* 第 82 版：一键种植 —— 选一种种子，把当前所有空花盆一次种满 */
function openPlantAllPicker(){
  if(visiting) return toast('回到自己家再一键种植');
  if(!state.user.room) return toast('先入住，才有自己的花盆～');
  if(online.busy) return toast('上一个操作还在路上，稍等一下～');
  const have = CROP_KEYS.filter(k=>seedsOf(k) > 0);
  if(!have.length){
    const openProp = window.__openProperty || (typeof openProperty === 'function' ? openProperty : null);
    if(!openProp) return toast('背包里没种子啦，先去物业买');
    toast('背包里没种子啦，先去物业买');
    return openProp((k)=>{ plantAllWith(k); });
  }
  const panelEl = document.getElementById('sheetPanel'), maskEl2 = document.getElementById('gxMask');
  const shut = ()=>{ maskEl2.classList.remove('on'); panelEl.classList.remove('on'); panelEl.classList.remove('bagMode'); };
  panelEl.innerHTML = `<div id="panelBody">
    <h3>🌱 一键种植</h3>
    <div class="sub">选一种种子，把当前所有空花盆一次种满</div>
    <div class="buyGrid">${have.map(k=>{ const c = CROPS[k];
      return `<div class="buyCell" data-k="${k}">
        <div class="ic">${CROP_EMOJI[k]||'🌱'}</div>
        <b>${c.name}种子</b>
        <i>${c.total<90 ? c.total+' 秒' : Math.round(c.total/60)+' 分钟'}</i>
        <em>库存 ${seedsOf(k)} 颗</em>
      </div>`; }).join('')}</div>
    <div class="tipBox">种子不够时，剩余花盆会按灵犀币补种；灵犀币也不够就只种能种的部分。</div>
    <button class="gxBtn" id="paProp" style="margin-bottom:7px">🏢 去物业买种子</button>
    <button class="gxBtn ghost" id="paClose">取消</button></div>`;
  panelEl.classList.remove('bagMode');
  maskEl2.classList.add('on'); panelEl.classList.add('on');
  document.getElementById('paClose').onclick = shut;
  document.getElementById('paProp').onclick = ()=>{
    shut();
    const openProp = window.__openProperty || (typeof openProperty === 'function' ? openProperty : null);
    if(openProp) openProp((k)=>{ plantAllWith(k); });
  };
  Array.prototype.forEach.call(panelEl.querySelectorAll('.buyCell'), cell=>{
    cell.onclick = ()=>{ const k = cell.dataset.k; shut(); plantAllWith(k); };
  });
}

async function plantAllWith(k){
  k = CROP_KEYS.indexOf(k) >= 0 ? k : 'cabbage';
  if(visiting) return toast('回到自己家再一键种植');
  if(!state.user.room) return toast('先入住，才有自己的花盆～');
  if(online.busy) return;
  const total = Math.min(N, (state.plots || []).length);
  const empties = [];
  for(let i=0;i<total;i++){
    const p = state.plots[i];
    if(!p || p.crop) continue;
    if(isSpecial(i) && !potUnlocked(i)) continue;
    empties.push(i);
  }
  if(!empties.length) return toast('现在没有空花盆，等收获后再种吧 🌱');
  online.busy = true;
  let done = 0, stopMsg = '';
  try{
    for(const i of empties){
      const p = state.plots[i];
      if(!p || p.crop) continue;
      if(ONLINE){
        if(seedsOf(k) <= 0 && state.coins < CROPS[k].seed){ stopMsg = '种子和灵犀币都不够了'; break; }
        try{
          const d = await api('POST', `/plots/${state.user.room}/${i}/action`, {type:'plant', crop:k});
          const cur = state.plots[i] || p;
          if(d.coins != null) state.coins = d.coins;
          if(d.seeds) setSeeds(d.seeds);
          cur.crop = k; cur.stolen = false; cur.buff = (d.plot && d.plot.buff) || null;
          cur.growth = d.plot ? (+d.plot.growth || 0) : 0;
          cur.moist = d.plot ? (+d.plot.moist || 0) : 0;
          if(cellEls[i]) cellEls[i].root.dataset.art = '';
          paintCell(i); done++;
          await new Promise(r=>setTimeout(r, 90));
        }catch(e){
          if(e && (e.code === 'NO_COIN' || e.code === 'POT_COIN')){ stopMsg = e.message || '灵犀币不够了'; break; }
          if(e && e.code === 'OCCUPIED') continue;
          stopMsg = (e && e.message) || '有一个花盆没种上';
          break;
        }
      }else{
        if(seedsOf(k) > 0) state.seeds[k] = seedsOf(k) - 1;
        else if(state.coins >= CROPS[k].seed) state.coins -= CROPS[k].seed;
        else { stopMsg = '种子和灵犀币都不够了'; break; }
        p.crop = k; p.growth = 0; p.moist = 0; p.buff = null;
        if(isSpecial(i)){
          const key = BUFF_KEYS[Math.floor(Math.random()*BUFF_KEYS.length)];
          p.buff = key;
          if(key === 'instant') p.growth = CROPS[k].total;
          if(key === 'fast') p.growth = CROPS[k].total / 2;
          if(key !== 'nowater') p.moist = 100;
        }
        if(cellEls[i]) cellEls[i].root.dataset.art = '';
        paintCell(i); done++;
      }
    }
  }finally{
    online.busy = false;
  }
  renderCoins(true); renderSeeds(); save();
  if(done) SFX.plant();
  const left = empties.length - done;
  if(done && !stopMsg) toast(`一键种下 ${done} 盆${CROPS[k].name}，坐等收获 🌱`);
  else if(done) toast(`种下 ${done} 盆，还有 ${left} 盆没种：${stopMsg}`);
  else toast(stopMsg || '这次一盆都没种上');
}

function onCell(i, el){
  if(ONLINE) return onlineCell(i, el);
  const p = PLOTS[i];
  if(visiting) return onVisitCell(i, el, p);
  if(!p.crop){
    if(isSpecial(i) && !potUnlocked(i)) return lockedPotTip(i);
    if(!seedPicked) return openSeedPicker(i, el);
    seedPicked = false;
    const k = state.seed, c = CROPS[k];
    if(seedsOf(k) > 0) state.seeds[k] = seedsOf(k) - 1;
    else if(state.coins >= c.seed) state.coins -= c.seed;
    else { SFX.no(); toast(`种子和灵犀币都不够了，去物业买点种子`); return; }
    p.crop = k; p.growth = 0; p.moist = 0; p.buff = null;
    if(isSpecial(i)){
      const key = BUFF_KEYS[Math.floor(Math.random()*BUFF_KEYS.length)];
      p.buff = key;
      if(key === 'instant') p.growth = c.total;
      if(key === 'fast') p.growth = c.total / 2;
      if(key !== 'nowater') p.moist = 100;
      setTimeout(()=>toast(`✨ 金纹盆触发「${BUFFS[key].name}」：${BUFFS[key].desc}`), 420);
    }
    el.dataset.art = '';
    paintCell(i); renderCoins(true); renderSeeds(); save();
    SFX.plant();
    floater(el, '🌱', 'drop');
    if(state.coins < CROPS[state.seed].seed){
      const cheap = CROP_KEYS.find(kk=>state.coins >= CROPS[kk].seed);
      if(cheap){ state.seed = cheap; renderSeeds(); }
    }
    return;
  }
  if(isRipe(p)){ harvest(i, el); return; }
  if(p.buff === 'nowater'){ SFX.no(); toast('这盆有「无需浇水」，自己会长～'); return; }
  if(AUTO_WATER()){ SFX.no(); toast('已开启自动浇水，作物一直水润，不用手动浇 🌊'); return; }
  if(p.moist > 92){ SFX.no(); toast('它现在还水灵灵的呢～'); return; }
  p.moist = 100;
  paintCell(i); save(); SFX.water(); droplets(el);
  toast('浇好了，能保持 3 分钟湿润 💧');
  if(p.buff) setTimeout(()=>toast(`✨ 这盆的增益：${BUFFS[p.buff].name} · ${BUFFS[p.buff].desc}`), 500);
}

/* ===== 异变：收获时 12% 概率触发，抽卡式手动抽取分值 1~999999 ===== */
const MUT_CHANCE = 0.35;
/* 待抽取队列：存 localStorage，退出/刷新都不丢；但只在阳台弹，不会一进公寓就跳出来 */
const MUT_QUEUE_KEY = 'lingxi_mut_queue_v1';
function readMutQueue(){
  try{ const a = JSON.parse(localStorage.getItem(MUT_QUEUE_KEY) || '[]'); return Array.isArray(a) ? a.filter(x => x && x.k) : []; }catch(e){ return []; }
}
const mutQueue = readMutQueue();
let mutOpen = false, mutCur = null;
function saveMutQueue(){ try{ localStorage.setItem(MUT_QUEUE_KEY, JSON.stringify(mutQueue.slice(0, 30))); }catch(e){} }
function fmt(n){ return n.toLocaleString('en-US'); }
function rollScore(){ return Math.floor(Math.pow(Math.random(), 4) * 999999) + 1; }

const mutLayerEl = document.getElementById('mutLayer');
mutLayerEl.classList.remove('show');   // 上次异常退出留下的遮罩，不带到这次
const mutImgEl   = document.getElementById('mutImg');
const mutNameEl  = document.getElementById('mutName');
const mutNumEl   = document.getElementById('mutNum');
const mutDrawEl  = document.getElementById('mutDraw');

function pushMut(k, score){
  mutQueue.push({k, score: (typeof score === 'number' && score > 0) ? score : null});
  saveMutQueue();
  /* 只有在阳台（正在种菜的地方）才立刻弹；在公寓/大堂/后院都不弹，避免打断操作 */
  if(!mutOpen && view === 'balcony') setTimeout(openMut, 260);
}
function openMut(){
  if(!mutQueue.length || mutOpen) return;
  mutCur = mutQueue[0];
  mutOpen = true;
  const c = CROPS[mutCur.k];
  mutImgEl.src = c.mutIcon;
  mutImgEl.alt = c.mutName;
  mutNameEl.textContent = c.mutName;
  mutNumEl.textContent = '?';
  mutNumEl.classList.remove('rolling');
  mutDrawEl.textContent = '抽取分数';
  mutDrawEl.classList.remove('wait');
  mutDrawEl.dataset.done = '';
  mutDrawEl.disabled = false;
  mutLayerEl.classList.add('show');
  SFX.mut();
}
/* 阳台上的「还有 N 颗待抽取」提示条 */
function renderMutPending(){
  let bar = document.getElementById('mutPendingBar');
  const n = mutQueue.length;
  const onBalcony = (typeof view === 'string' && view === 'balcony');
  if(!n || !onBalcony){ if(bar) bar.remove(); return; }
  if(!bar){
    bar = document.createElement('div');
    bar.id = 'mutPendingBar';
    bar.className = 'mutPendingBar';
    screens.balcony.appendChild(bar);
  }
  bar.textContent = `✨ 还有 ${n} 颗异变等你抽分数 · 点这里继续`;
  bar.onclick = ()=>{ if(!mutOpen) openMut(); };
}
function closeMut(){
  mutLayerEl.classList.remove('show');
  mutOpen = false;
  mutCur = null;
  /* 不自动接着弹下一张，剩下的留到玩家自己点「待抽取」 */
  renderMutPending();
}
mutDrawEl.addEventListener('click', ()=>{
  if(mutDrawEl.dataset.done === '1'){ closeMut(); return; }
  if(mutDrawEl.disabled) return;
  const score = (mutCur && mutCur.score) || rollScore();
  mutDrawEl.disabled = true;
  mutDrawEl.classList.add('wait');
  mutNumEl.classList.add('rolling');
  const t0 = performance.now(), dur = 1150;
  let last = 0;
  (function roll(now){
    const p = Math.min(1, (now - t0) / dur);
    if(p < 1){
      if(now - last > 55){ mutNumEl.textContent = fmt(Math.floor(Math.random()*999999)+1); last = now; }
      requestAnimationFrame(roll);
    }else{
      mutNumEl.textContent = fmt(score);
      mutNumEl.classList.remove('rolling');
      state.mut.unshift({k:mutCur.k, score, t:Date.now()});
      state.mut = state.mut.slice(0, 200);
      if(!state.board[mutCur.k] || score > state.board[mutCur.k]) state.board[mutCur.k] = score;
      save();
      mutDrawEl.dataset.done = '1';
      mutDrawEl.disabled = false;
      mutDrawEl.classList.remove('wait');
      mutDrawEl.textContent = '收下';
      SFX.coin();
      mutQueue.shift(); saveMutQueue();     // 抽完这张才出队
      if(score >= 500000) toast(`✨ 极品！${CROPS[mutCur.k].mutName} ${fmt(score)} 分`);
    }
  })(performance.now());
});

function harvest(i, el){
  if(ONLINE) return onlineCell(i, el);
  const p = PLOTS[i], c = CROPS[p.crop];
  const k = p.crop;
  let n = c.yieldMin + Math.floor(Math.random()*(c.yieldMax-c.yieldMin+1));
  const shared = (state.user.mates||[]).length > 0;
  if(shared) n *= 2;                       // 合住：产量翻倍
  if(p.buff === 'double') n *= 2;          // 金纹盆：产量翻倍
  const forceMut = p.buff === 'mut';
  state.bag[k] += n;
  p.crop=null; p.growth=0; p.moist=0; p.buff=null;
  el.dataset.art='';
  paintCell(i); renderBag(); renderSeeds(); save(); SFX.harvest();
  floater(el, `+${n} ${c.name}${shared?' 双倍':''}`);
  if(forceMut || Math.random() < MUT_CHANCE) pushMut(k);
  else if(Object.values(state.bag).reduce((a,b)=>a+b,0) >= 4) toast('收了不少，去「仓库出售」换灵犀币吧～');
}

/* ---------- 串门：浇水 / 偷菜 ---------- */
let stealIdx = -1;
function onVisitCell(i, el, p){
  if(ONLINE) return onlineVisitCell(i, el, p);
  if(!p.crop){ SFX.no(); toast('这盆还空着呢～'); return; }
  const c = CROPS[p.crop];
  if(p.growth >= c.total){
    if(p.stolen){ SFX.no(); toast('这盆已经被顺过一次啦 🕶'); return; }
    stealIdx = i;
    document.getElementById('stealSub').textContent =
      `这盆${c.name}已经熟了，一次只顺手摘走 1 个归你；还有机会连异变一起带走。每盆只能偷一次。`;
    maskEl.classList.add('show'); document.getElementById('stealSheet').classList.add('show');
    return;
  }
  if(p.moist >= 95){ SFX.no(); toast('它现在水灵灵的，不用浇～'); return; }
  p.moist = 100; paintCell(i); save(); SFX.water(); droplets(el);
  toast(`帮邻居给${c.name}浇了水，好感 +1 💧`);
}
function doSteal(){
  if(ONLINE) return onlineSteal();
  const i = stealIdx, p = PLOTS[i];
  if(!p || !p.crop){ closeSheet(); return; }
  const k = p.crop, c = CROPS[k];
  const got = 1;                    // 每次只偷 1 个
  state.bag[k] += got;
  p.stolen = true;
  save(); renderBag(); paintCell(i); SFX.coin(); closeSheet();
  floater(cellEls[i].root, `+${got} ${c.name}`);
  toast(`顺手摘走 1 个${c.name}，别让主人发现 🕶`);
  if(Math.random() < 0.35) setTimeout(()=>pushMut(k), 420);
}

/* 一键浇水 / 一键收获 */
function waterAll(){
  if(ONLINE) return onlineWaterAll();
  if(AUTO_WATER()){ toast('已开启自动浇水，作物一直水润，不用再浇 🌊'); return; }
  let n = 0;
  for(let i=0;i<N;i++){
    const p = PLOTS[i];
    if(p.crop && p.buff !== 'nowater' && !isRipe(p) && p.moist < 95){
      p.moist = 100; n++;
      (function(k){ setTimeout(()=>paintCell(k), (n%8)*55); })(i);
    }
  }
  if(!n){ SFX.no(); toast('现在没有需要浇水的作物～'); return; }
  save(); SFX.water();
  toast(`给 ${n} 盆浇了水，每盆能保持 3 分钟湿润 💧`);
}
function harvestAll(){
  if(ONLINE) return onlineHarvestAll();
  const ripe = [];
  for(let i=0;i<N;i++){
    const p = PLOTS[i];
    if(p.crop && isRipe(p)) ripe.push(i);
  }
  if(!ripe.length){ SFX.no(); toast('还没有成熟的作物呢～'); return; }
  ripe.forEach((i,k)=>{
    setTimeout(()=>harvest(i, cellEls[i].root), k*110);
  });
  toast(`一口气收了 ${ripe.length} 盆 🌾`);
}

/* ---------- 7. 仓库 ---------- */
const maskEl=document.getElementById('mask'), sheetEl=document.getElementById('sheet'),
      mailSheetEl=document.getElementById('mailSheet'), rankSheetEl=document.getElementById('rankSheet'),
      rankListEl=document.getElementById('rankList');
const goodsEl=document.getElementById('goods'), totalValEl=document.getElementById('totalVal');

function openSheet(){ renderGoods(); maskEl.classList.add('show'); sheetEl.classList.add('show'); beep(520,.09,'sine',.045); }
function closeSheet(){ maskEl.classList.remove('show'); sheetEl.classList.remove('show');
  ['moveSheet','pickSheet','visitSheet','stealSheet','roomSheet','mateSheet','friendSheet','noticeSheet','authSheet','gangSheet','buffSheet','potBuySheet','profileSheet'].forEach(id=>{const e=document.getElementById(id); if(e) e.classList.remove('show');});
  mailSheetEl.classList.remove('show'); rankSheetEl.classList.remove('show'); }
function openMail(){ if(window.__openMail) return window.__openMail(); maskEl.classList.add('show'); mailSheetEl.classList.add('show'); beep(560,.09,'sine',.04); }
function openRank(){ renderRank(); maskEl.classList.add('show'); rankSheetEl.classList.add('show'); beep(600,.09,'sine',.04); }
let rankTab = 'cabbage';
function rankEntries(k){
  const list = [];
  const myBest = state.board[k] || bestMutOf(k);
  if(myBest > 0 && state.user.room){
    const myMates = state.user.mates || [];
    list.push({score:myBest, who: myMates.length ? `我 & ${myMates[0]}` : '我',
      room:state.user.room, roomName:state.user.roomName || '我的家', gang:gangNameOf(), me:true});
  }
  ROOM_IDS.forEach(id=>{
    if(id === myRoomId()) return;
    const info = baseRoom(id);
    if(!info.occupied || !info.board[k]) return;
    list.push({score:info.board[k], who:info.mates.join(' & '), room:id, roomName:info.roomName});
  });
  return list.sort((a,b)=>b.score-a.score).slice(0, 20);
}
function renderRank(){
  if(ONLINE) return onlineRank();
  const keys = Object.keys(CROPS);
  rankListEl.innerHTML = `
    <div class="tabs" id="rankTabs">${keys.map(k=>{
      const c = CROPS[k];
      return `<button data-k="${k}" class="${k===rankTab?'on':''}">
        <img src="${c.mutIcon}" alt=""><span>${c.mutName}</span></button>`;
    }).join('')}</div>
    <div id="rankRows"></div>`;
  const rows = rankEntries(rankTab);
  document.getElementById('rankRows').innerHTML = rows.length
    ? rows.map((e,i)=>`<div class="rkrow ${i<3?'t'+(i+1):''} ${e.me?'me':''}">
        <span class="no">${i+1}</span>
        <span class="rm">
          <b>${e.room} · ${escapeHtml(e.roomName)}</b>
          <span>住户 ${escapeHtml(e.who)}${e.me?'（你）':''}</span>
          ${e.gang ? `<span class="gangline">🏯 ${escapeHtml(e.gang)}</span>` : ''}
        </span>
        <span class="sc">${fmt(e.score)}</span>
      </div>`).join('')
    : `<div class="empty-tip">这个品种还没有人上榜，快去挂一张闪卡吧 🃏</div>`;
  document.getElementById('rankTabs').querySelectorAll('button').forEach(b=>{
    b.addEventListener('click', ()=>{ rankTab = b.dataset.k; renderRank(); });
  });
}

function renderGoods(){
  const keys = CROP_KEYS.filter(k=>state.bag[k]>0);
  if(!keys.length){
    goodsEl.innerHTML = `<div class="empty-tip">仓库空空的，先去收点作物吧 🌾</div>`;
  }else{
    goodsEl.innerHTML = keys.map(k=>{
      const c=CROPS[k];
      return `<div class="good">
        <div class="pic"><img src="${c.icon}" alt=""></div>
        <div class="info"><b>${c.name}</b><span>库存 ${state.bag[k]} · 单价 ${c.unit} 灵犀币</span></div>
        <button data-sell="${k}">出售 ${state.bag[k]} 个</button>
      </div>`;
    }).join('');
    goodsEl.querySelectorAll('button').forEach(b=>{
      b.addEventListener('click', ()=>{
        sell(b.dataset.sell, state.bag[b.dataset.sell]);
        renderGoods();
      });
    });
  }
  const total = Math.round(keys.reduce((s,k)=>s+state.bag[k]*CROPS[k].unit,0)*100)/100;
  totalValEl.textContent = total + ' 灵犀币';
  document.getElementById('sellAll').disabled = total<=0;
}
function sell(k,n){
  if(ONLINE) return onlineSell(k, n);
  if(!state.bag[k]||n<=0) return;
  n = Math.min(n, state.bag[k]);
  const shared = (state.user.mates||[]).length > 0;
  const gross = n*CROPS[k].unit;
  const c2 = v => Math.round((Number(v)||0)*100)/100;   // 灵犀币最多两位小数
  const gain = c2(shared ? gross/2 : gross);   // 合住：收益与室友平分
  state.bag[k]-=n; state.coins = c2(state.coins + gain);
  renderCoins(true); renderBag(); renderSeeds(); save(); SFX.coin();
  const r = sheetEl.getBoundingClientRect();
  const d = document.createElement('div');
  d.className='float'; d.textContent=`+${gain} 灵犀币${shared?'（与室友平分）':''}`;
  d.style.left=(r.left+r.width/2)+'px'; d.style.top=(r.top+50)+'px';
  document.body.appendChild(d); setTimeout(()=>d.remove(),1050);
}

/* ---------- 8. 主循环 ---------- */
let last = performance.now();
/* ---------- 室友协助：合住后室友也会种/浇/收 ---------- */
let mateNext = 0, mateQuiet = 0;
function mateTick(){
  const mates = state.user.mates || [];
  if(!mates.length || !state.user.room) return;
  if(visiting || PLOTS !== state.plots) return;
  if(view !== 'balcony' && view !== 'room') return;
  const now = Date.now();
  if(!mateNext) mateNext = now + 12000;
  if(now < mateNext) return;
  const name = mates[0];
  const ripe = [], thirsty = [], empty = [];
  for(let i=0;i<N;i++){
    const p = state.plots[i];
    if(!p.crop) empty.push(i);
    else if(isRipe(p)) ripe.push(i);
    else if(p.moist <= 1) thirsty.push(i);
  }
  const pick = a => a[Math.floor(Math.random()*a.length)];
  let done = false, msg = '';
  if(ripe.length){                       // 先收熟的
    const i = pick(ripe), p = state.plots[i], c = CROPS[p.crop];
    const n = (c.yieldMin + Math.floor(Math.random()*(c.yieldMax-c.yieldMin+1))) * 2;
    state.bag[p.crop] += n;
    p.crop = null; p.growth = 0; p.moist = 0;
    cellEls[i] && paintCell(i); renderBag();
    msg = `${name} 收了 ${n} 个${c.name}（合住双倍）`; done = true;
  }else if(thirsty.length && (!empty.length || Math.random() < .5)){   // 浇水（有空盆时一半概率改去种）
    const i = pick(thirsty);
    state.plots[i].moist = 100;
    cellEls[i] && paintCell(i);
    msg = `${name} 帮你给第 ${i+1} 盆浇了水`; done = true;
  }else if(empty.length){                // 有空盆就自己种
    const keys = CROP_KEYS.filter(k=>state.coins >= CROPS[k].seed);
    if(keys.length){
      const k = keys[Math.floor(Math.random()*keys.length)];
      const i = pick(empty);
      state.coins -= CROPS[k].seed;
      state.plots[i] = {crop:k, growth:0, moist:70};
      cellEls[i] && paintCell(i); renderCoins(true); renderSeeds();
      msg = `${name} 用 ${CROPS[k].seed} 灵犀币种下了${CROPS[k].name}`; done = true;
    }
  }
  mateNext = now + (done ? 11000 + Math.floor(Math.random()*9000) : 5000);
  if(done){ save(); mateQuiet++; if(mateQuiet % 2 === 1){ toast(msg + ' 🌱'); SFX.water(); } }
}

let lastPaint = 0, lastPotCheck = 0;
/* 盆子巡检：数据和画面不一致就立刻重画（防止任何竞态把盆留空） */
function potCheck(){
  if(view !== 'balcony' || visiting) return;
  for(let i=0;i<N;i++){
    const p = PLOTS[i], el = cellEls[i];
    if(!el) continue;
    const want = p.crop ? 1 : 0;
    const has = ((el.plant && el.plant.isConnected) || (el.fallback && el.fallback.isConnected)) ? 1 : 0;
    if(want !== has){ el.root.dataset.art = ''; paintCell(i); }
  }
}
function tick(now){
  if(ONLINE){
    requestAnimationFrame(tick);          // 先排下一帧，避免任何异常把主循环打断
    const dt2 = Math.min(.6,(now-last)/1000); last = now;
    try{
      // 本地只做「预测生长」，让进度条跟手；真正的结果仍以服务端为准
      if(typeof online !== 'undefined' && online.ready && !visiting){
        let dirty = false, crossed = false;
        for(let i=0;i<N;i++){
          const p = PLOTS[i];
          if(!p.crop) continue;
          const total = CROPS[p.crop].total;
          const freeWater = p.buff === 'nowater' || AUTO_WATER();
          if(p.growth >= total || (!freeWater && p.moist <= 0)) continue;
          const grow = freeWater
            ? Math.min(dt2, total - p.growth)
            : Math.min(dt2, total - p.growth, p.moist/100*MOIST_SEC);
          if(grow > 0){
            p.growth += grow;
            if(!freeWater) p.moist = Math.max(0, p.moist - grow/MOIST_SEC*100);
            if(total - p.growth < RIPE_EPS){ p.growth = total; crossed = true; }
            dirty = true;
          }
        }
        if(dirty && view === 'balcony' && (crossed || now - lastPaint > 260)){ lastPaint = now; paintAll(); }
      }
      if(now - lastPotCheck > 1500){ lastPotCheck = now; try{ potCheck(); }catch(e){} }
      if(typeof onlineTick === 'function') onlineTick(now);
    }catch(e){}
    return;
  }
  const dt = Math.min(.6,(now-last)/1000); last = now;
  const canPaint = (view === 'balcony') && (now - lastPaint > 260);
  for(let i=0;i<N;i++){
    const p = PLOTS[i];
    if(!p.crop) continue;
    const total = CROPS[p.crop].total;
    if(p.growth >= total) continue;
    const freeWater = p.buff === 'nowater' || AUTO_WATER();
    if(p.moist > 0 || freeWater){
      const grow = Math.min(dt, total - p.growth);
      p.growth += grow;
      if(!freeWater) p.moist = Math.max(0, p.moist - grow/MOIST_SEC*100);
      if(total - p.growth < RIPE_EPS) p.growth = total;
      if(p.growth >= total){ paintCell(i); SFX.harvest(); floater(cellEls[i].root,'✨'); }
      else if(canPaint) paintCell(i);
    }else if(p.moist !== 0){
      p.moist = 0; if(canPaint) paintCell(i);
    }
  }
  if(canPaint) lastPaint = now;
  checkFriendReq();
  mateTick();
  requestAnimationFrame(tick);
}
setInterval(()=>{ save(); }, 3000);

/* =========================================================================
   公寓：楼层 / 房间 / 邻居 / 展示栏 / 串门
   ========================================================================= */
const FLOORS = [6,5,4,3,2,1];
const PER_FLOOR = 15;
const NP_NAMES = ['青禾','小满','阿棠','拾一','南瓜','柚柚','阿岚','豆子','木木','七喜','柚子','沐白','阿梨','小鹿','麦子','初一'];
const ROOM_PRE = ['拾光','云上','小满','南风','月见','青藤','橘子','菩提','无忧','听雨','旧木','木白','七分','初七','慢煮','阿萝'];
const ROOM_SUF = ['小院','小屋','阳台','茶室','花园','角落','书房','露台','小筑','杂货铺','工坊','小馆'];

function hashStr(str){
  let h = 2166136261;
  for(let i=0;i<str.length;i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function rngFrom(seed){
  let x = seed || 1;
  return function(){ x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
}
const ROOM_IDS = [];
FLOORS.forEach(f=>{ for(let i=1;i<=PER_FLOOR;i++) ROOM_IDS.push(String(f*100+i)); });

const roomCache = {};
function baseRoom(id){
  if(roomCache[id]) return roomCache[id];
  const r = rngFrom(hashStr(id));
  const occupied = r() < 0.58;
  let info = {id, occupied:false, mates:[], roomName:'', board:{}};
  if(occupied){
    info.occupied = true;
    const two = r() < 0.34;
    const a = NP_NAMES[Math.floor(r()*NP_NAMES.length)];
    let b = NP_NAMES[Math.floor(r()*NP_NAMES.length)];
    if(b === a) b = NP_NAMES[(NP_NAMES.indexOf(a)+3)%NP_NAMES.length];
    info.mates = two ? [a,b] : [a];
    info.roomName = ROOM_PRE[Math.floor(r()*ROOM_PRE.length)] + ROOM_SUF[Math.floor(r()*ROOM_SUF.length)];
    Object.keys(CROPS).forEach(k=>{
      info.board[k] = r() < 0.62 ? Math.floor(Math.pow(r(),4)*999999)+1 : 0;
    });
  }
  return (roomCache[id] = info);
}
function myRoomId(){ return state.user.room; }
function roomTaken(id){ return id === myRoomId() || baseRoom(id).occupied; }

/* ---------- 邻居家的花盆（确定性生成 + 本地持久化） ---------- */
function plotsFor(id){
  state.nb[id] = state.nb[id] || {};
  if(state.nb[id].plots) return state.nb[id].plots;
  const r = rngFrom(hashStr(id+'plots'));
  const plots = Array.from({length:N},()=>{
    const v = r();
    if(v < 0.3) return {crop:null, growth:0, moist:0, stolen:false};
    const keys = Object.keys(CROPS);
    const k = keys[Math.floor(r()*keys.length)];
    const ripe = r() < 0.42;
    return {crop:k, growth: ripe ? 99 : Math.floor(r()*CROPS[k].total), moist: Math.floor(r()*100), stolen:false};
  });
  state.nb[id].plots = plots;
  save();
  return plots;
}

/* ---------- 屏幕切换 ---------- */
const screens = {
  lobby:   document.getElementById('screenLobby'),
  room:    document.getElementById('screenRoom'),
  balcony: document.getElementById('screenBalcony'),
  board:   document.getElementById('screenBoard')
};
const backBtn = document.getElementById('backBtn');
const brandTxt = document.getElementById('brandTxt');
const visitBar = document.getElementById('visitBar');

let view = 'lobby';        // lobby | room | balcony | board
let visiting = null;       // 正在串门的房间号

/* 阳台背景：等比放大到宽高都铺满 stagewrap（不拉伸、花盆百分比不错位，只裁掉超出部分） */
function fitBalconyStage(){
  const s = document.getElementById('screenBalcony');
  if(!s) return;
  const wrap = s.querySelector('.stagewrap'), fill = s.querySelector('.stagefill');
  if(!wrap || !fill || !s.classList.contains('on')) return;
  const W = wrap.clientWidth, H = wrap.clientHeight;
  if(!W || !H) return;
  const ar = 670/880;
  let w = W, h = w/ar;
  if(h < H){ h = H; w = h*ar; }
  fill.style.width = Math.round(w) + 'px';
  fill.style.height = Math.round(h) + 'px';
}
window.addEventListener('resize', ()=>{ fitBalconyStage(); });

/* 第 82 版：自身角色只在大堂 / 走廊这两张地图里显示。
   有些入口会绕过 show() 直接切屏，所以这里做成可重复调用的同步函数。 */
function syncSelfLayers(){
  try{
    const hall = document.getElementById('hall'), floor = document.getElementById('floor');
    const hallMe = document.getElementById('hallMe'), floorMe = document.getElementById('floorMe');
    const hallOn = !!(hall && hall.classList.contains('on'));
    const floorOn = !!(floor && floor.classList.contains('on'));
    if(hallMe) hallMe.style.display = hallOn ? '' : 'none';
    if(floorMe) floorMe.style.display = floorOn ? '' : 'none';
  }catch(e){}
}
window.__syncSelfLayers = syncSelfLayers;

function show(which){
  view = which;
  /* 第 67 版：进房间/阳台/展示栏等室内界面时收掉大堂与走廊这一层，
     否则固定定位的走廊层会盖在房间上面，看起来自己还站在门口 */
  if(which !== 'floor'){
    const _fe = document.getElementById('floor');
    if(_fe) _fe.classList.remove('on');
  }
  if(which !== 'hall'){
    const _he = document.getElementById('hall');
    if(_he) _he.classList.remove('on');
  }
  Object.keys(screens).forEach(k=>screens[k].classList.toggle('on', k === which));
  backBtn.hidden = (which === 'lobby' || which === 'room');
  if(which === 'lobby'){ brandTxt.textContent = '灵犀公寓'; }
  else if(visiting && which !== 'board'){ brandTxt.textContent = `${visiting} 串门中`; }
  else {
    const nm = (state.user.roomName || '我的家').slice(0,8);
    brandTxt.textContent = state.user.room ? `${state.user.room} · ${nm}` : '灵犀公寓';
  }
  visitBar.hidden = !(visiting && which === 'balcony');
  const rh = document.getElementById('roomHome');
  if(rh){
    const _rh = rh;
    _rh.hidden = (which !== 'room');
    _rh.textContent = visiting ? '🏠 大堂' : '🚪 出门';
  }
  screens.balcony.classList.toggle('visit', !!visiting);
  document.getElementById('moveBar').classList.toggle('on', which === 'lobby' && movingMode);
  const hl = document.getElementById('hallLoc');
  if(hl){
    hl.textContent = which === 'lobby' ? '大堂'
      : (visiting ? `${visiting} 串门中` : (state.user.room ? `${state.user.room} · ${(state.user.roomName||'我的家').slice(0,4)}` : '大堂'));
  }
  if(which === 'balcony'){ fitBalconyStage(); try{ renderMutPending(); }catch(e){} }
  else { const mb = document.getElementById('mutPendingBar'); if(mb) mb.remove(); }
  if(which === 'lobby') renderLobby();
  if(which === 'room') renderRoom();
  if(which === 'board') renderBoard();
  state.pos = visiting ? 'visit' : which;
  paintHud(which);
  syncSelfLayers();
  /* 第 82 版：登录/回到大堂后补拉一次邮件，保证新通知的红点不用等 60 秒轮询 */
  if((which === 'lobby' || which === 'floor') && typeof window.__refreshMail === 'function'){
    clearTimeout(window.__mailBootT);
    window.__mailBootT = setTimeout(function(){ try{ window.__refreshMail(); }catch(e){} }, 600);
  }
  save();
}


/* ---------- 统一 HUD ---------- */
function hudCoinIcon(){
  const src = document.querySelector('#coinBox img') ? document.querySelector('#coinBox img').src : '';
  return src;
}
function paintHud(which){
  const hud = document.getElementById('ghud');
  if(!hud) return;
  const allow = ['hall','lobby','floor','room','balcony','board'].indexOf(which) >= 0;
  hud.classList.toggle('on', allow);
  if(!allow) return;
  // 大堂（含择居页）不显示"离开"，只有走廊/房间/阳台/展示栏才有
  hud.classList.toggle('lobbyMode', which === 'lobby');
  const lv = document.getElementById('ghLeave');
  if(lv) lv.style.display = (which === 'lobby' || which === 'hall') ? 'none' : 'flex';
  const av = document.getElementById('ghAvaImg');
  if(av){
    const src = (document.getElementById('hAva') || {}).src || (window.LINGXI_ASSETS || {}).avatar || '';
    if(src) av.src = src;
  }
  const nick = document.getElementById('ghNick');
  if(nick) nick.textContent = state.nickname || '住户';
  const rid = visiting || state.user.room;
  const inSide = !!rid && (which === 'room' || which === 'balcony' || which === 'board');
  const roomEl = document.getElementById('ghRoom');
  if(roomEl){
    roomEl.hidden = !inSide;
    if(inSide) roomEl.textContent = rid + ' · ' + (visiting ? '串门中' : (state.user.roomName || '我的小窝'));
  }
  const loc = document.getElementById('ghLoc');
  let txt = '大堂';
  if(which === 'lobby') txt = state.user.room ? '择居' : '大堂';
  else if(which === 'floor') txt = (window.__floorNo || (document.getElementById('floorLoc') || {}).textContent || '').toString().slice(0,1) + 'F走廊';
  else if(which === 'room') txt = visiting ? (visiting + '门口') : ((state.user.room || '') + '房间');
  else if(which === 'balcony') txt = visiting ? (visiting + '阳台') : ((state.user.room || '') + '阳台');
  else if(which === 'board') txt = visiting ? (visiting + '展示栏') : '展示栏';
  if(loc) loc.textContent = txt;
  const map = document.getElementById('ghMap');
  if(map){
    const A2 = window.LINGXI_ASSETS || {};
    let thumb = A2.hall || '';
    if(which === 'floor') thumb = A2.floor || thumb;
    else if(which === 'room'){
      const rs = document.getElementById('roomScene');
      const u = rs && rs.style.backgroundImage ? rs.style.backgroundImage.replace(/^url\(["']?/,'').replace(/["']?\)$/,'') : '';
      thumb = u || thumb;
    }else if(which === 'balcony'){
      const bs = document.querySelector('#screenBalcony .scene');
      thumb = (bs && bs.src) || thumb;
    }
    if(map.dataset.thumb !== thumb){
      map.dataset.thumb = thumb;
      map.style.backgroundImage = 'url("' + thumb + '")';
    }
  }
  const gcn = document.getElementById('ghCoinNum'); if(gcn) gcn.textContent = fmtCoin(state.coins || 0);
  const gi = document.getElementById('ghCoinIco');
  if(gi && !gi.src) gi.src = hudCoinIcon();
  if(typeof window.__chatStart === 'function') window.__chatStart();
}
function hudLeave(){
  const hallEl = document.getElementById('hall');
  const floorEl = document.getElementById('floor');
  const inFloor = floorEl && floorEl.classList.contains('on');
  const inHall = hallEl && hallEl.classList.contains('on');
  const goLobby = ()=>{
    if(hallEl) hallEl.classList.remove('on');
    if(floorEl) floorEl.classList.remove('on');
    const joy = document.getElementById('joy'); if(joy) joy.style.display = 'none';
    visiting = null; boardOwner = null; PLOTS = state.plots;
    show('lobby');
  };
  if(inFloor){ if(window.__showHall) window.__showHall(); else goLobby(); return; }
  if(inHall){ goLobby(); return; }
  const v = view;
  if(v === 'board'){ if(visiting) return show('balcony'); return show('room'); }
  if(v === 'balcony'){ if(visiting) return leaveVisit(); return show('room'); }
  if(v === 'room'){
    if(visiting){ return show('lobby'); }
    const room = state.user.room;
    if(!room) return goLobby();
    const f = Math.floor(Number(room) / 100), di = (Number(room) % 100) - 1;
    if(typeof window.__openFloor === 'function') return window.__openFloor(f, di);
    return goLobby();
  }
  toast('已经是最外面了，先挑一间房住下吧');
}
function openUserPanel(){
  let el = document.getElementById('userSheet');
  if(!el){
    el = document.createElement('div');
    el.id = 'userSheet'; el.className = 'sheet';
    el.style.zIndex = '938';
    document.body.appendChild(el);
  }
  const room = state.user.room;
  const gang = (state.user.gangName || (room && state.user.gangName) || '');
  el.innerHTML = '<h3>我的资料</h3>'
    + '<div class="sub">' + (state.nickname || '住户') + (room ? ' · ' + room + ' ' + (state.user.roomName || '') : ' · 还没入住') + '</div>'
    + '<div class="userCard">'
    +   '<div class="uInfo">'
    +     '<div class="uAvatar" id="uAvaTap"><img id="uAvaImg" alt=""></div>'
    +     '<div class="uMeta">'
    +       '<b style="display:flex;align-items:center;gap:5px">' + vipTagHtml((state.vip && state.vip.level) || 0)
    +         '<span>' + escapeHtml(state.nickname || '住户') + '</span></b>'
    +       (function(){
              const v = state.vip || {};
              const lv = v.level || 0;
              const pct = lv >= 5 ? 100 : Math.max(0, Math.min(100, +v.pct || 0));
              const txt = (lv || v.growth) ? vipProgressText(v) : '成长值 0 · 还没有 VIP';
              return '<span class="uVipBar"><i style="width:' + pct + '%"></i></span>'
                + '<span style="font-weight:800;font-size:10px;color:#8A6A46">' + escapeHtml(txt) + '</span>';
            })()
    +       '<span>' + (room ? ('房间 ' + room + (state.user.roomName ? ' · ' + escapeHtml(state.user.roomName) : '')) : '尚未入住') + '</span>'
    +       '<span>' + (gang ? ('帮派 ' + escapeHtml(gang)) : '帮派 未认证') + '</span>'
    +       '<span class="uid">ID ' + escapeHtml(state.uid || '-') + '</span>'
    +     '</div>'
    +     '<button class="uEdit" id="uEdit">改名</button>'
    +   '</div>'
    +   '<button id="uGang">🏯 帮派认证</button>'
    +   '<button id="uSet">⚙︎ 设置</button>'
    +   '<div id="uSetBox" style="display:none;margin-top:8px">'
    +     '<div class="row2">'
    +       '<button id="uRoom">🏠 房间设置</button>'
    +       '<button id="uSound">' + (state.muted ? '🔇 音效：已关闭' : '🔊 音效：已开启') + '</button>'
    +     '</div>'
    +     '<div class="hintline" style="margin-top:6px">房间设置里能改房间名、开启合住、看合住申请；音效开关管所有提示音。</div>'
    +   '</div>'
    + '</div>'
    + '<div class="avaPickBox"><div class="avaPickTitle">🖼 选择头像</div><div class="avaPickRow" id="uAvaRow"></div>'
    +   '<div class="avaPickHint">点一下立即换上，大厅、聊天、资料卡同步显示。</div></div>'
    + '<button class="gxBtn ghost" id="uClose" style="margin-top:10px">关闭</button>';
  const shut = ()=>{ maskEl.classList.remove('show'); el.classList.remove('show'); };
  maskEl.classList.add('show'); el.classList.add('show');
  beep(600,.09,'sine',.04);
  el.querySelector('#uClose').onclick = shut;
  const ua = el.querySelector('#uAvaImg');
  if(ua){ const src = (window.__avatarSrc && window.__avatarSrc()) || (document.getElementById('hAva') || {}).src || ''; if(src) ua.src = src; }
  /* 第 84 版：头像选择器 */
  (function(){
    const row = el.querySelector('#uAvaRow');
    if(!row) return;
    function paintAvaRow(){
      const arr = window.LINGXI_AVATARS || [];
      const cur = Math.max(0, Math.min(arr.length - 1, (state.avaPick) | 0));
      row.innerHTML = arr.map(function(a, i){
        return '<button class="avaOpt' + (i === cur ? ' on' : '') + '" data-i="' + i + '" title="' + escapeHtml(a.n || ('头像' + (i+1))) + '">'
          + '<img src="' + a.src + '" alt=""><span class="avaCheck">✓</span><em>' + escapeHtml(a.n || ('头像' + (i+1))) + '</em></button>';
      }).join('');
      row.querySelectorAll('.avaOpt').forEach(function(b){
        b.onclick = async function(){
          if(b.disabled) return;
          const i = +b.dataset.i;
          window.__setAvaPickLocal(i);
          paintAvaRow();
          if(ua) ua.src = window.__avatarSrc();
          if(!(ONLINE && TOKEN)) return toast('头像已换上（本地试玩）');
          try{
            await api('POST', '/me/ava-pick', { pick: i });
            toast('头像已保存，换设备也会保留');
          }catch(e){
            if(/接口不存在|NO_ROUTE|404/i.test(String(e.message || ''))){
              toast('已在本机换上；云函数还是旧版，重新部署「api」后才会跨设备保存');
            } else toast('已在本机换上，但云端保存失败：' + (e.message || '网络问题'));
          }
        };
      });
    }
    paintAvaRow();
  })();
  el.querySelector('#uAvaTap').onclick = ()=>{ shut(); if(typeof openProfile === 'function') openProfile(); };
  el.querySelector('#uEdit').onclick = ()=>{ shut(); if(typeof openProfile === 'function') openProfile(); };
  el.querySelector('#uGang').onclick = ()=>{ shut(); if(typeof openGangSheet === 'function') openGangSheet(); };
  el.querySelector('#uSet').onclick = ()=>{
    const box = el.querySelector('#uSetBox');
    box.style.display = box.style.display === 'none' ? 'block' : 'none';
  };
  el.querySelector('#uRoom').onclick = ()=>{ shut(); if(typeof openRoomCfg === 'function') openRoomCfg(); };
  el.querySelector('#uSound').onclick = (e)=>{
    state.muted = !state.muted; save();
    e.currentTarget.textContent = state.muted ? '🔇 音效：已关闭' : '🔊 音效：已开启';
  };
}
function bindHud(){
  const hud = document.getElementById('ghud');
  if(!hud) return;
  if(hud.parentElement && hud.parentElement.id !== 'bodywrap') document.body.appendChild(hud);
  document.getElementById('ghAva').onclick = openUserPanel;
  document.getElementById('ghLeave').onclick = hudLeave;
  document.getElementById('ghName').onclick = ()=>{
    if(state.user.room && (view === 'room' || view === 'balcony' || view === 'board')){
      if(typeof openRoomCfg === 'function') openRoomCfg();
    } else if(visiting){
      toast('正在 ' + visiting + ' 家串门');
    } else {
      openUserPanel();
    }
  };
  document.getElementById('ghMap').onclick = ()=>{
    if(typeof window.__openMapPanel === 'function') window.__openMapPanel(view === 'floor' ? F.floor : null);
    else toast('地图还没准备好');
  };
  hud.querySelectorAll('[data-h]').forEach(btn=>{
    btn.onclick = ()=>{
      const a = btn.dataset.h;
      if(a === 'rank'){ if(typeof openRank==='function') openRank(); else openRankPanel(); }
      else if(a === 'prop'){ if(window.__openProperty) window.__openProperty(); else toast('物业没准备好'); }
      else if(a === 'shop'){ if(window.__openShop) window.__openShop(); else toast('网购没准备好'); }
      else if(a === 'mail'){ if(typeof openMail==='function') openMail(); else openMailPanel(); }
      else if(a === 'friend'){ if(typeof openFriends==='function') openFriends(); else openFriendPanel(); }
      else if(a === 'bag'){ if(window.__openBag) window.__openBag(); else toast('背包没准备好'); }
      else if(a === 'ward'){ if(window.__openWard) window.__openWard(); else if(typeof openWard==='function') openWard(); }
      else if(a === 'redeem'){ if(window.__openRedeem) window.__openRedeem(); else toast('兑换还没准备好'); }
    };
  });
}
/* ================= 聊天：底部消息条 + 微信式全屏聊天 ================= */
const CHAT = {
  open: false, ch: 'world', peer: null, peerName: '',
  world: [], dm: [], sys: [], timer: null, lastKey: '', unread: 0,
  peers: [], dmUnread: 0, seen: null,   // 第 65 版：私聊未读红点
  /* 第 28 版：业主群 / 系统只在本次打开网页期间显示，重开网页就从空开始；
     私聊按好友存到本机 localStorage，换设备不同步 */
  boot: Math.floor(Date.now()/1000)
};
(function chatBoot(){
  const st = document.createElement('style');
  st.textContent = `
  #chatBar{position:fixed;left:6px;right:6px;transform:none;
    bottom:calc(env(safe-area-inset-bottom) + 10px);width:auto;max-width:none;margin:0;
    z-index:912;border:none;border-radius:12px;padding:6px 12px;display:none;
    background:rgba(12,8,4,.55);backdrop-filter:blur(3px);
    box-shadow:0 4px 14px rgba(0,0,0,.28);text-align:left;font-family:inherit}
  #chatBar.on{display:block}
  #chatBar .cbList{display:flex;flex-direction:column;gap:0}
  #chatBar .cbl{font-weight:700;font-size:10px;font-family:inherit;line-height:1.25;color:#FFF3DA;white-space:nowrap;
    overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 3px rgba(0,0,0,.6)}
  #chatBar .cbl b{color:#FFD98A;font-weight:900}
  #chatBar .cbl.sys b{color:#9FE3FF}
  #chatBar .cbEmpty{font-weight:700;font-size:10px;font-family:inherit;line-height:1.25;color:rgba(255,243,218,.7)}
  #chatBar .cbTip{position:absolute;right:8px;top:-8px;background:#FF5A5A;color:#fff;
    font-weight:900;font-size:9px;font-family:inherit;border-radius:999px;padding:1px 5px;display:none}

  .chatScr{position:fixed;inset:0;z-index:946;display:none;flex-direction:column;
    background:#EDEDED;font-family:inherit}
  .chatScr.on{display:flex}
  .csHead{flex:none;display:flex;align-items:center;gap:8px;box-sizing:border-box;
    height:52px;padding:calc(env(safe-area-inset-top) * .5) 12px 0;
    background:#DCEBD8;border-bottom:1px solid rgba(0,0,0,.06)}
  .csBack{border:none;background:transparent;font-weight:900;font-size:22px;font-family:inherit;line-height:1;color:#2E4A2E;
    padding:0 4px;cursor:pointer}
  .csTitle{flex:1 1 auto;font-weight:900;font-size:14px;font-family:inherit;color:#2E4A2E;letter-spacing:1px;
    white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .csMore{border:none;background:transparent;font-weight:900;font-size:15px;font-family:inherit;color:#2E4A2E;padding:0 4px}
  .csBody{flex:1 1 auto;overflow-y:auto;padding:10px 10px 4px;-webkit-overflow-scrolling:touch}
  /* 玩家资料卡（点聊天头像弹出） */
  #pcard{position:fixed;inset:0;z-index:980;display:none;align-items:center;justify-content:center;
    background:rgba(10,6,2,.55);backdrop-filter:blur(2px);padding:18px}
  #pcard.on{display:flex}
  #pcard .pcBox{width:100%;max-width:320px;max-height:86vh;overflow:auto;border-radius:18px;padding:14px;
    background:linear-gradient(180deg,#FFF8EA,#FFEEDA);border:2px solid #E9C88C;
    box-shadow:0 14px 34px rgba(0,0,0,.42)}
  #pcard .pcTop{display:flex;gap:10px;align-items:flex-start}
  #pcard .pcHero{width:78px;height:140px;flex:none;border-radius:12px;overflow:hidden;
    background:linear-gradient(180deg,#FFFDF6,#F6E7CB);border:2px solid #E4A93E;
    display:flex;align-items:flex-end;justify-content:center}
  #pcard .pcHero img{width:100%;height:100%;object-fit:contain;object-position:bottom center}
  #pcard .pcName{display:flex;align-items:center;gap:5px;font-weight:900;font-size:15px;font-family:inherit;color:#5B3D18}
  #pcard .pcMeta{font-weight:700;font-size:11px;font-family:inherit;color:#9A7B52;margin-top:3px;line-height:1.5}
  #pcard .pcSec{margin-top:10px}
  #pcard .pcSec h5{margin:0 0 5px;font-weight:900;font-size:11px;font-family:inherit;color:#7B5A2E;letter-spacing:.5px}
  #pcard .pcBoard{display:flex;gap:6px}
  #pcard .pcB{flex:1;border-radius:10px;background:#fff;box-shadow:0 2px 0 #EBDCC2;padding:5px 4px;text-align:center}
  #pcard .pcB img{width:26px;height:26px;object-fit:contain;display:block;margin:0 auto}
  #pcard .pcB .n{font-weight:800;font-size:9px;color:#7B5A2E;margin-top:1px}
  #pcard .pcB .v{font-weight:900;font-size:10.5px;color:#C8791C;font-variant-numeric:tabular-nums}
  #pcard .pcB .s{font-size:8.5px;line-height:1;color:#F0A422;letter-spacing:-1px}
  #pcard .pcMuts{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
  #pcard .pcM{border-radius:10px;background:#fff;box-shadow:0 2px 0 #EBDCC2;padding:4px 3px;text-align:center}
  #pcard .pcM img{width:22px;height:22px;object-fit:contain;display:block;margin:0 auto}
  #pcard .pcM .s{font-size:8.5px;line-height:1;color:#F0A422;letter-spacing:-1px}
  #pcard .pcM .v{font-weight:900;font-size:9.5px;color:#C8791C}
  #pcard .pcOps{display:flex;gap:8px;margin-top:12px}
  #pcard .pcOps button{flex:1;border:none;border-radius:12px;padding:10px 0;cursor:pointer;
    font-family:inherit;font-weight:900;font-size:13px;color:#5B3D18;
    background:linear-gradient(180deg,#FFDF95,#F6BE55);box-shadow:0 3px 0 #C08B33}
  #pcard .pcOps button.ghost{background:#fff;box-shadow:0 3px 0 #EBDCC2}
  #pcard .pcEmpty{font-weight:700;font-size:10.5px;color:#A08C6E;text-align:center;padding:6px 0}
  .csRow{display:flex;align-items:flex-start;gap:7px;margin-bottom:10px}
  .csRow.me{flex-direction:row-reverse}
  .csAv{width:32px;height:32px;border-radius:7px;flex:none;overflow:hidden;background:#fff;
    display:grid;place-items:center;font-weight:900;font-size:13px;font-family:inherit;color:#5B3D18}
  .csAv img{width:100%;height:100%;object-fit:cover}
  .csCol{max-width:74%;display:flex;flex-direction:column;gap:3px}
  .csRow.me .csCol{align-items:flex-end}
  .csNick{font-weight:700;font-size:10px;font-family:inherit;color:#8A8A8A;display:flex;align-items:center;gap:3px;max-width:100%}
  .csNick .rm{font-weight:700;font-size:8.5px;color:#A08C6E;background:rgba(0,0,0,.06);
    border-radius:4px;padding:1px 4px;white-space:nowrap}
  .csAv{cursor:pointer}
  .csAv.noimg{font-weight:900;color:#8A6A46;display:flex;align-items:center;justify-content:center;font-size:12px}
  .csBub{background:#fff;border-radius:8px;padding:8px 11px;font-weight:600;font-size:12.5px;font-family:inherit;line-height:1.5;
    color:#222;word-break:break-word;box-shadow:0 1px 1px rgba(0,0,0,.06);white-space:pre-wrap}
  .csRow.me .csBub{background:#95EC69;color:#123}
  .csTime{text-align:center;font-weight:700;font-size:10px;font-family:inherit;color:#A8A8A8;margin:6px 0 10px}
  .csEmpty{text-align:center;font-weight:700;font-size:12px;font-family:inherit;line-height:1.8;color:#9A9A9A;padding:40px 20px}
  .csTabs{flex:none;display:flex;gap:7px;padding:10px 10px;background:#F7F7F7;
    border-top:1px solid rgba(0,0,0,.05)}
  .csTabs button{flex:1;border:none;border-radius:12px;padding:11px 0;font-weight:900;font-size:14px;font-family:inherit;
    letter-spacing:1px;color:#6B6B6B;background:#EAEAEA}
  .csTabs button.on{background:#95EC69;color:#17351a}
  .csInput{flex:none;display:flex;align-items:center;gap:7px;
    padding:8px 10px calc(env(safe-area-inset-bottom) + 8px);background:#F7F7F7;
    border-top:1px solid rgba(0,0,0,.06)}
  .csInput input{flex:1 1 auto;min-width:0;border:none;border-radius:8px;padding:9px 11px;
    font-weight:600;font-size:13px;font-family:inherit;background:#fff;outline:none;color:#222}
  .csInput .csSend{border:none;border-radius:8px;padding:9px 14px;font-weight:900;font-size:12.5px;font-family:inherit;
    background:#07C160;color:#fff}
  .csInput .csSend:disabled{opacity:.45}
  .csInput.hide{display:none}
  .csSysTag{font-weight:800;font-size:9px;font-family:inherit;color:#3C9AD1;background:#E4F4FF;border-radius:4px;
    padding:1px 4px;margin-right:4px}
  .csPick{padding:14px 12px}
  .csPick h4{margin:0 0 10px;font-weight:900;font-size:13px;font-family:inherit;color:#3A3A3A}
  .csPick button{display:flex;align-items:center;gap:8px;width:100%;border:none;
    background:#fff;border-radius:10px;padding:10px 12px;margin-bottom:8px;
    font-weight:800;font-size:12.5px;font-family:inherit;color:#333;text-align:left}
  .csPick button .pk{flex:1 1 auto}
  .csPick button span.r{font-weight:700;font-size:10.5px;font-family:inherit;color:#999}
  /* 第 65 版：私聊未读角标 */
  .csPick button .csUn{flex:none;min-width:16px;height:16px;padding:0 4px;border-radius:999px;
    background:#FF5A5A;color:#fff;font:900 9.5px/16px inherit;text-align:center}
  `;
  document.head.appendChild(st);

  const bar = document.createElement('button');
  bar.id = 'chatBar';
  bar.innerHTML = '<div class="cbList" id="cbList"><div class="cbEmpty">聊天频道还很安静…</div></div>'
    + '<span class="cbTip" id="cbTip">0</span>';
  document.body.appendChild(bar);

  const scr = document.createElement('section');
  scr.className = 'chatScr';
  scr.id = 'chatScr';
  scr.innerHTML = ''
    + '<div class="csHead"><button class="csBack" id="csBack">‹</button>'
    +   '<div class="csTitle" id="csTitle">业主群</div>'
    +   '<button class="csMore" id="csMore">···</button></div>'
    + '<div class="csBody" id="csBody"></div>'
    + '<div class="csTabs" id="csTabs">'
    +   '<button data-c="world" class="on">业主群</button>'
    +   '<button data-c="dm">私聊</button>'
    +   '<button data-c="system">系统</button></div>'
    + '<div class="csInput" id="csInput">'
    +   '<input id="csText" placeholder="说点什么…（最多100字）" maxlength="100">'
    +   '<button class="csSend" id="csSend">发送</button></div>';
  document.body.appendChild(scr);

  const $c = id => document.getElementById(id);

  function headLine(m){
    const t = String(m.text || '');
    return '<div class="cbl' + (m.sys ? ' sys' : '') + '"><b>' + escapeHtml(m.nick || '住户') + '</b>：' + escapeHtml(t) + '</div>';
  }

  function paintBar(){
    const list = (CHAT.world || []).slice(-1);
    let html = list.length ? list.map(headLine).join('')
      : '<div class="cbEmpty">聊天频道还很安静，点这里说第一句</div>';
    const el = $c('cbList'); if(el) el.innerHTML = html;
    paintChatBadges();
  }

  /* ---------- 第 65 版：红点（世界未读 + 私聊未读 + 好友申请） ---------- */
  /* 第 67 版：已读记录的 key 前先拿到登录后的 uid，避免"启动时 uid 还是空 → 写进 guest key，
     登录后读另一个 key → 已读全丢、红点每次上线重新冒" */
  const seenUid = ()=>{
    if (state.uid) return state.uid;
    try{ return localStorage.getItem('lingxi_uid') || ''; }catch(e){ return ''; }
  };
  const seenKey = ()=> 'lingxi_chatseen_' + (seenUid() || 'guest');
  function seenMigrate(){
    const u = seenUid(); if (!u) return;
    const k = 'lingxi_chatseen_' + u, g = 'lingxi_chatseen_guest';
    try{
      if (localStorage.getItem(k)) return;            // 这个账号已有自己的记录
      const raw = localStorage.getItem(g); if (!raw) return;
      localStorage.setItem(k, raw);                   // 把旧的 guest 记录迁到账号名下
    }catch(e){}
  }
  function seenLoad(){
    seenMigrate();
    try{
      const o = JSON.parse(localStorage.getItem(seenKey()) || '{}') || {};
      const dm = (o.dm && typeof o.dm === 'object') ? o.dm : {};
      // 兼容：账号 key 与本机 guest key 取较大值，防止历史遗留导致已读回退
      try{
        const g = JSON.parse(localStorage.getItem('lingxi_chatseen_guest') || '{}') || {};
        Object.keys(g.dm || {}).forEach(k=>{ dm[k] = Math.max(+dm[k] || 0, +g.dm[k] || 0); });
      }catch(e2){}
      return { world: +o.world || 0, dm };
    }catch(e){ return { world: 0, dm: {} }; }
  }
  function seenSave(){
    try{ localStorage.setItem(seenKey(), JSON.stringify(CHAT.seen)); }catch(e){}
    // 同时写一份 guest，登录态切换时不至于丢
    try{ if(!(localStorage.getItem('lingxi_uid')||'')) localStorage.setItem('lingxi_chatseen_guest', JSON.stringify(CHAT.seen)); }catch(e){}
  }

  function peerUnreadCount(){
    let n = 0;
    (CHAT.peers || []).forEach(p=>{
      const seen = +((CHAT.seen.dm || {})[p.peer]) || 0;
      if ((+p.n || 0) > seen) n += (+p.n || 0) - seen;
    });
    return n;
  }
  function worldUnreadCount(){
    const base = +CHAT.seen.world || 0;
    return (CHAT.world || []).filter(m => !m.me && (+m.at || 0) > base).length;
  }
  let badgeSeenUid = null;
  function paintChatBadges(){
    const _u = state.uid || '';
    /* 登录前后 uid 会从空变成真值：换 key 时重新读一次已读，别让看过的私聊重新冒红点 */
    if (!CHAT.seen || badgeSeenUid !== _u){ CHAT.seen = seenLoad(); badgeSeenUid = _u; }
    /* 第 66 版：红点只算私聊未读；业主群消息不再计入，避免红点一直挂着 */
    CHAT.dmUnread = peerUnreadCount();
    CHAT.unread = CHAT.dmUnread;
    CHAT.worldUnread = worldUnreadCount();
    const dot = document.querySelector('.ghIco[data-h="chat"] i');
    if (dot) dot.setAttribute('data-unread', CHAT.unread > 0 ? String(Math.min(CHAT.unread, 9)) : '');
    const tip = document.getElementById('cbTip');
    if (tip){
      tip.textContent = String(Math.min(CHAT.unread, 99));
      tip.style.display = CHAT.unread ? 'block' : 'none';
    }
  }
  window.__chatBadges = paintChatBadges;

  async function pollPeers(){
    if (!chatReady() || document.hidden) return;
    try{
      const d = await api('GET', '/chat/peers');
      CHAT.peers = d.list || [];
      paintChatBadges();
    }catch(e){ /* 静默 */ }
  }
  window.__chatPeers = ()=> pollPeers();

  function markSeen(ch){
    if (!CHAT.seen) CHAT.seen = seenLoad();
    if (ch === 'world'){
      CHAT.seen.world = Math.floor(Date.now()/1000);
    } else if (ch === 'dm' && CHAT.peer){
      const it = (CHAT.peers || []).find(p => p.peer === CHAT.peer);
      const cur = +((CHAT.seen.dm || {})[CHAT.peer]) || 0;
      const n = it ? (+it.n || 0) : cur;
      CHAT.seen.dm[CHAT.peer] = Math.max(cur, n);
    }
    seenSave(); paintChatBadges();
  }

  function timeText(at){
    const d = new Date((at || 0) * 1000);
    const now = new Date();
    const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    if (d.toDateString() === now.toDateString()) return hm;
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm;
  }

  window.__chatSysNote = (text)=>{
    try{
      const t0 = String(text||''), now = Math.floor(Date.now()/1000);
      const last = CHAT.sys[CHAT.sys.length-1];
      if (last && last.text === t0 && now - (last.at||0) < 8) return;   // 8 秒内同一句不重复记
      CHAT.sys.push({ text: t0, at: now, nick: '系统', me: false });
      if(CHAT.sys.length > 60) CHAT.sys = CHAT.sys.slice(-60);
      if(CHAT.open && CHAT.ch === 'system') paintMsgs();
    }catch(e){}
  };

  const dmKey = ()=> 'lingxi_dm_' + (state.uid || 'guest');
  function dmStore(){ try{ return JSON.parse(localStorage.getItem(dmKey()) || '{}') || {}; }catch(e){ return {}; } }
  /* 私聊本地留存：运行中不裁（最多留 400 条防内存涨爆），退出页面时统一裁到最近 100 条 */
  const DM_KEEP = 100;
  function dmSave(peer, list){
    if(!peer) return;
    try{
      const all = dmStore();
      all[peer] = (list || []).slice(-400);
      const keys = Object.keys(all);
      if(keys.length > 20) keys.slice(0, keys.length - 20).forEach(k=>delete all[k]);
      localStorage.setItem(dmKey(), JSON.stringify(all));
    }catch(e){}
  }
  /* 退出（切后台/关页面/退出登录）时，把每个好友的私聊裁到最近 100 条，从最早的开始删 */
  function dmTrimAll(){
    try{
      for(let i=0;i<localStorage.length;i++){
        const k = localStorage.key(i);
        if(!k || k.indexOf('lingxi_dm_') !== 0) continue;   // 所有账号的私聊缓存都清一遍
        let o; try{ o = JSON.parse(localStorage.getItem(k) || '{}'); }catch(e){ continue; }
        let dirty = false;
        Object.keys(o || {}).forEach(p=>{
          if(Array.isArray(o[p]) && o[p].length > DM_KEEP){ o[p] = o[p].slice(-DM_KEEP); dirty = true; }
        });
        if(dirty) localStorage.setItem(k, JSON.stringify(o));
      }
    }catch(e){}
  }
  window.__dmTrimAll = dmTrimAll;
  window.addEventListener('beforeunload', dmTrimAll);
  document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState === 'hidden') dmTrimAll(); });
  window.addEventListener('pagehide', dmTrimAll);

  function mergeDm(peer, serverList){
    const local = (dmStore()[peer]) || [];
    const seen = new Set(), out = [];
    [...local, ...(serverList || [])].forEach(m=>{
      const k = (m.at || 0) + '|' + (m.me ? '1' : '0') + '|' + String(m.text || '');
      if(seen.has(k)) return;
      seen.add(k); out.push(m);
    });
    out.sort((a,b)=>(a.at || 0) - (b.at || 0));
    return out.slice(-400);
  }

  function avaHtml(nick, uid, clickable){
    const src = (window.LINGXI_ASSETS || {}).avatar || '';
    const attrs = (uid && clickable) ? ' data-uid="' + escapeHtml(String(uid)) + '" title="查看资料"' : '';
    if (src) return '<div class="csAv"' + attrs + '><img src="' + src + '" alt=""></div>';
    return '<div class="csAv noimg"' + attrs + '>' + escapeHtml(String(nick || '住').slice(0, 1)) + '</div>';
  }

  function paintMsgs(){
    const body = $c('csBody');
    const nm = $c('csTitle');
    if (CHAT.ch === 'world') nm.textContent = '业主群';
    else if (CHAT.ch === 'dm') nm.textContent = CHAT.peer ? ('与 ' + CHAT.peerName + ' 私聊') : '私聊';
    else nm.textContent = '系统消息';

    if (CHAT.ch === 'dm' && !CHAT.peer){
      body.innerHTML = '<div class="csPick"><h4>选一个好友私聊</h4><div id="csFriends">加载中…</div></div>';
      loadFriendsInto($c('csFriends'));
      return;
    }

    const list = CHAT.ch === 'world' ? CHAT.world : (CHAT.ch === 'dm' ? CHAT.dm : CHAT.sys);
    if (!list.length){
      body.innerHTML = '<div class="csEmpty">'
        + (CHAT.ch === 'system' ? '还没有获得记录<br>重开网页会清空，只保留本次的记录' : '还没有人说话，打个招呼吧')
        + '</div>';
      return;
    }
    let html = '', lastT = 0;
    list.forEach(m => {
      if (m.at && m.at - lastT > 300) { html += '<div class="csTime">' + timeText(m.at) + '</div>'; lastT = m.at; }
      const me = !!m.me;
      const lv = +m.vip || (me ? ((state.vip && state.vip.level) || 0) : 0);
      const nick = me ? (state.nickname || '我') : (m.nick || '住户');
      /* 自己：名字前有 VIP 标签、名字后不带房间号；别人：名字前 VIP 标签、名字后带房间号 */
      const roomTxt = (!me && m.room) ? ('<span class="rm">' + escapeHtml(String(m.room)) + '</span>') : '';
      html += '<div class="csRow' + (me ? ' me' : '') + '">'
        + avaHtml(nick, m.uid || (me ? state.uid : ''), !me)
        + '<div class="csCol">'
        +   '<div class="csNick">' + vipTagHtml(lv) + '<span>' + escapeHtml(nick) + '</span>' + roomTxt + '</div>'
        +   '<div class="csBub">' + (CHAT.ch === 'system' ? '<span class="csSysTag">系统</span>' : '') + escapeHtml(m.text) + '</div>'
        + '</div></div>';
    });
    body.innerHTML = html;
    body.querySelectorAll('.csAv[data-uid]').forEach(el=>{
      el.onclick = ()=>openPlayerCard(el.dataset.uid);
    });
    body.scrollTop = body.scrollHeight;
  }

  async function loadFriendsInto(box){
    if (!box) return;
    try{
      const d = await api('GET', '/friends');
      const fr = d.friends || [];
      if (!fr.length){ box.innerHTML = '<div class="csEmpty">还没有好友，先去给别人发好友申请吧</div>'; return; }
      if (!CHAT.seen) CHAT.seen = seenLoad();
      box.innerHTML = fr.map(f => {
        const it = (CHAT.peers || []).find(p => p.peer === f.uid);
        const seen = +((CHAT.seen.dm || {})[f.uid]) || 0;
        const un = it ? Math.max(0, (+it.n || 0) - seen) : 0;
        return '<button data-uid="' + escapeHtml(f.uid) + '" data-nick="' + escapeHtml(f.nickname || '住户') + '">'
          + '<span class="pk">' + escapeHtml(f.nickname || '住户') + '</span>'
          + '<span class="r">' + escapeHtml(f.room || '') + '</span>'
          + (un ? '<span class="csUn">' + (un > 99 ? '99+' : un) + '</span>' : '')
          + '</button>';
      }).join('');
      box.querySelectorAll('button').forEach(b => b.onclick = ()=>{
        CHAT.peer = b.dataset.uid; CHAT.peerName = b.dataset.nick;
        CHAT.dm = mergeDm(CHAT.peer, []); paintMsgs(); pull(true);
        markSeen('dm');
      });
    }catch(e){ box.innerHTML = '<div class="csEmpty">好友列表没拉到：' + escapeHtml(e.message || '') + '</div>'; }
  }

  let pulling = false;
  /* 第 71 版：弱网时这段轮询会在「TOKEN/state 还没声明」时就触发（TDZ 报错，控制台一片红，
     聊天红点也会停摆）。用 try/catch 兜住，没就绪就按未登录处理。 */
  const chatReady = ()=>{ try{ return !!(ONLINE && state && (state.uid || TOKEN)); }catch(e){ return false; } };
  async function pull(force){
    if (!chatReady()) return;
    if (pulling && !force) return;
    pulling = true;
    try{
      if (CHAT.ch === 'world' || !CHAT.open){
        const d = await api('GET', '/chat/list', { q: { ch: 'world' } });
        CHAT.world = (d.list || []).filter(m => (m.at || 0) >= CHAT.boot);
        paintBar();
        if (CHAT.open && CHAT.ch === 'world') markSeen('world');
      }
      if (CHAT.open && CHAT.ch === 'dm' && CHAT.peer){
        const d = await api('GET', '/chat/list', { q: { ch: 'dm', peer: CHAT.peer } });
        CHAT.dm = mergeDm(CHAT.peer, d.list || []);
        dmSave(CHAT.peer, CHAT.dm);
        markSeen('dm');            // 正看着这个私聊，算已读
      }
      if (CHAT.open && CHAT.ch === 'system'){
        const d = await api('GET', '/chat/list', { q: { ch: 'system' } });
        const remote = (d.list || []).filter(m => (m.at || 0) >= CHAT.boot);
        if (remote.length){
          const seen = new Set(CHAT.sys.map(m => (m.at || 0) + '|' + (m.text || '')));
          remote.forEach(m => { const k = (m.at || 0) + '|' + (m.text || ''); if (!seen.has(k)) { CHAT.sys.push(m); seen.add(k); } });
          CHAT.sys.sort((a, b) => (a.at || 0) - (b.at || 0));
        }
      }
      if (CHAT.open) paintMsgs();
    }catch(e){ /* 静默：网络抖一下不打扰玩家 */ }
    finally{ pulling = false; }
  }

  function openChat(){
    if (!chatReady()){ toast('聊天要登录账号后才能用'); return; }
    CHAT.open = true;
    scr.classList.add('on');
    if (!CHAT.seen) CHAT.seen = seenLoad();
    markSeen(CHAT.ch);
    paintMsgs();
    pull(true);
    if (CHAT.timer) clearInterval(CHAT.timer);
    CHAT.timer = setInterval(()=>{ if (CHAT.open && !document.hidden) pull(); }, 4000);
    beep(680, .06, 'sine', .03);
  }
  function closeChat(){
    CHAT.open = false;
    scr.classList.remove('on');
    if (CHAT.timer){ clearInterval(CHAT.timer); CHAT.timer = null; }
    pull(true);
  }

  window.__openChat = openChat;
  /* 第 65 版：红点轮询（可见时才跑，省电省流量） */
  function bootRedDots(){
    if (!CHAT.seen) CHAT.seen = seenLoad();
    pollPeers();
    /* 第 66 版：私聊红点延迟从 12 秒压到 3 秒；业主群/好友申请也一起加快 */
    if (!bootRedDots.t1) bootRedDots.t1 = setInterval(()=>{ if(!document.hidden) pollPeers(); }, 3000);
    if (!bootRedDots.t2) bootRedDots.t2 = setInterval(()=>{
      if (document.hidden) return;
      if (!CHAT.open) pull(true);
    }, 6000);
    if (!bootRedDots.t3) bootRedDots.t3 = setInterval(()=>{
      if (document.hidden) return;
      if (typeof loadFriendData === 'function' && chatReady()) loadFriendData().catch(()=>{});
    }, 10000);
  }
  window.__bootRedDots = bootRedDots;
  document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) bootRedDots(); });
  setTimeout(bootRedDots, 1500);

  window.__openDm = (uid, nick)=>{
    if (!chatReady()){ try{ toast('聊天要登录账号后才能用'); }catch(e){} return; }
    CHAT.ch = 'dm'; CHAT.peer = uid; CHAT.peerName = nick || '住户';
    CHAT.dm = mergeDm(uid, []);
    openChat();
  };
  bar.onclick = openChat;
  $c('csBack').onclick = closeChat;
  $c('csMore').onclick = ()=>{
    toast(CHAT.ch === 'system' ? '系统频道只展示你自己的获得记录' : '发言会被屏蔽词过滤，请文明聊天');
  };
  $c('csTabs').querySelectorAll('button').forEach(b => b.onclick = ()=>{
    CHAT.ch = b.dataset.c;
    $c('csTabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    $c('csInput').classList.toggle('hide', CHAT.ch === 'system');
    if (CHAT.ch === 'dm' && !CHAT.peer) CHAT.dm = [];
    paintMsgs();
    pull(true);
  });

  async function send(){
    const inp = $c('csText');
    const txt = (inp.value || '').trim();
    if (!txt) { inp.focus(); return; }
    if (CHAT.ch === 'system'){ toast('系统频道不能发言'); return; }
    if (CHAT.ch === 'dm' && !CHAT.peer){ toast('先选一个好友'); return; }
    const btn = $c('csSend');
    btn.disabled = true;
    try{
      await api('POST', '/chat/send', { ch: CHAT.ch === 'dm' ? 'dm' : 'world', text: txt, to: CHAT.peer || '' });
      inp.value = '';
      await pull(true);
      if (CHAT.ch === 'dm') dmSave(CHAT.peer, CHAT.dm);
    }catch(e){
      toast(e.message || '发送失败');
    }finally{ btn.disabled = false; }
  }
  $c('csSend').onclick = send;
  $c('csText').addEventListener('keydown', e => { if (e.key === 'Enter') send(); });

  /* 登录后开始轮询世界频道；后端还没连上时每 4 秒自查一次 */
  let chatLooped = false;
  function chatApply(){
    const on = chatReady();
    bar.classList.toggle('on', on);
    document.body.classList.toggle('hasChat', on);
    if (!on) return;
    pull(true);
    if (!CHAT.barTimer) CHAT.barTimer = setInterval(()=>{
      if (!CHAT.open && !document.hidden) pull();
    }, 8000);
  }
  window.__chatStart = function(){
    chatApply();
    if (!chatLooped){ chatLooped = true; setInterval(chatApply, 4000); }
  };
  setTimeout(()=>{ try{ window.__chatStart(); }catch(e){} }, 2600);
})();

bindHud();

/* ---------- 门厅 ---------- */
let lobbyFloor = 6;

/* 择居/串门页的"快速前往"：回大堂 / 直达某层走廊 */
function paintLobbyQuick(){
  const box = document.getElementById('lobbyQuick');
  if(!box) return;
  box.innerHTML = '<button class="qh" data-q="hall">🏠 回大堂</button>'
    + '<span class="qk">去走廊</span>'
    + [6,5,4,3,2,1].map(f=>`<button data-q="${f}">${f}F</button>`).join('');
  box.querySelectorAll('button').forEach(b=> b.onclick = ()=>{
    if(b.dataset.q === 'hall'){ if(window.__showHall) window.__showHall(); return; }
    if(typeof window.__openFloor === 'function') window.__openFloor(+b.dataset.q);
  });
}
function renderLobby(){
  paintLobbyQuick();
  if(ONLINE) return onlineLobby();
  const fEl = document.getElementById('floors');
  fEl.innerHTML = FLOORS.map(f=>`<button data-f="${f}" class="${f===lobbyFloor?'on':''}">${f}F</button>`).join('')
    + `<button data-f="hall" class="hallTab">🏠 大堂</button>`;
  fEl.querySelectorAll('button').forEach(b=>b.addEventListener('click', ()=>{
    if(b.dataset.f === 'hall'){ if(window.__showHall) window.__showHall(); return; }
    lobbyFloor = +b.dataset.f; renderLobby();
  }));
  const grid = document.getElementById('roomGrid');
  const ids = [];
  for(let i=1;i<=PER_FLOOR;i++) ids.push(String(lobbyFloor*100+i));
  grid.innerHTML = ids.map(id=>{
    const mine = id === myRoomId();
    const info = mine ? {occupied:true, mates:[], roomName:state.user.roomName, board:{}, mine:true} : baseRoom(id);
    if(mine){
      const mates = state.user.mates || [];
      return `<div class="roomcard mine" data-id="${id}" data-mine="1">
        <div class="no">${id}</div>
        <div class="nm">${escapeHtml(state.user.roomName || '我的小窝')}</div>
        <div class="who"><i class="dot"></i>我${mates.length?' & '+mates.join(' & ')+' 合住':''}</div>
        ${gangLineHtml()}
        <span class="tag">我的家</span>
      </div>`;
    }
    if(!info.occupied){
      return `<div class="roomcard empty" data-id="${id}">
        <div class="no">${id}</div>
        <div class="nm">空房待入住</div>
        <div class="who">点这里入住</div>
      </div>`;
    }
    return `<div class="roomcard" data-id="${id}">
      <div class="no">${id}</div>
      <div class="nm">${escapeHtml(info.roomName)}</div>
      <div class="who"><i class="dot"></i>${info.mates.join(' & ')}${info.mates.length>1?' 合住':''}</div>
      ${info.gangName ? `<div class="gangline">🏯 ${escapeHtml(info.gangName)}</div>` : '<div class="gangline"></div>'}
      <span class="tag">${isFriend(id)?'⭐ 好友':'串门'}</span>
    </div>`;
  }).join('');
  grid.querySelectorAll('.roomcard').forEach(c=>{
    c.addEventListener('click', ()=>onRoomClick(c.dataset.id, c.dataset.mine === '1'));
  });
  paintLobbyQuick();
  renderFriends();
  document.getElementById('lobbyTip').textContent = state.user.room
    ? `已入住 ${state.user.room} · 点自己家回房间`
    : '还没有入住，选一间空房吧';
}

let rsShare = false;
function genApplicants(n){
  const used = new Set(state.user.mates||[]);
  const pool = NP_NAMES.filter(x=>!used.has(x));
  const out=[];
  while(out.length<n && pool.length) out.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0]);
  return out;
}
function openShare(){
  if(ONLINE) return onlineSettings({shareOpen:true});
  state.user.shareOpen = true;
  state.user.applicants = (state.user.mates||[]).length ? [] : genApplicants(3);
  save();
}
function renderMateBar(){
  const bar = document.getElementById('mateBar');
  const pending = (state.user.applicants||[]).length;
  const showBar = !!(state.user.room && state.user.shareOpen && pending && !(state.user.mates||[]).length);
  bar.classList.toggle('on', showBar);
  if(showBar) bar.textContent = `${pending} 位邻居申请合住`;
}
function renderMateList(){
  const box = document.getElementById('mateList');
  const apps = state.user.applicants || [];
  if(!apps.length){
    box.innerHTML = `<div class="empty-tip">暂时没有新的申请，去阳台种会儿菜等等看～</div>`;
    return;
  }
  box.innerHTML = apps.map(n=>`<div class="approw" data-n="${escapeHtml(n)}">
      <span class="an">${escapeHtml(n)}</span>
      <span class="as">想和你合住 · 产量翻倍、灵犀币平分</span>
      <button class="yes" data-ok="${escapeHtml(n)}">同意</button>
      <button class="no" data-no="${escapeHtml(n)}">婉拒</button>
    </div>`).join('');
  box.querySelectorAll('[data-ok]').forEach(b=>b.addEventListener('click',()=>acceptMate(b.dataset.ok)));
  box.querySelectorAll('[data-no]').forEach(b=>b.addEventListener('click',()=>{
    if(ONLINE) return onlineRespondShare(b.dataset.no, false);
    state.user.applicants = (state.user.applicants||[]).filter(x=>x!==b.dataset.no);
    save(); renderMateList(); renderRoom();
    toast(`已婉拒 ${b.dataset.no}，还会有新的邻居来敲门`);
  }));
}
function acceptMate(name){
  if(ONLINE) return onlineRespondShare(name, true);
  state.user.mates = [name];
  state.user.shareOpen = false;
  state.user.applicants = [];
  save(); closeSheet(); renderRoom(); renderMateBar();
  toast(`和 ${name} 合住啦：产量翻倍，收益一人一半 🤝`);
  SFX.coin();
}
function openMateSheet(){
  renderMateList();
  maskEl.classList.add('show'); document.getElementById('mateSheet').classList.add('show');
}

function openRoomCfg(){
  if(!state.user.room) return;
  rsShare = (state.user.mates||[]).length > 0;
  document.getElementById('rsNo').textContent = state.user.room;
  document.getElementById('rsName').value = state.user.roomName || '';
  document.getElementById('rsAlone').classList.toggle('on', !rsShare);
  document.getElementById('rsShare').classList.toggle('on', rsShare);
  maskEl.classList.add('show'); document.getElementById('roomSheet').classList.add('show');
}

let movingMode = false;
function startMove(){
  if(!state.user.room) return;
  movingMode = true;
  document.getElementById('moveBar').classList.add('on');
  show('lobby');
}
function doMoveTo(id){
  state.user.room = id;
  state.plots = Array.from({length:N},()=>({crop:null,growth:0,moist:0}));
  PLOTS = state.plots;
  paintAll();
  movingMode = false;
  document.getElementById('moveBar').classList.remove('on');
  save();
  show('room');
  toast(`已搬到 ${id}「${state.user.roomName}」，花盆清空了，排行榜记录都还在`);
}

function escapeHtml(t){ return String(t||'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m])); }

/* ---------- 入住 / 串门 ---------- */
function onRoomClick(id, mine){
  if(ONLINE) return onlineRoomClick(id, mine);
  if(movingMode){
    if(mine){ SFX.no(); toast('这就是你现在住的房间'); return; }
    if(baseRoom(id).occupied){ SFX.no(); toast('这间已经有人住啦'); return; }
    doMoveTo(id); return;
  }
  if(mine){ visiting = null; enterRoom(); return; }
  const info = baseRoom(id);
  if(!info.occupied){
    if(state.user.room){ SFX.no(); toast(`你已经住在 ${state.user.room} 啦，点自己家可以回去`); return; }
    openMoveIn(id); return;
  }
  openVisit(id, info);
}

function openMoveIn(id){
  const sheet = document.getElementById('moveSheet');
  document.getElementById('moveNo').textContent = id;
  const inp = document.getElementById('moveName');
  inp.value = '';
  inp.placeholder = ROOM_PRE[Math.floor(Math.random()*ROOM_PRE.length)] + ROOM_SUF[Math.floor(Math.random()*ROOM_SUF.length)];
  document.getElementById('moveAlone').classList.add('on');
  document.getElementById('moveShare').classList.remove('on');
  moveSheetRoom = id;
  maskEl.classList.add('show'); sheet.classList.add('show');
}
let moveSheetRoom = null, moveShare = false;
function enterRoom(){
  show('room');
  renderRoom();
}
function renderRoom(){
  if(!state.user.room){ show('lobby'); return; }
  document.getElementById('plateNo').textContent = state.user.room;
  document.getElementById('plateName').textContent = state.user.roomName || '我的小窝';
  const mates = state.user.mates || [];
  const pending = (state.user.applicants||[]).length;
  const plateGang = document.getElementById('plateGang');
  if(plateGang) plateGang.innerHTML = gangLineHtml();
  document.getElementById('plateMates').textContent = mates.length
    ? `合住 · ${mates.join(' & ')}`
    : (state.user.shareOpen ? (pending ? `待室友 · ${pending} 人申请` : '待室友 · 已开放合住') : '独居');
  renderMateBar();
  maybeVisitor();
}

/* ---------- 展示栏 ---------- */
let boardOwner = null;   // null=自己的展示栏，否则是邻居房号
function boardData(){
  if(ONLINE && boardOwner) return {board: online.visitBoard || {}, star: online.visitBoardStar || {}, room: boardOwner, roomName: online.visitName || '', gang: online.visitGang || '', mine:false};
  if(!boardOwner) return {board: state.board, star: state.boardStar || {}, room: state.user.room, roomName: state.user.roomName,
    gang: gangNameOf(), mine:true};
  const info = baseRoom(boardOwner);
  return {board: info.board, star: info.boardStar || {}, room: boardOwner, roomName: info.roomName, gang: info.gangName || '', mine:false};
}
function renderBoard(){
  const d = boardData();
  document.querySelector('.wall-title').textContent = d.mine ? '🖼 我的展示栏' : `🖼 ${d.room} · ${d.roomName} 的展示栏`;
  document.getElementById('boardTip').textContent = d.mine
    ? '点闪卡可换成你已获得的其它分数 · 串门的人也能看到'
    : '这是邻居的展示栏，只能看哦';
  const row = document.getElementById('cardRow');
  row.innerHTML = Object.keys(CROPS).map(k=>{
    const c = CROPS[k];
    const sc = d.board[k] || 0;
    const st = Math.max(0, Math.min(5, +((d.star||{})[k]) || 0));
    return `<div class="fcard${sc?'':' none'}" data-k="${k}">
      <img src="${c.mutIcon}" alt="">
      <div class="cn">${c.mutName}</div>
      <div class="st">${sc && st ? '★'.repeat(st) : '&nbsp;'}</div>
      <div class="cs">${sc?fmt(sc):'未展出'}</div>
      <div class="cr">${escapeHtml(d.room || '')}${d.room?' · ':''}${escapeHtml(d.roomName || '')}</div>
      <div class="cr">${escapeHtml(d.gang || '')}</div>
    </div>`;
  }).join('');
  if(d.mine){
    row.querySelectorAll('.fcard').forEach(el=>{
      el.addEventListener('click', ()=>openPick(el.dataset.k));
    });
  }
}
function bestMutOf(k){
  const list = state.mut.filter(m=>m.k===k).map(m=>m.score);
  return list.length ? Math.max(...list) : 0;
}
function openPick(k){
  if(ONLINE) return onlinePick(k);
  const list = state.mut.filter(m=>m.k===k).map(m=>({score:m.score, t:m.t})).sort((a,b)=>b.score-a.score);
  const c = CROPS[k];
  document.getElementById('pickTitle').textContent = `${c.mutName} · 选择展出分数`;
  const box = document.getElementById('pickList');
  box.innerHTML = (state.board[k] ? `<div class="pickrow" data-s="0"><span class="sc" style="color:#B8A488;font-size:14px">不展出</span></div>` : '')
    + (list.length ? list.map(m=>`<div class="pickrow${state.board[k]===m.score?' on':''}" data-s="${m.score}">
        <span class="sc">${fmt(m.score)}</span>
        <span class="dt">${new Date(m.t||Date.now()).toLocaleDateString('zh-CN')}</span>
        ${state.board[k]===m.score?'<span class="cur">展出中</span>':''}
      </div>`).join('')
      : `<div class="empty-tip">这类作物还没出过异变，先去收获碰碰运气吧 🍀</div>`);
  box.querySelectorAll('.pickrow').forEach(r=>r.addEventListener('click', ()=>{
    state.board[k] = +r.dataset.s || 0;
    save(); closeSheet(); renderBoard();
    toast(state.board[k] ? `已把 ${fmt(state.board[k])} 挂上展示栏` : '已从展示栏取下');
  }));
  maskEl.classList.add('show'); document.getElementById('pickSheet').classList.add('show');
}

/* ---------- 串门 ---------- */
/* ---------- 好友（申请制） ---------- */
let visitSheetRoom = null;
function isFriend(id){ return (state.friends||[]).includes(id); }
function isRequesting(id){ return (state.friends||[]).length>=0 && (state.friendOut||[]).some(o=>o.id===id); }
function nowMs(){ return Date.now(); }
function ago(t){
  const d = Math.max(0, Math.round((nowMs() - t)/1000));
  if(d < 60) return '刚刚';
  if(d < 3600) return Math.floor(d/60) + ' 分钟前';
  if(d < 86400) return Math.floor(d/3600) + ' 小时前';
  return Math.floor(d/86400) + ' 天前';
}
function reqFriend(id){
  if(ONLINE) return onlineReqFriend(id);
  if(isFriend(id)) return 'friend';
  if(isRequesting(id)) return 'pending';
  state.friendOut.push({id, due: nowMs() + 3000 + Math.floor(Math.random()*3000)});
  save(); renderFriends(); renderFriendDot();
  return 'sent';
}
function checkFriendReq(){
  if(ONLINE) return;
  if(!(state.friendOut||[]).length) return;
  const now = Date.now();
  let changed = false;
  state.friendOut = state.friendOut.filter(o=>{
    if(now >= o.due){
      if(!isFriend(o.id)) state.friends.push(o.id);
      changed = true;
      const info = baseRoom(o.id);
      toast(`${info.mates[0]||o.id} 同意了你的好友申请 🤝`);
      beep(760,.1,'sine',.05);
      return false;
    }
    return true;
  });
  if(changed){ save(); renderFriends(); renderFriendDot(); if(view==='lobby') renderLobby(); }
}
function incomingFriendReq(){
  if(ONLINE) return;
  const pool = ROOM_IDS.filter(id=>id!==myRoomId() && baseRoom(id).occupied && !isFriend(id)
    && !(state.friendOut||[]).some(o=>o.id===id) && !(state.friendIn||[]).some(o=>o.id===id));
  if(!pool.length || (state.friendIn||[]).length >= 3) return;
  const id = pool[Math.floor(Math.random()*pool.length)];
  state.friendIn.push({id, t: nowMs()});
  save(); renderFriendDot();
}
function addVisitor(id){
  if(!id || id === myRoomId()) return;
  const list = (state.visitors||[]).filter(v=>v.id!==id);
  list.unshift({id, t: nowMs()});
  state.visitors = list.slice(0,10);
  save();
}
function maybeVisitor(){
  if(ONLINE) return;
  if(!state.user.room) return;
  const last = (state.visitors||[])[0];
  if(last && nowMs() - last.t < 45000) return;
  if(Math.random() > 0.55) return;
  const pool = ROOM_IDS.filter(id=>id!==state.user.room && baseRoom(id).occupied);
  if(!pool.length) return;
  addVisitor(pool[Math.floor(Math.random()*pool.length)]);
}
function renderFriendDot(){
  const dot = document.getElementById('friendDot');
  if(!dot) return;
  /* 第 65 版：好友申请红点带数量（在线用后端返回的 incoming） */
  let n = (state.friendIn||[]).length;
  try{ if(ONLINE && typeof friendData !== 'undefined' && friendData && friendData.incoming) n = friendData.incoming.length; }catch(e){}
  const side = document.querySelector('.ghIco2[data-h="friend"] i');
  const txt = n ? String(Math.min(n, 9)) : '';
  if(side && side.getAttribute('data-unread') !== txt) side.setAttribute('data-unread', txt);
  if(!n){ dot.hidden = true; dot.textContent = ''; dot.classList.remove('num'); return; }
  dot.hidden = false; dot.classList.add('num');
  if(dot.textContent !== txt) dot.textContent = txt;
}
function renderFriends(){
  if(ONLINE) return onlineFriends();
  renderFriendDot();
  const box = document.getElementById('friendList');
  if(!box) return;
  const parts = [];
  const reqs = state.friendIn || [];
  if(reqs.length){
    parts.push(`<div class="fs-title">好友申请</div>` + reqs.map(o=>{
      const info = baseRoom(o.id);
      return `<div class="frow">
        <div class="fi">
          <div class="fn">${escapeHtml(info.mates[0]||o.id)} <span style="font-weight:700;font-size:10px;color:#A98F6B">· ${o.id} ${escapeHtml(info.roomName)}</span></div>
          <div class="fs">想加你为好友 · ${ago(o.t)}</div>
        </div>
        <button class="go" data-yes="${o.id}">同意</button>
        <button class="del" data-ign="${o.id}">忽略</button>
      </div>`;
    }).join(''));
  }
  const outs = state.friendOut || [];
  if(outs.length){
    parts.push(`<div class="fs-title">等待对方同意</div>` + outs.map(o=>{
      const info = baseRoom(o.id);
      return `<div class="frow">
        <div class="fi"><div class="fn">${o.id} · ${escapeHtml(info.roomName)}</div>
        <div class="fs">申请已发出，等对方点头…</div></div>
        <button class="del" data-cancel="${o.id}">撤回</button>
      </div>`;
    }).join(''));
  }
  const list = (state.friends||[]).filter(id=>id!==myRoomId())
    .map(id=>({id, info:baseRoom(id)})).filter(x=>x.info.occupied);
  parts.push(`<div class="fs-title">我的好友 · ${list.length}</div>`);
  parts.push(list.length ? list.map(({id,info})=>`<div class="frow" data-id="${id}">
      <div class="fi">
        <div class="fn">${id} · ${escapeHtml(info.roomName)}</div>
        <div class="fs">${escapeHtml(info.mates.join(' & '))}${info.mates.length>1?' 合住':''}${info.gangName ? ` · 🏯 ${escapeHtml(info.gangName)}` : ''}</div>
      </div>
      <button class="go" data-go="${id}">串门</button>
      <button class="del" data-del="${id}">移除</button>
    </div>`).join('') : `<div class="empty-tip" style="margin:2px 0 10px">还没有好友，去别人家门口发个申请吧 🤝</div>`);

  const vis = (state.visitors||[]).slice(0,6);
  parts.push(`<div class="fs-title">最近来访</div>`);
  parts.push(vis.length ? vis.map(v=>{
    const info = baseRoom(v.id);
    return `<div class="frow">
      <div class="fi">
        <div class="fn">${escapeHtml(info.mates[0]||v.id)} <span style="font-weight:700;font-size:10px;color:#A98F6B">· ${v.id}</span></div>
        <div class="fs">${escapeHtml(info.roomName)} · ${ago(v.t)}来串过门</div>
      </div>
      <button class="go" data-go="${v.id}">回访</button>
    </div>`;
  }).join('') : `<div class="empty-tip" style="margin:2px 0 10px">还没有人来串门，去邻居家逛逛吧～</div>`);

  box.innerHTML = parts.join('');

  box.querySelectorAll('[data-yes]').forEach(b=>b.addEventListener('click',()=>{
    const id = b.dataset.yes;
    state.friendIn = (state.friendIn||[]).filter(o=>o.id!==id);
    if(!isFriend(id)) state.friends.push(id);
    save(); renderFriends();
    toast(`已和 ${baseRoom(id).mates[0]} 成为好友，可以直接串门啦`);
    beep(760,.1,'sine',.05);
  }));
  box.querySelectorAll('[data-ign]').forEach(b=>b.addEventListener('click',()=>{
    state.friendIn = (state.friendIn||[]).filter(o=>o.id!==b.dataset.ign);
    save(); renderFriends(); toast('已忽略这条申请');
  }));
  box.querySelectorAll('[data-cancel]').forEach(b=>b.addEventListener('click',()=>{
    state.friendOut = (state.friendOut||[]).filter(o=>o.id!==b.dataset.cancel);
    save(); renderFriends(); toast('已撤回申请');
  }));
  box.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>visitFriend(b.dataset.go)));
  box.querySelectorAll('[data-del]').forEach(b=>b.addEventListener('click',()=>{
    state.friends = (state.friends||[]).filter(x=>x!==b.dataset.del); save(); renderFriends();
    toast('已从好友列表移除');
  }));
}
function visitFriend(id){
  if(ONLINE) return onlineVisitRoom(id);
  const info = baseRoom(id);
  if(!info.occupied){ SFX.no(); toast('这家已经搬走了'); return; }
  closeSheet();
  visiting = id; boardOwner = null;
  PLOTS = plotsFor(id);
  document.getElementById('visitWho').textContent = `${id} · ${info.roomName} · ${info.mates.join(' & ')} 家`;
  paintAll(); renderSeeds(); renderBag();
  show('balcony');
  toast(`${info.mates[0]} 家到啦，随便看 👀`);
  if(Math.random() < 0.35) incomingFriendReq();
}
function openFriends(){ renderFriends(); maskEl.classList.add('show');
  document.getElementById('friendSheet').classList.add('show'); beep(560,.09,'sine',.04); }

/* ---------- 公告 ---------- */
const NOTICES = [];   // 暂无公告
function openNotice(){
  const box = document.getElementById('noticeList');
  const live = (state.announce && String(state.announce.text || '').trim()) || '';
  if (live){
    box.innerHTML = `<div class="approw" style="align-items:flex-start">
        <span class="an" style="font-size:11px">●</span>
        <span class="as" style="color:#5B3D18;white-space:pre-wrap;line-height:1.6"><b style="font-size:12px">公寓公告</b><br>${escapeHtml(live)}</span>
      </div>`;
    document.getElementById('soundToggle').textContent = state.muted ? '已关闭' : '已开启';
    maskEl.classList.add('show'); document.getElementById('noticeSheet').classList.add('show');
    beep(600,.09,'sine',.04);
    return;
  }
  box.innerHTML = NOTICES.length
    ? NOTICES.map(([t,d],i)=>`<div class="approw" style="align-items:flex-start">
        <span class="an" style="font-size:11px">${i===0?'●':'·'}</span>
        <span class="as" style="color:#5B3D18"><b style="font-size:11.5px">${escapeHtml(t)}</b><br>${escapeHtml(d)}</span>
      </div>`).join('')
    : `<div class="empty-tip" style="padding:26px 8px 20px">暂无公告 · 敬请期待 🍃</div>`;
  document.getElementById('soundToggle').textContent = state.muted ? '已关闭' : '已开启';
  maskEl.classList.add('show'); document.getElementById('noticeSheet').classList.add('show');
  beep(600,.09,'sine',.04);
}

function openVisit(id, info){
  visitSheetRoom = id;
  const fb = document.getElementById('visitFrd');
  fb.textContent = isFriend(id) ? '⭐ 已是好友' : (isRequesting(id) ? '⏳ 申请已发送' : '🤝 加为好友');
  fb.disabled = isFriend(id) || isRequesting(id);
  fb.style.opacity = fb.disabled ? .55 : 1;
  document.getElementById('visitTitle').textContent = `去 ${id} 「${info.roomName}」串门`;
  document.getElementById('visitSub').textContent = `住户：${info.mates.join(' / ')} · 可以帮忙浇水，也能偷走成熟的菜`;
  const sb = document.getElementById('visitShare');
  const canApply = ONLINE && info.shareOpen && (info.mates || []).length < 2;
  sb.style.display = canApply ? 'block' : 'none';
  sb.textContent = state.user.room ? '🤝 申请合住（通过后自动搬入 · 产量 ×2）' : '🤝 申请合住（产量 ×2）';
  sb.onclick = ()=>applyShareOnline(id);
  const btn = document.getElementById('visitGo');
  btn.onclick = ()=>{
    if(ONLINE) return onlineEnterVisit(id, info);
    closeSheet();
    visiting = id;
    PLOTS = plotsFor(id);
    document.getElementById('visitWho').textContent = `${id} · ${info.roomName} · ${info.mates.join(' / ')} 家`;
    paintAll(); renderSeeds(); renderBag();
    show('balcony');
    toast('进了邻居家，浇浇水或者偷点菜吧 👀');
  };
  maskEl.classList.add('show'); document.getElementById('visitSheet').classList.add('show');
}
function leaveVisit(){
  visiting = null; boardOwner = null;
  PLOTS = state.plots;
  paintAll();
  show(state.user.room ? 'room' : 'lobby');
}

/* ---------- 9. 启动 ---------- */
load(); PLOTS = state.plots; buildCells(); buildSeeds(); paintAll(); renderCoins(false); renderBag();
document.getElementById('marketBtn').addEventListener('click', ()=>{ if(window.__openBag) window.__openBag(); else openSheet(); });
document.getElementById('waterAllBtn').addEventListener('click', waterAll);
/* 第 65 版：有自动浇水道具时，浇水按钮直接显示已自动，表明不用再浇 */
function paintAutoWaterBtn(){
  const b = document.getElementById('waterAllBtn'); if(!b) return;
  const on = AUTO_WATER();
  const txt = on ? '🌊 已自动浇水' : '💧 一键浇水';
  if(b.textContent !== txt) b.textContent = txt;
  b.classList.toggle('onAuto', on);
}
window.__paintAutoWater = paintAutoWaterBtn;
/* 阳台一键浇水/收获左侧的「星级合成」 */
document.getElementById('fuseBtn').addEventListener('click', ()=>{
  if (window.__openFuse) window.__openFuse();
  else toast('合成功能还没准备好');
});
/* 阳台「🌿 后院」快速进入 */
document.getElementById('yardBtn').addEventListener('click', ()=>{
  if (window.__openYard) window.__openYard();
  else toast('后院还没准备好');
});
document.getElementById('autoWaterBtn').addEventListener('click', ()=>{
  if(AUTO_WATER()){
    toast('已开启自动浇水：所有作物永久 100% 水分，缺水按钮也不会出现 🌊');
    return;
  }
  if(typeof window.__openProperty === 'function') window.__openProperty();
  else toast('物业没准备好');
});

/* ---- 公寓相关交互 ---- */
document.getElementById('backBtn').addEventListener('click', ()=>{
  if(view === 'board' && visiting){ show('balcony'); return; }
  if(view === 'balcony' || view === 'board'){
    if(visiting) leaveVisit(); else show('room');
  } else show('lobby');
});
document.getElementById('toBalcony').addEventListener('click', ()=>{
  visiting = null; boardOwner = null; PLOTS = state.plots;
  paintAll(); show('balcony'); beep(620,.08,'sine',.045);
});
document.getElementById('toBoard').addEventListener('click', ()=>{
  boardOwner = null; show('board'); beep(560,.08,'sine',.045);
});
document.getElementById('visitBoard').addEventListener('click', ()=>{
  boardOwner = visiting; show('board'); beep(560,.08,'sine',.045);
});
document.getElementById('leaveVisit').addEventListener('click', leaveVisit);
document.getElementById('visitLobby').addEventListener('click', ()=>{
  visiting = null; boardOwner = null; PLOTS = state.plots;
  paintAll(); show('lobby');
  toast('往下挑一家继续串门 🚪');
});
document.getElementById('toVisit').addEventListener('click', ()=>{
  visiting = null; boardOwner = null;
  beep(560,.08,'sine',.045);
  if(typeof window.__openMapPanel === 'function') window.__openMapPanel(state.user.room ? Math.floor(Number(state.user.room)/100) : 1, true);
  else { show('lobby'); toast('点一间有人的房子敲门串门 🚪'); }
});
document.getElementById('roomCfg').addEventListener('click', openRoomCfg);
document.getElementById('mateBar').addEventListener('click', openMateSheet);
document.getElementById('friendBtn').addEventListener('click', openFriends);
document.getElementById('closeFriend').addEventListener('click', closeSheet);
const _nb = document.getElementById('noticeBtn'); if(_nb) _nb.addEventListener('click', openNotice);
document.getElementById('closeNotice').addEventListener('click', closeSheet);
document.getElementById('soundToggle').addEventListener('click', e=>{
  state.muted = !state.muted; save();
  e.target.textContent = state.muted ? '已关闭' : '已开启';
  if(!state.muted) beep(720,.1,'sine',.05);
});
document.getElementById('visitFrd').addEventListener('click', ()=>{
  const id = visitSheetRoom;
  if(!id) return;
  const r = reqFriend(id);
  const fb = document.getElementById('visitFrd');
  if(r === 'sent'){
    fb.textContent = '⏳ 申请已发送'; fb.disabled = true; fb.style.opacity = .55;
    toast(`好友申请已发给 ${id}，等对方同意后就出现在好友列表`);
  } else if(r === 'pending') toast('申请还在等对方同意，别急～');
  else toast('你们已经是好友啦');
});
document.getElementById('mateClose').addEventListener('click', closeSheet);
document.getElementById('rsClose').addEventListener('click', closeSheet);
document.getElementById('rsAlone').addEventListener('click', ()=>{
  rsShare = false;
  document.getElementById('rsAlone').classList.add('on');
  document.getElementById('rsShare').classList.remove('on');
});
document.getElementById('rsShare').addEventListener('click', ()=>{
  rsShare = true;
  document.getElementById('rsShare').classList.add('on');
  document.getElementById('rsAlone').classList.remove('on');
});
document.getElementById('rsSave').addEventListener('click', ()=>{
  const nm = (document.getElementById('rsName').value || '').trim().slice(0,8);
  if(ONLINE) return onlineSettings({name: nm || undefined, shareOpen: rsShare});
  if(nm) state.user.roomName = nm;
  const hadMate = (state.user.mates||[]).length > 0;
  if(rsShare){
    if(!hadMate) openShare();
  }else{
    state.user.mates = [];
    state.user.shareOpen = false;
    state.user.applicants = [];
  }
  save(); closeSheet(); renderRoom();
  if(!rsShare && hadMate) toast('已改为单人入住，合住加成取消了');
  else if(rsShare && !hadMate) toast('已开放合住：邻居会来申请，同意后才算合住 🤝');
  else toast(`已保存：${state.user.room}「${state.user.roomName}」`);
});
document.getElementById('rsMove').addEventListener('click', ()=>{
  closeSheet(); startMove();
});
document.getElementById('moveCancelBtn').addEventListener('click', ()=>{
  movingMode = false; document.getElementById('moveBar').classList.remove('on');
  show(state.user.room ? 'room' : 'lobby');
});
document.getElementById('pickClose').addEventListener('click', closeSheet);
document.getElementById('visitCancel').addEventListener('click', closeSheet);
document.getElementById('stealGo').addEventListener('click', doSteal);
document.getElementById('stealCancel').addEventListener('click', ()=>{ stealIdx=-1; closeSheet(); });
document.getElementById('moveCancel').addEventListener('click', closeSheet);
document.getElementById('moveAlone').addEventListener('click', ()=>{
  moveShare = false;
  document.getElementById('moveAlone').classList.add('on');
  document.getElementById('moveShare').classList.remove('on');
});
document.getElementById('moveShare').addEventListener('click', ()=>{
  moveShare = true;
  document.getElementById('moveShare').classList.add('on');
  document.getElementById('moveAlone').classList.remove('on');
});
document.getElementById('moveGo').addEventListener('click', ()=>{
  const id = moveSheetRoom;
  if(!id) return;
  const nm = (document.getElementById('moveName').value || document.getElementById('moveName').placeholder || '我的小窝').trim().slice(0,8);
  if(ONLINE) return onlineMoveIn(id, nm, moveShare);
  state.user = {room:id, roomName:nm, mates:[], shareOpen:false, applicants:[]};
  if(moveShare) openShare();
  state.pos = 'room';
  PLOTS = state.plots;
  save(); closeSheet();
  paintAll();
  show('room');
  toast(moveShare ? `入住成功！已开放合住，邻居申请要你点头 🤝` : `入住成功！这里是 ${id}「${nm}」`);
});
document.getElementById('harvestAllBtn').addEventListener('click', harvestAll);
const _plantAllBtn = document.getElementById('plantAllBtn');
if(_plantAllBtn) _plantAllBtn.addEventListener('click', ()=>openPlantAllPicker());
document.getElementById('rankBtn').addEventListener('click', openRank);
document.getElementById('closeRank').addEventListener('click', closeSheet);
document.getElementById('mailBtn').addEventListener('click', openMail);
document.getElementById('closeMail').addEventListener('click', closeSheet);
maskEl.addEventListener('click', closeSheet);
document.getElementById('closeSheet').addEventListener('click', closeSheet);
document.getElementById('sellAll').addEventListener('click', ()=>{
  CROP_KEYS.forEach(k=>{ if(state.bag[k]>0) sell(k, state.bag[k]); });
  renderGoods();
});

requestAnimationFrame(tick);
if(!ONLINE) setTimeout(()=>{
  renderCoins(false); renderBag();
if(!state.user.room){ show('lobby'); }
else if(state.pos === 'balcony'){ visiting = null; PLOTS = state.plots; paintAll(); show('balcony'); }
else if(state.pos === 'board'){ show('board'); }
else { show('room'); }
}, 40);


/* =========================================================================
   在线模式（真后端）：账号 / 门厅 / 种植 / 串门 / 好友 / 排行 / 合住
   —— 没配 API_BASE 时整段不生效，纯本地试玩照旧
   ========================================================================= */

const AUTH_KEY = 'lingxi_token', DEV_KEY = 'lingxi_device';
let TOKEN = localStorage.getItem(AUTH_KEY) || '';
const online = { ready:false, busy:false, roomUid:{}, visitBoard:{}, visitBoardStar:{}, visitName:'' };
let ME = null;

function deviceId(){
  let d = localStorage.getItem(DEV_KEY);
  if(!d){ d = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2,8); localStorage.setItem(DEV_KEY, d); }
  return d;
}

async function api(method, path, body){
  /* CloudBase 网关只把 POST 的 JSON body 传给函数（路径/头会丢），
     所以接口名、方法、令牌都塞进 body，后端按 r/m/t 解析。 */
  const payload = Object.assign({}, (body && typeof body === 'object') ? body : {}, {r: path, m: method});
  if(TOKEN) payload.t = TOKEN;
  let r;
  /* 第 71 版：请求加超时，弱网别让页面无限转圈 */
  const ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
  const tid = ctrl ? setTimeout(function(){ try{ ctrl.abort(); }catch(_){} }, 15000) : null;
  try{
    r = await fetch(API_BASE, {
      method: 'POST',
      headers: {'content-type':'application/json'},
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined
    });
  }catch(err){
    if(tid) clearTimeout(tid);
    const aborted = (err && (err.name === 'AbortError')) || (ctrl && ctrl.signal && ctrl.signal.aborted);
    const e = new Error(aborted ? '网络太慢，15 秒没等到服务器回应' : '浏览器拒绝了这个请求（跨域被拦或网络不通）');
    e.code = aborted ? 'TIMEOUT' : 'CORS_OR_NET';
    throw e;
  }
  if(tid) clearTimeout(tid);
  let j = null;
  try{ j = await r.json(); }catch(e){
    const err = new Error('接口返回的不是数据（HTTP ' + r.status + '），可能地址写错或被网关拦了');
    err.code = 'BAD_JSON';
    throw err;
  }
  if(!j || j.ok !== true){
    const err = new Error((j && (j.message || j.msg)) || '请求失败');
    err.code = (j && (j.code || j.error)) || ('HTTP' + r.status);
    throw err;
  }
  return j.data;
}

/* ---------- 数据落位 ---------- */
function toLocalPlots(list){
  const out = Array.from({length:N}, ()=>({crop:null, growth:0, moist:0, stolen:false}));
  (list || []).forEach(p=>{
    const i = +p.idx;
    if(i >= 0 && i < N) out[i] = {crop: p.crop || null, growth: +p.growth || 0, moist: +p.moist || 0,
      stolen: !!p.stolen, buff: p.buff || null};
  });
  return out;
}

/* 把管理端写的线上公告渲染进「游戏公告」面板顶部 */
function syncNoticeLive(an){
  const box = document.getElementById('sheetNotice'); if (!box) return;
  const old = box.querySelector('.ntItem.live'); if (old) old.remove();
  const txt = String((an && an.text) || '').trim();
  if (!txt) return;
  const esc2 = t => String(t).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  const d = document.createElement('div');
  d.className = 'ntItem live';
  d.style.cursor = 'default';
  d.innerHTML = '<b>📢 公寓公告</b><span style="display:block;white-space:pre-wrap;line-height:1.6">' + esc2(txt.slice(0, 600)) + '</span>';
  const first = box.querySelector('.ntItem');
  if (first) box.insertBefore(d, first); else box.insertBefore(d, box.querySelector('#ntClose'));
}

/* ================= VIP（成长值） =================
   1–10 = VIP1，11–30 = VIP2，31–60 = VIP3，61–100 = VIP4，101–150 = VIP5 */
const VIP_TIERS = [0, 1, 11, 31, 61, 101];
function vipLevelOf(growth){
  const g = Math.max(0, Math.floor(+growth || 0));
  let lv = 0;
  for (let i = 1; i <= 5; i++) if (g >= VIP_TIERS[i]) lv = i;
  return lv;
}
function vipCls(lv){ return (lv >= 1 && lv <= 5) ? ('vipT' + lv) : ''; }
function vipTagHtml(lv){
  return (lv >= 1 && lv <= 5) ? ('<span class="vipTag ' + vipCls(lv) + '">VIP' + lv + '</span>') : '';
}
function vipProgressText(v){
  if (!v) return '';
  if (v.level >= 5) return `成长值 ${v.growth} · 已达 VIP5 顶层`;
  const need = Math.max(0, (v.next || 1) - v.growth);
  return `成长值 ${v.growth}${v.level ? ' · VIP' + v.level : ''} · 距 VIP${(v.level || 0) + 1} 还差 ${need}`;
}

/* 用玩家外观数据现画一张立绘（和别人头顶的小人同一套素材） */
const CARD_HERO_CACHE = new Map();
const CARD_HERO_PENDING = new Set();
/* 别人的衣服素材可能本端还没加载：先给默认图，图到齐后清缓存重画 */
window.__outfitWatchers = window.__outfitWatchers || [];
let PCARD_UID = null;
window.__outfitWatchers.push(()=>{
  CARD_HERO_CACHE.clear(); CARD_HERO_PENDING.clear();
  if (typeof window.__repaintChamp === 'function') window.__repaintChamp();
  /* 资料卡里的立绘也要换成真实衣服 */
  const box = document.getElementById('pcard');
  if (PCARD_UID && box && box.classList.contains('on')) openPlayerCard(PCARD_UID);
});
function cardHeroSrc(av){
  if (!av || typeof av !== 'object') return (window.LINGXI_ASSETS || {}).avatar || '';
  const k = JSON.stringify(av);
  if (CARD_HERO_CACHE.has(k)) return CARD_HERO_CACHE.get(k);
  const ready = (typeof window.__lxOutfitReady !== 'function') || window.__lxOutfitReady(av);
  let src = '';
  if (ready){
    try{
      if (window.__lxChar && window.__lxChar.bodyDataURL) src = window.__lxChar.bodyDataURL(av, 0, 200, 420);
    }catch(e){}
  }
  if (!src){
    src = (window.LINGXI_ASSETS || {}).avatar || '';
    if (!ready && typeof window.__lxEnsureOutfit === 'function' && !CARD_HERO_PENDING.has(k)){
      CARD_HERO_PENDING.add(k);
      try{ window.__lxEnsureOutfit(av); }catch(e){}
    }
    return src;   /* 不缓存占位图 */
  }
  CARD_HERO_CACHE.set(k, src);
  return src;
}

function ensurePlayerCard(){
  let box = document.getElementById('pcard');
  if (box) return box;
  box = document.createElement('div');
  box.id = 'pcard';
  box.innerHTML = '<div class="pcBox" id="pcardBox"></div>';
  document.body.appendChild(box);
  box.addEventListener('click', (e)=>{ if (e.target === box) box.classList.remove('on'); });
  return box;
}

async function openPlayerCard(uid){
  if (!uid) return;
  const box = ensurePlayerCard();
  PCARD_UID = uid;
  const body = document.getElementById('pcardBox');
  box.classList.add('on');
  body.innerHTML = '<div class="pcEmpty">读取资料…</div>';
  let d;
  try{ d = await api('GET', '/profile/view', { uid }); }
  catch(e){ body.innerHTML = '<div class="pcEmpty">' + escapeHtml(e.message || '资料读取失败') + '</div>'; return; }
  const lv = (d.vip && d.vip.level) || 0;
  const board = d.board || {}, bstar = d.boardStar || {};
  const CK = ['cabbage','potato','tomato'];
  const cmap = (typeof CROPS === 'object' && CROPS) ? CROPS : {};
  const bhtml = CK.map(k=>{
    const sc = +board[k] || 0, st = +bstar[k] || 0;
    const c = cmap[k] || { mutName: k, mutIcon: '' };
    return `<div class="pcB"><img src="${c.mutIcon || ''}" alt="">
      <div class="n">${escapeHtml(c.mutName || k)}</div>
      <div class="v">${sc ? fmt(sc) : '未展出'}</div>
      <div class="s">${sc && st ? '★'.repeat(Math.min(5, st)) : ''}</div></div>`;
  }).join('');
  const muts = d.muts || [];
  const MN = (typeof MNAME === 'object' && MNAME) ? MNAME : {};
  const MI = window.__lxIcons || ((typeof MICON === 'object' && MICON) ? MICON : {});
  const MNm = window.__lxMutNames || {};
  const mhtml = muts.length ? muts.map(m=>`<div class="pcM"><img src="${MI[m.crop] || ''}" alt="">
      <div class="n" style="font-weight:800;font-size:8.5px;color:#7B5A2E">${escapeHtml(MNm[m.crop] || '')}</div>
      <div class="s">${'★'.repeat(Math.min(5, +m.star || 1))}</div>
      <div class="v">${fmt(m.score)}</div></div>`).join('')
    : '<div class="pcEmpty" style="grid-column:1/-1">还没养出异变作物</div>';
  const friendBtn = d.isSelf ? '' : `<button id="pcFriend" ${d.isFriend ? 'disabled' : ''}>${d.isFriend ? '已是好友' : '加好友'}</button>`;
  body.innerHTML = `
    <div class="pcTop">
      <div class="pcHero"><img src="${cardHeroSrc(d.avatar)}" alt=""></div>
      <div style="min-width:0;flex:1">
        <div class="pcName">${vipTagHtml(lv)}<span>${escapeHtml(d.nickname || '住户')}</span></div>
        <div class="pcMeta">
          房间：${d.room ? escapeHtml(String(d.room.no)) + '「' + escapeHtml(d.room.name || '') + '」' : '还没入住'}<br>
          ${d.vip ? escapeHtml(vipProgressText(d.vip)) : ''}
        </div>
      </div>
    </div>
    <div class="pcSec"><h5>展示栏</h5><div class="pcBoard">${bhtml}</div></div>
    <div class="pcSec"><h5>异变作物展示栏</h5><div class="pcMuts">${mhtml}</div></div>
    <div class="pcOps">
      ${friendBtn}
      ${d.isSelf ? '' : '<button id="pcDm" class="ghost">私聊</button>'}
      <button id="pcClose" class="ghost">关闭</button>
    </div>`;
  const f = document.getElementById('pcFriend');
  if (f && !d.isFriend) f.onclick = async ()=>{
    f.disabled = true;
    try{ await api('POST', '/friends/request', { to: d.uid }); toast('好友申请已发出'); f.textContent = '已申请'; }
    catch(e){ toast(e.message || '申请失败'); f.disabled = false; }
  };
  const dm = document.getElementById('pcDm');
  if (dm) dm.onclick = ()=>{
    box.classList.remove('on');
    if (typeof window.__openDm === 'function') window.__openDm(d.uid, d.nickname);
    else if (typeof window.__openChat === 'function') window.__openChat();
  };
  document.getElementById('pcClose').onclick = ()=>box.classList.remove('on');
}

function paintVipTop(){
  const el = document.getElementById('ghVip');
  if (!el) return;
  const lv = (state.vip && state.vip.level) || 0;
  if (lv > 0){ el.hidden = false; el.className = 'vipTag ' + vipCls(lv); el.textContent = 'VIP' + lv; }
  else { el.hidden = true; el.textContent = ''; el.className = 'vipTag'; }
}

function paintVipPanel(){
  const tag = document.getElementById('pVipTag');
  const box = document.getElementById('pVipBox');
  if (!tag || !box) return;
  const v = state.vip || { growth: state.growth || 0, level: 0, next: 1 };
  const lv = v.level || 0;
  if (lv > 0){ tag.hidden = false; tag.className = 'vipTag ' + vipCls(lv); tag.textContent = 'VIP' + lv; }
  else { tag.hidden = true; tag.textContent = ''; }
  const pct = Math.max(0, Math.min(100, Number(v.pct) || 0));
  box.innerHTML = `<div style="font-weight:800;font-size:10.5px;font-family:inherit;color:#8A6A46;margin:3px 0 2px">${vipProgressText(v)}</div>
    <div style="height:6px;border-radius:4px;background:#F1E2C6;overflow:hidden">
      <i style="display:block;height:100%;width:${pct}%;border-radius:4px;background:linear-gradient(90deg,#8FC3F0,#C8A6F5,#FFC978)"></i>
    </div>`;
}

function applyState(d, keepVisiting){
  ME = d;
  if (d.announce) state.announce = d.announce;
  try{ syncNoticeLive(d.announce); }catch(e){}
  state.uid = d.user.uid;
  try{ localStorage.setItem('lingxi_uid', state.uid || ''); }catch(e){}
  state.nickname = d.user.nickname;
  state.hasAccount = !!d.user.hasAccount;
  state.hasChar = !!(d.user.hasChar || d.user.nickname && d.user.hasAccount && d.user.avatar);
  state.avatar = d.user.avatar || null;
  /* 第 84 版：头像选择（0 默认 / 1 古风）。老后端没有该字段时沿用本机选择 */
  if (d.user.avaPick !== undefined) state.avaPick = Math.max(0, Math.min(9, Number(d.user.avaPick) || 0));
  else { try{ state.avaPick = Math.max(0, Number(localStorage.getItem('lingxi_avapick')) || 0); }catch(e){ state.avaPick = 0; } }
  try{ localStorage.setItem('lingxi_avapick', String(state.avaPick || 0)); }catch(e){}
  state.skins = Array.isArray(d.user.skins) ? d.user.skins.slice() : [];
  /* 第 70 版：本机没有存档时，服装沿用服务器上存的那套（换装后重进不会变回默认款） */
  try{ if(window.__applyServerOutfit) window.__applyServerOutfit(d.user.avatar, state.skins); }catch(e){}
  state.coins = +d.user.coins || 0;
  state.bag = Object.assign({cabbage:0, potato:0, tomato:0}, d.user.bag || {});
  state.seeds = Object.assign({cabbage:0, potato:0, tomato:0}, d.user.seeds || {});
  state.board = Object.assign({cabbage:0, potato:0, tomato:0}, d.board || {});
  state.boardStar = d.boardStar || {};
  state.growth = +d.user.growth || 0;
  state.vip = d.user.vip || { growth: state.growth, level: 0, name: '', next: 1, need: 1 - state.growth, pct: 0 };
  try{ paintVipTop(); }catch(e){}
  try{ paintVipPanel(); }catch(e){}
  if(d.room){
    state.user = {
      room: d.room.no, roomName: d.room.name || '我的小窝',
      mates: (d.room.roommates || []).map(x=>x.nickname),
      shareOpen: !!d.room.shareOpen,
      applicants: (d.room.applicants || []).map(x=>x.nickname),
      applicantIds: (d.room.applicants || []).map(x=>x.uid),
      isOwner: !!d.room.isOwner,
      gangName: (d.user && d.user.gangName) || d.room.gangName || '',
      pots: Array.isArray(d.room.pots) ? d.room.pots : null,
      lingxi: !!(d.user && d.user.lingxi),
      /* 第 78 版：房间级资格（同住人并集），决定花盆给不给种 */
      entLingxi: !!(d.room.ent ? d.room.ent.lingxi : (d.room.flags && d.room.flags.lingxi)),
      entGang: !!(d.room.ent ? d.room.ent.gang : d.room.gangName),
      paidPot: !!(d.user && d.user.paidPot),
      rank: (d.user && d.user.rank) || null
    };
  }else{
    state.user = {room:null, roomName:'', mates:[], shareOpen:false, applicants:[], applicantIds:[],
                  gangName:(d.user && d.user.gangName) || '',
                  lingxi: !!(d.user && d.user.lingxi),
                  entLingxi: !!(d.user && d.user.lingxi),
                  entGang: !!(d.user && d.user.gangName),
                  rank: (d.user && d.user.rank) || null};
  }
  state.tools = { autoWater: Math.max(0, Math.round(+((d.user && d.user.tools && d.user.tools.autoWater) || 0))) };
  state.plots = toLocalPlots(d.plots);
  if(AUTO_WATER()) state.plots.forEach(p=>{ if(p.crop) p.moist = 100; });   // 自动浇水：水分常满
  if(!keepVisiting) PLOTS = state.plots;
  renderCoins(false); renderBag(); renderSeeds();
  if(typeof renderAccBtn === 'function') renderAccBtn();
  if(view === 'room') renderRoom();
  try{ if(typeof paintAutoWaterBtn === 'function') paintAutoWaterBtn(); }catch(e){}
}

/* ---------- 启动 ---------- */
let splashEl = null;
function splash(on, text){
  if(!splashEl){
    splashEl = document.createElement('div');
    splashEl.id = 'splash';
    splashEl.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;'+
      'flex-direction:column;gap:14px;background:radial-gradient(circle at 50% 35%,#FFF6E6,#F3DFC0 70%);'+
      'font-family:inherit;color:#7A5326;font-weight:900;letter-spacing:.5px;transition:opacity .25s';
    splashEl.innerHTML = '<div style="font-size:34px">🌿</div><div id="splashTxt" style="font-size:14px">正在进楼…</div>';
    document.body.appendChild(splashEl);
  }
  const t = splashEl.querySelector('#splashTxt');
  if(text && t) t.textContent = text;
  splashEl.style.display = on ? 'flex' : 'none';
  splashEl.style.opacity = on ? '1' : '0';
}

async function onlineBoot(opts){
  const manual = !!(opts && opts.manual);
  if(!manual) splash(true, '正在进楼…');
  try{
    if(!TOKEN){
      const d = await api('POST', '/auth/login', {deviceId: deviceId()});
      TOKEN = d.token; localStorage.setItem(AUTH_KEY, TOKEN);
    }
    let d;
    try{ d = await api('GET', '/me'); }
    catch(e){
      if(!manual && (e.code === 'NO_AUTH' || e.code === 'BAD_TOKEN')){
        TOKEN = ''; localStorage.removeItem(AUTH_KEY);
        const g = await api('POST', '/auth/login', {deviceId: deviceId()});
        TOKEN = g.token; localStorage.setItem(AUTH_KEY, TOKEN);
        d = await api('GET', '/me');
      }else throw e;
    }
    applyState(d);
    online.ready = true;
    netBannerHide();
    ensureAuthUI();
    await loadFriendData();
    paintAll();
    if(manual) return;
    splash(false);
    if(!state.user.room){ show('lobby'); }
    else if(state.pos === 'balcony'){ visiting = null; PLOTS = state.plots; paintAll(); show('balcony'); }
    else if(state.pos === 'board'){ show('board'); }
    else { show('room'); }
  }catch(e){
    if(manual){ throw e; }
    splash(false);
    show('lobby');
    netBanner(`后端连不上（${e.code || e.name || 'NETWORK'}）：${e.message || '请求被拦截'}
      <br><span style="opacity:.8;font-size:11px">接口地址 ${API_BASE}</span>`);
  }
}
window.__onlineBoot = onlineBoot;

/* ================= 第 65 版：启动自检 =================
   一处 JS 报错就可能让某个按钮变成「点了没反应」，这里在启动后主动体检一遍，
   发现缺模块就明确写出来，而不是让玩家猜。 */
function selfCheck(){
  const must = ['__openYard','__openFuse','__openBag','__openProperty','__openChat','__openAdmin','__repaintChamp'];
  const miss = must.filter(k => typeof window[k] !== 'function');
  const missObj = [];
  if(!window.__lxChar) missObj.push('__lxChar');
  if(typeof CROPS !== 'object' || !CROPS) missObj.push('CROPS');
  const doms = ['hall','floor','yard','screenBalcony','screenRoom'];
  const missDom = doms.filter(id => !document.getElementById(id));
  const ok = !miss.length && !missObj.length && !missDom.length;
  if(!ok) console.warn('[灵犀自检] 缺少模块：', miss, missObj, missDom);
  return { ok, miss, missObj, missDom };
}
window.__selfCheck = selfCheck;
function runSelfCheck(){
  const r = selfCheck();
  if(!r.ok){
    const all = [...r.miss, ...r.missObj, ...r.missDom];
    netBanner(`部分功能没加载成功（${all.join(' / ')}），请刷新页面；一直这样的话把这张截图发给我`);
  }
  return r;
}
window.__runSelfCheck = runSelfCheck;
/* 第 71 版：自检不再「2.2 秒一刀切」。
   单文件 1.9MB，手机上「下载 + 解析」要好几秒，以前这个定时器会在脚本还没跑完时报
   「模块缺失」，属于误报（还会一直挂红条吓人，玩家以为坏了点不到按钮）。
   现在：一直等到所有主脚本执行完（__lxReady）再体检；就绪后再给 8 秒补偿时间；
   体检通过会把红条自动收掉。 */
(function(){
  var t0 = Date.now(), done = false;
  function loop(){
    if(done) return;
    var ok = false;
    try{ ok = selfCheck().ok; }catch(e){ ok = false; }
    if(ok){ done = true; netBannerHide(); return; }
    var waited = Date.now() - t0;
    if(!window.__lxReady && waited < 180000) return setTimeout(loop, 500);   /* 还没加载完，耐心等（最多 3 分钟） */
    if(waited < (window.__lxReady ? 8000 : 185000)) return setTimeout(loop, 500);
    done = true;
    var r = selfCheck();
    var all = [].concat(r.miss, r.missObj, r.missDom);
    netBanner(`部分功能没加载成功（${all.join(' / ')}）${window.__lxErr ? '<br><span style="opacity:.85">报错：' + window.__lxErr + '</span>' : ''}
      <br><span style="opacity:.8;font-size:11px">多数是网速慢没下完，点重试即可；一直这样就截图发我</span>`);
  }
  setTimeout(loop, 1500);
})();

/* 顶部红条：把「点了没反应」变成能看懂的报错 */
function netBanner(html){
  let el = document.getElementById('netBanner');
  if(!el){
    el = document.createElement('div');
    el.id = 'netBanner';
    el.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:12000;background:#E4572E;color:#fff;' +
      'padding:10px 12px;font:800 12px/1.55 -apple-system,"PingFang SC","Microsoft YaHei",sans-serif;' +
      'display:flex;gap:10px;align-items:flex-start;box-shadow:0 4px 12px rgba(0,0,0,.25)';
    document.body.appendChild(el);
  }
  el.innerHTML = `<div style="flex:1">${html}</div>` +
    `<button id="netRetry" style="border:none;border-radius:10px;padding:5px 10px;font-weight:800;font-size:12px;font-family:inherit;` +
    `background:#fff;color:#C03A17">重试</button>` +
    `<button id="netClose" style="border:none;background:transparent;color:#fff;font-size:16px;line-height:1">×</button>`;
  document.getElementById('netRetry').onclick = ()=>location.reload();
  document.getElementById('netClose').onclick = ()=>el.remove();
}
function netBannerHide(){ const el = document.getElementById('netBanner'); if(el) el.remove(); }

/* ---------- 定时同步（服务端权威，客户端不自己长） ---------- */
let onlineNext = 0;
async function onlineTick(now){
  if(!online.ready || online.busy) return;
  if(now < onlineNext) return;
  if(document.querySelector('.sheet.show') || document.querySelector('.mutlayer.show')) return;
  onlineNext = now + 6000;
  try{
    const d = await api('GET', '/me');
    applyState(d, !!visiting);
    if(view === 'balcony' && !visiting) paintAll();
    if(view === 'lobby') renderFriendDot();
    if((state.user.applicants || []).length) renderMateBar();
  }catch(e){}
}

/* ---------- 种 / 浇 / 收 ---------- */
async function onlineCell(i, el){
  if(visiting) return onlineVisitCell(i, el, PLOTS[i]);
  if(!state.user.room){ toast('先入住，才有自己的花盆～'); return; }
  if(online.busy){ toast('上一个操作还在路上，稍等一下～'); return; }
  const p = PLOTS[i];
  if(!p.crop && isSpecial(i) && !potUnlocked(i)) return lockedPotTip(i);
  if(!p.crop && !seedPicked) return openSeedPicker(i, el);
  if(!p.crop) seedPicked = false;
  let body;
  if(!p.crop) body = {type:'plant', crop: state.seed};
  else if(isRipe(p)) body = {type:'harvest'};
  else{
    if(AUTO_WATER()){ toast('已开启自动浇水，作物一直水润，不用手动浇 🌊'); return; }
    if((+p.moist || 0) >= 95){
      SFX.no();
      return toast(`水分还足着（${Math.round(p.moist)}%），等它自己长大就行 💧`);
    }
    body = {type:'water'};
  }

  online.busy = true;
  try{
    const d = await api('POST', `/plots/${state.user.room}/${i}/action`, body);
    const cur = PLOTS[i] || p;   // 请求期间 applyState 可能换过数组，必须拿当前这盆
    if(body.type === 'plant'){
      state.coins = d.coins;
      cur.crop = body.crop; cur.stolen = false; cur.buff = (d.plot && d.plot.buff) || null;
      cur.growth = d.plot ? (+d.plot.growth || 0) : 0;
      cur.moist = d.plot ? (+d.plot.moist || 0) : 0;
      if(d.seeds) setSeeds(d.seeds);
      el.dataset.art = ''; paintCell(i); renderCoins(true); renderSeeds(); SFX.plant();
      // 兜底：下一帧再画一次，避免和定时同步抢时序导致盆里空着
      requestAnimationFrame(()=>{ el.dataset.art = ''; paintCell(i); });
      setTimeout(()=>{ el.dataset.art = ''; paintCell(i); }, 260);
      setTimeout(()=>{ el.dataset.art = ''; paintCell(i); }, 900);
      floater(el, '🌱', 'drop');
      if(d.buff) setTimeout(()=>toast(`✨ 金纹盆触发「${d.buff.name}」：${d.buff.desc}`), 380);
      else if(d.plot && d.plot.buff) setTimeout(()=>toast('✨ 金纹盆这次的增益已触发，点盆上的小图标可查看'), 380);
      if(seedsOf(state.seed) <= 0 && state.coins < CROPS[state.seed].seed){
        const cheap = CROP_KEYS.find(k=>seedsOf(k) > 0 || state.coins >= CROPS[k].seed);
        if(cheap){ state.seed = cheap; renderSeeds(); }
      }
    }else if(body.type === 'water'){
      cur.growth = d.plot.growth; cur.moist = d.plot.moist;
      paintCell(i); SFX.water(); droplets(el);
    }else{
      const k = cur.crop, n = d.gained;
      state.bag = Object.assign({cabbage:0,potato:0,tomato:0}, d.bag || state.bag);
      cur.crop = null; cur.growth = 0; cur.moist = 0; cur.stolen = false;
      el.dataset.art = ''; paintCell(i); renderBag(); SFX.harvest();
      floater(el, `+${n} ${CROPS[k].name}${(state.user.mates||[]).length ? ' 双倍' : ''}`);
      if(d.mutation) pushMut(d.mutation.crop, d.mutation.score);
      else toast(`收了 ${n} 个${CROPS[k].name}，去仓库换灵犀币吧～`);
    }
  }catch(e){
    if(e.code === 'WET'){ SFX.water(); toast('它已经喝饱水了，等它自己长大就行 💧'); }
    else { SFX.no(); toast(e.message || '操作失败了'); }
    // 不管哪种错误都跟服务端对一次账：弱网超时经常是「其实成功了但没收到回包」，
    // 不重拉就会一直空着盆，正是「播种后花盆不显示作物」的根因之一
    try{ const d = await api('GET','/me'); applyState(d); paintAll(); }catch(_){}
  }finally{
    online.busy = false;
  }
}

async function onlineWaterAll(){
  if(visiting || !state.user.room) return toast('回到自己家再一键浇水');
  const ids = [];
  for(let i=0;i<N;i++){
    const p = state.plots[i];
    if(p.crop && !isRipe(p) && p.moist < 95) ids.push(i);
  }
  if(!ids.length){ SFX.no(); toast('现在没有需要浇水的作物～'); return; }
  if(online.busy) return;
  online.busy = true;
  let n = 0;
  for(const i of ids){
    try{
      const d = await api('POST', `/plots/${state.user.room}/${i}/action`, {type:'water'});
      state.plots[i].moist = d.plot.moist; state.plots[i].growth = d.plot.growth;
      paintCell(i); n++;
    }catch(e){
      if(e.code === 'WET'){ state.plots[i].moist = 100; paintCell(i); n++; }
      else if(e.code === 'RIPE'){ state.plots[i].moist = 0; }
    }
  }
  online.busy = false; SFX.water();
  toast(n ? `给 ${n} 盆浇了水，等它们长大吧 💧` : '这些盆都还水润润的，等它们自己长大就好 💧');
}

async function onlineHarvestAll(){
  if(visiting || !state.user.room) return toast('回到自己家再一键收获');
  const ripe = [];
  for(let i=0;i<N;i++){
    const p = state.plots[i];
    if(p.crop && isRipe(p)) ripe.push(i);
  }
  if(!ripe.length){ SFX.no(); toast('还没有成熟的作物呢～'); return; }
  if(online.busy) return;
  online.busy = true;
  let total = 0;
  for(const i of ripe){
    const p = state.plots[i];
    if(!p.crop) continue;
    const k = p.crop;
    try{
      const d = await api('POST', `/plots/${state.user.room}/${i}/action`, {type:'harvest'});
      state.bag = Object.assign({cabbage:0,potato:0,tomato:0}, d.bag || state.bag);
      p.crop = null; p.growth = 0; p.moist = 0; p.stolen = false;
      if(cellEls[i]) cellEls[i].root.dataset.art = '';
      paintCell(i); renderBag(); total += d.gained;
      if(d.mutation) pushMut(d.mutation.crop, d.mutation.score);
    }catch(e){ toast(e.message || '有盆没收到'); }
    await new Promise(r=>setTimeout(r, 110));
  }
  online.busy = false; SFX.harvest();
  if(total) toast(`一口气收了 ${ripe.length} 盆，共 ${total} 个 🌾`);
}

/* ---------- 出售 ---------- */
async function onlineSell(k, n){
  if(!state.bag[k] || n <= 0) return;
  n = Math.min(n, state.bag[k]);
  try{
    const d = await api('POST', '/market/sell', {crop: k, count: n});
    state.bag = Object.assign({cabbage:0,potato:0,tomato:0}, d.bag || state.bag);
    state.coins = d.coins;
    renderCoins(true); renderBag(); renderSeeds(); SFX.coin();
    if(sheetEl.classList.contains('show')) renderGoods();
    toast(`卖出 ${n} 个${CROPS[k].name}，+${d.gain} 灵犀币${d.shared ? '（与室友平分）' : ''}`);
  }catch(e){ SFX.no(); toast(e.message || '卖不出去，稍后再试'); }
}

/* ---------- 门厅 ---------- */
async function onlineLobby(){
  const fEl = document.getElementById('floors');
  fEl.innerHTML = FLOORS.map(f=>`<button data-f="${f}" class="${f===lobbyFloor?'on':''}">${f}F</button>`).join('')
    + `<button data-f="hall" class="hallTab">🏠 大堂</button>`;
  fEl.querySelectorAll('button').forEach(b=>b.addEventListener('click', ()=>{
    if(b.dataset.f === 'hall'){ if(window.__showHall) window.__showHall(); return; }
    lobbyFloor = +b.dataset.f; onlineLobby();
  }));
  const grid = document.getElementById('roomGrid');
  grid.innerHTML = `<div class="empty-tip" style="grid-column:1/-1;padding:26px 8px">正在看这层楼…</div>`;
  let rooms = [];
  try{
    const d = await api('GET', '/rooms?floor=' + lobbyFloor);
    rooms = d.rooms || [];
  }catch(e){
    grid.innerHTML = `<div class="empty-tip" style="grid-column:1/-1;padding:26px 8px">这层楼没连上，换个楼层或稍后再试</div>`;
  }
  const map = {};
  rooms.forEach(r=>{ map[r.no] = r; if((r.uids||[])[0]) online.roomUid[r.no] = r.uids[0]; });

  const ids = [];
  for(let i=1;i<=PER_FLOOR;i++) ids.push(String(lobbyFloor*100+i));
  grid.innerHTML = ids.map(id=>{
    const info = map[id];
    const isMine = info ? (info.uids||[]).includes(state.uid) : (id === myRoomId());
    if(isMine){
      const mates = state.user.mates || [];
      return `<div class="roomcard mine" data-id="${id}" data-mine="1">
        <div class="no">${id}</div>
        <div class="nm">${escapeHtml(state.user.roomName || '我的小窝')}</div>
        <div class="who"><i class="dot"></i>我${mates.length?' & '+escapeHtml(mates.join(' & '))+' 合住':''}</div>
        ${gangLineHtml()}
        <span class="tag">我的家</span>
      </div>`;
    }
    if(!info){
      return `<div class="roomcard empty" data-id="${id}">
        <div class="no">${id}</div>
        <div class="nm">空房待入住</div>
        <div class="who">${state.user.room ? '点这里搬过来' : '点这里入住'}</div>
      </div>`;
    }
    return `<div class="roomcard" data-id="${id}">
      <div class="no">${id}</div>
      <div class="nm">${escapeHtml(info.name)}</div>
      <div class="who"><i class="dot"></i>${escapeHtml((info.members||[]).join(' & '))}${(info.members||[]).length>1?' 合住':''}</div>
      ${info.gangName ? `<div class="gangline">🏯 ${escapeHtml(info.gangName)}</div>` : '<div class="gangline"></div>'}
      <span class="tag">${isFriend(id)?'⭐ 好友':(info.shareOpen?'可合住':'串门')}</span>
    </div>`;
  }).join('');

  grid.querySelectorAll('.roomcard').forEach(c=>{
    c.addEventListener('click', ()=>onlineRoomClick(c.dataset.id, c.dataset.mine === '1'));
  });
  paintLobbyQuick();
  renderFriends();
  document.getElementById('lobbyTip').textContent = state.user.room
    ? `已入住 ${state.user.room} · 点自己家回房间`
    : '还没有入住，选一间空房吧';
}

async function onlineRoomClick(id, mine){
  if(online.busy) return;
  if(movingMode){
    if(mine){ SFX.no(); return toast('这就是你现在住的房间'); }
    online.busy = true;
    try{
      if(state.user.room) await api('POST', '/rooms/leave', {});
      const d = await api('POST', '/rooms/move-in', {roomNo: id, name: state.user.roomName || undefined});
      applyState(d);
      movingMode = false;
      document.getElementById('moveBar').classList.remove('on');
      PLOTS = state.plots; paintAll();
      show('room');
      toast(`已搬到 ${id}「${state.user.roomName}」，花盆清空了，排行榜记录都还在`);
    }catch(e){ SFX.no(); toast(e.message || '搬家失败'); }
    online.busy = false;
    return;
  }
  if(mine){ visiting = null; boardOwner = null; PLOTS = state.plots; enterRoom(); return; }

  let info = null;
  try{
    const d = await api('GET', '/rooms?floor=' + lobbyFloor);
    info = (d.rooms || []).find(r=>r.no === id) || null;
    if(info && (info.uids||[])[0]) online.roomUid[id] = info.uids[0];
  }catch(e){}

  if(!info){
    if(state.user.room){ SFX.no(); return toast(`你已经住在 ${state.user.room} 啦，点自己家可以回去`); }
    return openMoveIn(id);
  }
  openVisit(id, {roomName: info.name, mates: info.members || [], uids: info.uids || [], shareOpen: !!info.shareOpen});
}

async function onlineEnterVisit(id, info){
  if(online.busy) return;
  online.busy = true;
  try{
    const d = await api('GET', `/rooms/${id}/view`);
    online.visitBoard = d.board || {};
    online.visitBoardStar = d.boardStar || {};
    online.visitName = d.name || '';
    online.visitGang = d.gangName || '';
    if((d.uids||[])[0]) online.roomUid[id] = d.uids[0];
    visiting = id; boardOwner = null;
    PLOTS = toLocalPlots(d.plots);
    document.getElementById('visitWho').textContent =
      `${id} · ${d.name || ''}${d.gangName ? ' · 🏯' + d.gangName : ''} · ${(d.members||[]).join(' / ')} 家`;
    closeSheet();
    paintAll(); renderSeeds(); renderBag();
    show('balcony');
    toast(`${(d.members||['邻居'])[0]} 家到啦，随便看 👀`);
  }catch(e){
    SFX.no(); toast(e.message || '这家暂时进不去');
  }
  online.busy = false;
}

function onlineVisitRoom(id){ return onlineEnterVisit(id, {}); }

async function onlineVisitCell(i, el, p){
  if(!p.crop){ SFX.no(); return toast('这盆还空着呢～'); }
  const c = CROPS[p.crop];
  if(p.growth >= c.total){
    if(p.stolen){ SFX.no(); return toast('这盆已经被顺过一次啦 🕶'); }
    stealIdx = i;
    document.getElementById('stealSub').textContent =
      `这盆${c.name}已经熟了，一次只顺手摘走 1 个归你；每盆只能偷一次。`;
    maskEl.classList.add('show'); document.getElementById('stealSheet').classList.add('show');
    return;
  }
  if(p.moist >= 95){ SFX.no(); return toast('它现在水灵灵的，不用浇～'); }
  if(online.busy) return;
  online.busy = true;
  try{
    const d = await api('POST', `/plots/${visiting}/${i}/action`, {type:'water'});
    p.growth = d.plot.growth; p.moist = d.plot.moist;
    paintCell(i); SFX.water(); droplets(el);
    toast(`帮邻居给${c.name}浇了水 💧`);
  }catch(e){ toast(e.message || '浇不上'); }
  online.busy = false;
}

async function onlineSteal(){
  const i = stealIdx;
  if(i < 0 || !visiting){ closeSheet(); return; }
  const p = PLOTS[i];
  if(!p || !p.crop){ closeSheet(); return; }
  const k = p.crop;
  closeSheet();
  if(online.busy) return;
  online.busy = true;
  try{
    const d = await api('POST', `/plots/${visiting}/${i}/action`, {type:'steal'});
    state.bag = Object.assign({cabbage:0,potato:0,tomato:0}, d.bag || state.bag);
    p.stolen = true;
    renderBag(); paintCell(i); SFX.coin();
    if(cellEls[i]) floater(cellEls[i].root, `+1 ${CROPS[k].name}`);
    toast(`顺手摘走 1 个${CROPS[k].name}，别让主人发现 🕶`);
    if(d.mutation){
      /* 第 84 版：偷到 60 万分以上，广播必须当场出现——不依赖轮询，也不怕弹窗盖住 */
      if((+d.mutation.score || 0) >= 600000){
        const c = CROPS[d.mutation.crop] || { mutName: '异变作物' };
        const b = d.mutation.broadcast || {};
        const item = {
          id: b.id || ('steal_' + Date.now()),
          text: b.text || ('赚麻了，' + (state.nickname || '我') + '在' + visiting + '意外获得' + d.mutation.score + '的' + c.mutName + '！'),
          at: b.at || Math.floor(Date.now() / 1000),
          score: d.mutation.score, crop: d.mutation.crop
        };
        if(window.__showBroadcast) window.__showBroadcast(item);
      }
      setTimeout(()=>pushMut(d.mutation.crop, d.mutation.score), 420);
    }
  }catch(e){ SFX.no(); toast(e.message || '没偷到'); }
  online.busy = false;
}

/* ---------- 入住 / 设置 / 合住 ---------- */
async function onlineMoveIn(id, nm, share){
  if(online.busy) return toast('正在处理上一步，稍等一下～');
  online.busy = true;
  const btn = document.getElementById('moveGo');
  const oldTxt = btn ? btn.textContent : '';
  if(btn){ btn.disabled = true; btn.textContent = '正在入住…'; }
  try{
    const d = await api('POST', '/rooms/move-in', {roomNo: id, name: nm});
    applyState(d);
    if(share) await api('POST', '/rooms/settings', {shareOpen: true});
    const s2 = await api('GET', '/me'); applyState(s2);
    closeSheet(); movingMode = false;
    document.getElementById('moveBar').classList.remove('on');
    PLOTS = state.plots; paintAll();
    show('room');
    toast(share ? '入住成功！已开放合住，邻居申请要你点头 🤝' : `入住成功！这里是 ${id}「${state.user.roomName}」`);
  }catch(e){
    SFX.no();
    if(e.code === 'CORS_OR_NET' || e.code === 'BAD_JSON'){
      netBanner(`入住没成功：${e.message}<br><span style="opacity:.8;font-size:11px">接口地址 ${API_BASE}</span>`);
    }else{
      toast(e.message || '入住失败');
    }
  }
  if(btn){ btn.disabled = false; btn.textContent = oldTxt || '确认入住'; }
  online.busy = false;
}

async function onlineSettings(patch){
  if(online.busy) return;
  const wasOpen = !!state.user.shareOpen, hadMate = (state.user.mates||[]).length > 0;
  online.busy = true;
  try{
    const body = {};
    if(patch.name) body.name = patch.name;
    if(typeof patch.shareOpen === 'boolean') body.shareOpen = patch.shareOpen && !hadMate;
    const d = await api('POST', '/rooms/settings', body);
    applyState(d);
    closeSheet(); renderRoom(); renderMateBar();
    if(typeof patch.shareOpen === 'boolean' && patch.shareOpen !== wasOpen){
      toast(patch.shareOpen ? '已开放合住：邻居会来申请，同意后才算合住 🤝' : '已改为单人入住');
    }else{
      toast(`已保存：${state.user.room}「${state.user.roomName}」`);
    }
  }catch(e){ SFX.no(); toast(e.message || '保存失败'); }
  online.busy = false;
}

async function onlineRespondShare(name, accept){
  const idx = (state.user.applicants || []).indexOf(name);
  const uid = idx >= 0 ? (state.user.applicantIds || [])[idx] : null;
  if(!uid) return toast('这条申请已经处理过了');
  try{
    await api('POST', '/rooms/respond-share', {applicant: uid, accept: !!accept});
    const d = await api('GET', '/me'); applyState(d);
    closeSheet(); renderRoom(); renderMateBar();
    toast(accept ? `和 ${name} 合住啦：产量翻倍，收益一人一半 🤝` : `已婉拒 ${name}`);
    if(accept) SFX.coin();
  }catch(e){ SFX.no(); toast(e.message || '处理失败'); }
}

/* ---------- 好友 / 来访 ---------- */
let friendData = {friends:[], incoming:[], outgoing:[]};
let visitorData = [];

async function loadFriendData(){
  try{ friendData = Object.assign({friends:[],incoming:[],outgoing:[]}, await api('GET','/friends')); }catch(e){}
  try{ visitorData = (await api('GET','/visitors')).list || []; }catch(e){}
  state.friends = (friendData.friends || []).map(f=>f.room).filter(Boolean);
  state.friendMeta = {};
  (friendData.friends || []).forEach(f=>{ if(f.room) state.friendMeta[f.room] = f; });
  state.friendIn = friendData.incoming || [];
  state.friendOut = friendData.outgoing || [];
  renderFriendDot();
}

async function onlineReqFriend(id){
  if(isFriend(id)) return 'friend';
  if((state.friendOut||[]).length && (state.friendOut||[]).some(o=>o.room === id)) return 'pending';
  let uid = online.roomUid[id];
  if(!uid){
    try{ const d = await api('GET', `/rooms/${id}/view`); uid = (d.uids||[])[0]; if(uid) online.roomUid[id] = uid; }catch(e){}
  }
  if(!uid){ toast('找不到这家的主人'); return 'fail'; }
  try{
    await api('POST', '/friends/request', {to: uid});
    await loadFriendData(); renderFriends();
    toast('好友申请已发出，等对方同意 🤝');
    return 'sent';
  }catch(e){
    toast(e.message || '申请发不出去');
    return 'fail';
  }
}

async function onlineFriendAction(kind, uid){
  try{
    if(kind === 'yes') await api('POST', '/friends/respond', {from: uid, accept: true});
    if(kind === 'ign') await api('POST', '/friends/respond', {from: uid, accept: false});
    if(kind === 'del') await api('POST', '/friends/remove', {uid});
    await loadFriendData(); renderFriends(); renderFriendDot();
    if(view === 'lobby') onlineLobby();
    toast(kind === 'yes' ? '已经成为好友，可以直接串门啦 ⭐' : kind === 'del' ? '已从好友列表移除' : '已忽略这条申请');
  }catch(e){ toast(e.message || '操作失败'); }
}

async function onlineFriends(){
  renderFriendDot();
  const box = document.getElementById('friendList');
  if(!box) return;
  box.innerHTML = `<div class="empty-tip" style="padding:20px 8px">正在看你的好友…</div>`;
  await loadFriendData();
  const parts = [];
  const inc = friendData.incoming || [];
  if(inc.length){
    parts.push(`<div class="fs-title">好友申请</div>` + inc.map(o=>`<div class="frow">
      <div class="fi">
        <div class="fn">${escapeHtml(o.nickname)} <span style="font-weight:700;font-size:10px;color:#A98F6B">· ${escapeHtml(o.room||'')} ${escapeHtml(o.roomName||'')}</span></div>
        <div class="fs">想加你为好友${o.gangName ? ` · 🏯 ${escapeHtml(o.gangName)}` : ''}</div>
      </div>
      <button class="go" data-yes="${o.uid}">同意</button>
      <button class="del" data-ign="${o.uid}">忽略</button>
    </div>`).join(''));
  }
  const out = friendData.outgoing || [];
  if(out.length){
    parts.push(`<div class="fs-title">等待对方同意</div>` + out.map(o=>`<div class="frow">
      <div class="fi"><div class="fn">${escapeHtml(o.nickname)} · ${escapeHtml(o.room||'')} ${escapeHtml(o.roomName||'')}</div>
      <div class="fs">申请已发出，等对方点头…</div></div>
      <button class="del" data-del="${o.uid}">撤回</button>
    </div>`).join(''));
  }
  const fr = (friendData.friends || []);
  parts.push(`<div class="fs-title">我的好友 · ${fr.length}</div>`);
  parts.push(fr.length ? fr.map(f=>`<div class="frow">
      <div class="fi">
        <div class="fn">${escapeHtml(f.room || '')} · ${escapeHtml(f.roomName || '')}</div>
        <div class="fs">${escapeHtml(f.nickname || '')}${f.gangName ? ` · 🏯 ${escapeHtml(f.gangName)}` : ''}</div>
      </div>
      ${f.room ? `<button class="go" data-go="${f.room}">串门</button>` : ''}
      <button class="del" data-del="${f.uid}">移除</button>
    </div>`).join('') : `<div class="empty-tip" style="margin:2px 0 10px">还没有好友，去别人家门口发个申请吧 🤝</div>`);

  const vis = (visitorData || []).slice(0, 8);
  parts.push(`<div class="fs-title">最近来访</div>`);
  parts.push(vis.length ? vis.map(v=>`<div class="frow">
      <div class="fi">
        <div class="fn">${escapeHtml(v.nickname)} <span style="font-weight:700;font-size:10px;color:#A98F6B">· ${escapeHtml(v.room||'')}</span></div>
        <div class="fs">${escapeHtml(v.roomName||'')} · ${ago((v.at||0)*1000)}来串过门</div>
      </div>
      ${v.room ? `<button class="go" data-go="${v.room}">回访</button>` : ''}
    </div>`).join('') : `<div class="empty-tip" style="margin:2px 0 10px">还没有人来串门，去邻居家逛逛吧～</div>`);

  box.innerHTML = parts.join('');
  box.querySelectorAll('[data-yes]').forEach(b=>b.addEventListener('click', ()=>onlineFriendAction('yes', b.dataset.yes)));
  box.querySelectorAll('[data-ign]').forEach(b=>b.addEventListener('click', ()=>onlineFriendAction('ign', b.dataset.ign)));
  box.querySelectorAll('[data-del]').forEach(b=>b.addEventListener('click', ()=>onlineFriendAction('del', b.dataset.del)));
  box.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click', ()=>{ closeSheet(); onlineVisitRoom(b.dataset.go); }));
}

/* ---------- 排行榜 / 展示栏 ---------- */
async function onlineRank(){
  const keys = Object.keys(CROPS);
  rankListEl.innerHTML = `
    <div class="tabs" id="rankTabs">${keys.map(k=>{
      const c = CROPS[k];
      return `<button data-k="${k}" class="${k===rankTab?'on':''}">
        <img src="${c.mutIcon}" alt=""><span>${c.mutName}</span></button>`;
    }).join('')}</div>
    <div id="rankRows"><div class="empty-tip">正在翻榜单…</div></div>`;
  document.getElementById('rankTabs').querySelectorAll('button').forEach(b=>{
    b.addEventListener('click', ()=>{ rankTab = b.dataset.k; onlineRank(); });
  });
  let rows = [];
  try{ rows = (await api('GET', '/rank?crop=' + rankTab)).list || []; }catch(e){}
  const box = document.getElementById('rankRows');
  if(!box) return;
  box.innerHTML = rows.length
    ? rows.map((e,i)=>`<div class="rkrow ${i<3?'t'+(i+1):''} ${e.room===state.user.room?'me':''}">
        <span class="no">${i+1}</span>
        <span class="rm">
          <b>${e.room} · ${escapeHtml(e.roomName || '')}</b>
          <span>住户 ${escapeHtml((e.members||[]).join(' & '))}${e.room===state.user.room?'（你）':''}</span>
          ${e.gangName ? `<span class="gangline">🏯 ${escapeHtml(e.gangName)}</span>` : ''}
        </span>
        <span class="sc">${fmt(e.score)}</span>
      </div>`).join('')
    : `<div class="empty-tip">这个品种还没有人上榜，快去挂一张闪卡吧 🃏</div>`;
}

async function onlinePick(k){
  const c = CROPS[k];
  document.getElementById('pickTitle').textContent = `${c.mutName} · 选择展出分数`;
  const box = document.getElementById('pickList');
  box.innerHTML = `<div class="empty-tip">正在读你的闪卡…</div>`;
  maskEl.classList.add('show'); document.getElementById('pickSheet').classList.add('show');
  let list = [];
  try{ list = (await api('GET', '/mutations?crop=' + k)).list || []; }catch(e){}
  const cur = state.board[k] || 0;
  box.innerHTML = (cur ? `<div class="pickrow" data-s="0"><span class="sc" style="color:#B8A488;font-size:14px">不展出</span></div>` : '')
    + (list.length ? list.map(m=>`<div class="pickrow${cur===m.score?' on':''}" data-s="${m.score}" data-star="${Math.max(1,Math.min(5,+m.star||1))}">
        <span class="sc">${fmt(m.score)}</span>
        <span class="dt">${new Date((m.at||0)*1000).toLocaleDateString('zh-CN')}</span>
        ${cur===m.score?'<span class="cur">展出中</span>':''}
      </div>`).join('')
      : `<div class="empty-tip">这类作物还没出过异变，先去收获碰碰运气吧 🍀</div>`);
  box.querySelectorAll('.pickrow').forEach(r=>r.addEventListener('click', async ()=>{
    const sc = +r.dataset.s || 0;
    const st = Math.max(1, Math.min(5, +r.dataset.star || 1));
    try{
      await api('POST', '/boards', {crop: k, score: sc, star: st});
      state.board[k] = sc;
      if (sc) state.boardStar[k] = st; else delete state.boardStar[k];
      closeSheet(); renderBoard();
      toast(sc ? `已把 ${fmt(sc)} 挂上展示栏` : '已从展示栏取下');
    }catch(e){ SFX.no(); toast(e.message || '挂不上去'); }
  }));
}

/* ---------- 账号：游客升级 / 账号密码登录 ---------- */
function ensureAuthUI(){
  if(document.getElementById('authSheet')) return;
  const btn = document.createElement('button');
  btn.className = 'close';
  btn.id = 'rsAccount';
  btn.style.cssText = 'background:#fff;box-shadow:0 3px 0 #EBDCC2;margin-bottom:8px';
  btn.textContent = '👤 我的资料 / 账号（昵称、房间名、换设备找回）';
  const rsSave = document.getElementById('rsSave');
  rsSave.parentNode.insertBefore(btn, rsSave);
  btn.addEventListener('click', ()=>{
    if(state.hasAccount && state.uid) return openProfile();
    openAuth('bind');
  });

  const sheet = document.createElement('div');
  sheet.className = 'sheet';
  sheet.id = 'authSheet';
  sheet.innerHTML = `
    <h3 id="auTitle">👤 账号</h3>
    <div class="sub" id="auSub"></div>
    <input id="auName" maxlength="20" placeholder="账号：3~20 位字母/数字/下划线"
      style="width:100%;border:none;border-radius:14px;padding:12px 14px;font-family:inherit;
      font-size:15px;font-weight:800;color:#5B3D18;background:#fff;box-shadow:0 3px 0 #EBDCC2;outline:none;margin-bottom:10px">
    <input id="auPass" type="password" maxlength="32" placeholder="密码：至少 6 位"
      style="width:100%;border:none;border-radius:14px;padding:12px 14px;font-family:inherit;
      font-size:15px;font-weight:800;color:#5B3D18;background:#fff;box-shadow:0 3px 0 #EBDCC2;outline:none;margin-bottom:14px">
    <button class="close" id="auDo" style="background:linear-gradient(180deg,#FFDF95,#F6BE55);box-shadow:0 4px 0 #C08B33">保存</button>
    <button class="close" id="auSwitch" style="background:#fff;box-shadow:0 3px 0 #EBDCC2;margin-top:8px">已有账号，去登录</button>
    <button class="close" id="auClose" style="background:#fff;box-shadow:0 3px 0 #EBDCC2;margin-top:8px">收起</button>`;
  document.body.appendChild(sheet);

  document.getElementById('auClose').addEventListener('click', closeSheet);
  document.getElementById('auSwitch').addEventListener('click', ()=>{
    authMode = authMode === 'bind' ? 'login' : 'bind';
    openAuth(authMode);
  });
  document.getElementById('auDo').addEventListener('click', doAuth);
}

let authMode = 'bind';
function openAuth(mode){
  ensureAuthUI();
  authMode = mode || 'bind';
  const bind = authMode === 'bind';
  document.getElementById('auTitle').textContent = bind ? '👤 注册 / 设置账号密码' : '👤 登录已有账号';
  document.getElementById('auSub').innerHTML = bind
    ? '给这个身份设一个账号密码：换手机、换浏览器都能找回小屋。<br>已经有账号了？点下面「已有账号，去登录」。'
    : '用账号密码登录，回到你原来的小屋（金币、房间、好友都在）。';
  document.getElementById('auDo').textContent = bind ? '注册 / 保存账号密码' : '登录';
  document.getElementById('auSwitch').textContent = bind ? '已有账号，去登录' : '还没有账号？去注册';
  document.getElementById('auName').value = '';
  document.getElementById('auPass').value = '';
  maskEl.classList.add('show'); document.getElementById('authSheet').classList.add('show');
}

async function doAuth(){
  const name = (document.getElementById('auName').value || '').trim();
  const pwd = document.getElementById('auPass').value || '';
  const btn = document.getElementById('auDo');
  if(!/^[a-zA-Z0-9_]{3,20}$/.test(name)) return toast('账号要 3~20 位字母、数字或下划线');
  if(pwd.length < 6) return toast('密码至少 6 位');
  btn.disabled = true; const oldTxt = btn.textContent; btn.textContent = '处理中…';
  try{
    const d = await api('POST', authMode === 'bind' ? '/auth/register' : '/auth/login-password',
      {username: name, password: pwd});
    TOKEN = d.token; localStorage.setItem(AUTH_KEY, TOKEN);
    const s2 = await api('GET', '/me'); applyState(s2);
    closeSheet();
    renderRoom(); if(view === 'lobby') onlineLobby();
    toast(authMode === 'bind' ? '账号已创建，换手机也能找回这个小屋 🔐' : `欢迎回来，${state.nickname}`);
  }catch(e){
    if(e.code === 'CORS_OR_NET' || e.code === 'BAD_JSON') netBanner(`连不上后端：${e.message}`);
    else toast(e.message || '没成功，再试一次');
  }
  btn.disabled = false;
  btn.textContent = oldTxt || (authMode === 'bind' ? '注册 / 保存账号密码' : '登录');
}

/* ---------- 合住申请（串门时申请） ---------- */
async function applyShareOnline(roomNo){
  try{
    await api('POST', '/rooms/apply-share', {roomNo: String(roomNo)});
    closeSheet();
    toast(`合住申请已发给 ${roomNo}，房主点头后产量就变两倍 🤝`);
  }catch(e){
    SFX.no(); toast(e.message || '申请没发出去，稍后再试');
  }
}

/* ---------- 个人中心：昵称 / 房间名 / 账号状态 ---------- */
function renderAccBtn(){
  const b = document.getElementById('accBtn');
  if(!b) return;
  if(!ONLINE){ b.textContent = '👤 账号'; return; }
  const nick = state.nickname || '';
  b.textContent = (state.hasAccount && nick) ? ('👤 ' + nick) : '👤 登录 / 注册';
}

function ensureProfileUI(){
  if(document.getElementById('profileSheet')) return;
  const s = document.createElement('div');
  s.className = 'sheet';
  s.id = 'profileSheet';
  s.innerHTML = `
    <h3>👤 我的资料</h3>
    <div class="sub" id="pfStatus"></div>
    <input id="pfNick" maxlength="10" placeholder="昵称（2~10 个字）"
      style="width:100%;border:none;border-radius:14px;padding:12px 14px;font-family:inherit;
      font-size:15px;font-weight:800;color:#5B3D18;background:#fff;box-shadow:0 3px 0 #EBDCC2;outline:none;margin-bottom:10px">
    <button class="close" id="pfSaveNick" style="background:linear-gradient(180deg,#FFDF95,#F6BE55);box-shadow:0 4px 0 #C08B33">保存昵称</button>
    <div id="pfRoomWrap" style="margin-top:14px">
      <div class="sub" style="margin-bottom:8px">房间名（住在 <b id="pfRoomNo"></b>）</div>
      <input id="pfRoom" maxlength="8" placeholder="给小屋取个名字"
        style="width:100%;border:none;border-radius:14px;padding:12px 14px;font-family:inherit;
        font-size:15px;font-weight:800;color:#5B3D18;background:#fff;box-shadow:0 3px 0 #EBDCC2;outline:none;margin-bottom:10px">
      <button class="close" id="pfSaveRoom" style="background:#fff;box-shadow:0 3px 0 #EBDCC2">保存房间名</button>
    </div>
    <button class="close" id="pfBind" style="background:#fff;box-shadow:0 3px 0 #EBDCC2;margin-top:14px">🔐 绑定 / 切换账号</button>
    <div style="margin-top:16px;padding-top:14px;border-top:1px dashed #E3C08A">
      <div class="sub" style="margin-bottom:8px">我的 ID：<b id="pfUid">-</b>
        <button id="pfCopyUid" style="border:none;border-radius:8px;padding:2px 8px;margin-left:6px;
          font-weight:800;font-size:11px;font-family:inherit;color:#7A4A12;background:#FFE7B4">复制</button></div>
      <div class="sub" style="margin-top:6px;opacity:.8">兑换码请到「设置」里输入</div>
    </div>
    <button class="close" id="pfLogout" style="background:#fff;box-shadow:0 3px 0 #EBDCC2;margin-top:8px">退出登录（回到游客）</button>
    <button class="close" id="pfClose" style="background:#fff;box-shadow:0 3px 0 #EBDCC2;margin-top:8px">收起</button>`;
  document.body.appendChild(s);
  document.getElementById('pfCopyUid').addEventListener('click', ()=>{
    const id = state.uid || '';
    const done = ()=>toast('已复制ID');
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(id).then(done).catch(()=>{ toast('长按上面的 ID 手动复制'); });
    }else{
      const t = document.createElement('textarea'); t.value = id; document.body.appendChild(t);
      t.select(); try{ document.execCommand('copy'); done(); }catch(e){ toast('长按上面的 ID 手动复制'); }
      t.remove();
    }
  });
  document.getElementById('pfClose').addEventListener('click', closeSheet);
  document.getElementById('pfBind').addEventListener('click', ()=>openAuth('bind'));
  document.getElementById('pfLogout').addEventListener('click', ()=>{
    localStorage.removeItem(AUTH_KEY); TOKEN = '';
    toast('已退出，正在回到游客身份…');
    setTimeout(()=>location.reload(), 600);
  });
  document.getElementById('pfSaveNick').addEventListener('click', async ()=>{
    const n = (document.getElementById('pfNick').value || '').trim();
    if(n.length < 2) return toast('昵称至少 2 个字');
    try{
      const d = await api('POST', '/me/profile', {nickname: n});
      applyState(d); renderAccBtn(); closeSheet();
      toast(`昵称改成「${state.nickname}」了`);
    }catch(e){ SFX.no(); toast(e.message || '改名失败'); }
  });
  document.getElementById('pfSaveRoom').addEventListener('click', async ()=>{
    const n = (document.getElementById('pfRoom').value || '').trim();
    if(!n) return toast('先写个房间名');
    try{
      const d = await api('POST', '/rooms/settings', {name: n});
      applyState(d); closeSheet();
      toast(`房间名改成「${state.user.roomName}」了`);
    }catch(e){ SFX.no(); toast(e.message || '改房间名失败'); }
  });
}

function openProfile(){
  ensureProfileUI();
  const hasRoom = !!state.user.room;
  document.getElementById('pfStatus').innerHTML =
    `昵称：<b>${escapeHtml(state.nickname || '住户')}</b> · ${TOKEN ? '已绑定账号，换设备可找回' : '游客身份（建议绑定账号）'}`;
  document.getElementById('pfNick').value = state.nickname || '';
  const uidEl = document.getElementById('pfUid');
  if(uidEl) uidEl.textContent = state.uid || '-';
  document.getElementById('pfRoomWrap').style.display = hasRoom ? 'block' : 'none';
  if(hasRoom){
    document.getElementById('pfRoomNo').textContent = state.user.room;
    document.getElementById('pfRoom').value = state.user.roomName || '';
  }
  maskEl.classList.add('show'); document.getElementById('profileSheet').classList.add('show');
}

/* 大厅右上角：未登录显示「登录 / 注册」，登录后显示昵称 */
(function(){
  const b = document.getElementById('accBtn');
  if(!b) return;
  renderAccBtn();
  b.addEventListener('click', ()=>{
    if(!ONLINE) return toast('现在是本地试玩模式，账号功能要连上云端后端才可用');
    if(state.hasAccount && state.uid) return openProfile();
    openAuth('bind');
  });
})();

/* 启动交给最后一段「登录门」脚本：不再自动进楼 */
window.__onlineBootSkip = true;



/* ============ 登录门 / 创角 / 大堂 / 楼层 / 各类面板（第18版） ============ */
(function(){
  const A = window.LINGXI_ASSETS || {};
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  /* ---- 贴图 ---- */
  $('#gateBg').src = A.gate; $('#gateBgB').src = A.gate;
  // 登录门大图上下做柔和过渡，避免和模糊底图出现硬边
  const gateFade = ()=>{
    const im = $('#gateBg');
    const cw = im.clientWidth, ch = im.clientHeight;
    if(!im.naturalWidth || !cw || !ch) return;
    const h = cw * im.naturalHeight / im.naturalWidth;
    const top = Math.max(0, (ch - h) * 0.30), bot = Math.min(ch, top + h);
    const a = top / ch * 100, b = bot / ch * 100, f = Math.min(4, (b - a) / 8);
    const v = `linear-gradient(to bottom, rgba(0,0,0,0) ${a}%, #000 ${a+f}%, #000 ${b-f}%, rgba(0,0,0,0) ${b}%)`;
    im.style.maskImage = v; im.style.webkitMaskImage = v;
  };
  $('#gateBg').addEventListener('load', gateFade);
  window.addEventListener('resize', ()=>setTimeout(gateFade, 60));
  setTimeout(gateFade, 300);
  /* ---------- 脚下飞剑（可选择） ---------- */
  const SWORD_DEFS = (window.LINGXI_SWORDS || []).slice();
  let swordKey = 'a';
  try{ swordKey = localStorage.getItem('lingxi_sword') || 'a'; }catch(e){}
  if(!SWORD_DEFS.some(x=>x.k===swordKey)) swordKey = (SWORD_DEFS[0] || {}).k || 'a';
  function swordDef(k){ return SWORD_DEFS.find(x=>x.k === (k || swordKey)) || SWORD_DEFS[0] || null; }
  function applySword(){
    const d = swordDef(); if(!d) return;
    const hs = document.getElementById('hallSwd'); if(hs && hs.getAttribute('src') !== d.src) hs.src = d.src;
    const fs = document.getElementById('floorSwd'); if(fs) fs.src = d.src;
  }
  function setSword(k){
    if(!SWORD_DEFS.some(x=>x.k===k)) return;
    swordKey = k;
    try{ localStorage.setItem('lingxi_sword', k); }catch(e){}
    applySword();
  }
  window.__swordKey = ()=>swordKey;
  window.__setSword = setSword;
  $('#loadBg').src = A.load; $('#ntImg').src = A.load;
  $('#createBg').src = A.hall; $('#hallBg').src = A.hall;
  $('#verImg').src = A.verpop;
  const FLOOR_IMG = A.floor;
  applySword();   // 脚下飞剑：按玩家选中的那把铺一遍（大厅 + 走廊共用）
  $('#floorBg').style.setProperty('--fimg', `url(${FLOOR_IMG})`);
  $('#hMap').style.backgroundImage = 'url("' + A.hall + '")';
  /* 第 79 版：段位第一名淡色背景 + 新的段位战斗地图 */
  { var rhb = document.getElementById('rhChampBg'); if(rhb) rhb.src = A.hall; }
  { var pvb = document.getElementById('pvpBattle'); if(pvb && A.pvp) pvb.style.setProperty('--pvpbg', 'url("' + A.pvp + '")'); }
  try{ if(A.pvp){ var _pvpPre = new Image(); _pvpPre.src = A.pvp; } }catch(e){}
  { const fm = document.getElementById('floorMap'); if(fm) fm.style.backgroundImage = 'url("' + (A.floor || A.hall) + '")'; }
  $('#floorBg').style.backgroundImage = `url(${FLOOR_IMG})`;

  /* 第 34 版：分层方案（canvas）—— 身体层 + 表情层（图二 5 种）+ 发型层（图一 5 种）
     表情层 = 眼 + 嘴两片贴图，直接叠在行走底图的光头上；发型层整张叠在最上，
     因为两层素材都是按同一把标尺（480×560、头部中心 x=170、下巴 y=220）导出的，所以不会错位。 */
  /* 第 35 版：角色暂时固定为上传的整身立绘（斜分发型 + 冷淡表情），
     面部/发型两个 tab 只显示「暂无」占位，等后续素材再开放；
     发色仍可切换（5 色在构建时已预渲染成 5 张整身图，切换零开销）。 */
  const FACE_OPTS = [ {k:'happy', n:'开心'}, {k:'cold', n:'冷淡'}, {k:'naughty', n:'俏皮'} ];
  const HAIR_OPTS = [ {k:'buzz', n:'短发'}, {k:'side_part', n:'斜分'}, {k:'twintail', n:'双马尾'} ];
  const TOP_OPTS = [ {k:'tank', n:'白背心'}, {k:'tshirt', n:'蓝T恤'}, {k:'cami', n:'黄吊带'} ];
  const BOTTOM_OPTS = [ {k:'shorts', n:'白短裤'}, {k:'jeans', n:'牛仔裤'}, {k:'skirt', n:'粉短裙'} ];
  const SHOE_OPTS = [ {k:'sneaker', n:'球鞋'}, {k:'boot', n:'短靴'}, {k:'sandal', n:'凉鞋'} ];
  const HAIR_COLORS = [
    {k:'natural', v:'#4A2E1C', n:'原色'},
    {k:'black', v:'#2B2B31', n:'黑'}, {k:'blue', v:'#3C64C8', n:'蓝'},
    {k:'green', v:'#3E8B5A', n:'绿'}, {k:'brown', v:'#7A4A24', n:'棕'},
    {k:'purple', v:'#7A50B4', n:'紫'}
  ];
  const HAIR_RGB = { black:[43,43,49], blue:[60,100,200], green:[62,139,90], brown:[122,74,36], purple:[122,80,180] };
  const CLOTH_COLORS = [
    {k:'#FFFFFF', n:'白'}, {k:'#F2E3C8', n:'米'}, {k:'#BFD8F2', n:'天蓝'},
    {k:'#A9C4A4', n:'草绿'}, {k:'#F3C9CB', n:'藕粉'}, {k:'#B9BEC7', n:'炭灰'}
  ];

  const AV_KEY = 'lingxi_avatar_v2';
  const AV = Object.assign({outfit:0, face:1, hair:1, color:'natural', topStyle:0, bottomStyle:0, shoeStyle:0, top:'#FFFFFF', bottom:'#FFFFFF', shoes:'#FFFFFF'},
    (()=>{ try{ return JSON.parse(localStorage.getItem(AV_KEY)||'null') || {}; }catch(e){ return {}; } })());
  /* 老存档的面部/发型索引可能是旧版（0~4），越界就回到第一个，避免头像变空 */
  /* 第 36 版：接入 6 插槽换装素材，面部/发型/上衣/下装/鞋子全部可换 */
  AV.face = Math.min(2, Math.max(0, AV.face|0));
  AV.hair = Math.min(2, Math.max(0, AV.hair|0));
  AV.topStyle = Math.min(2, Math.max(0, AV.topStyle|0));
  AV.bottomStyle = Math.min(2, Math.max(0, AV.bottomStyle|0));
  AV.shoeStyle = Math.min(2, Math.max(0, AV.shoeStyle|0));
  if(!HAIR_COLORS.some(c=>c.k===AV.color)) AV.color = 'natural';

  /* ===== 第 31 版角色系统 =====
     底图 = 图一站立 + 图2~9 八帧行走（共 9 帧，索引 0=站立，1~8=行走）
     头发 / 表情 = 挂在头部的两个附件层，共用同一份「头部锚点」，
     帧索引与朝向只由 CharacterAnimator 一处计算、统一派发，三层不会错位 */
  const CELL_W = 340, CELL_H = 560;      // 单帧画布
  const FRAME_W = CELL_W, FRAME_H = CELL_H;
  const BODY_W = 116, BODY_H = 190;      // 固定身高 160px（190×0.839≈159）
  const STAND_FRAME = 0, WALK_FRAMES = 8, WALK_START = 1;
  const HEAD_ANCHOR_X = 170;             // 附件锚点：画布内头部中心 x
  const HEAD_ANCHOR_Y = 96;              // 附件锚点：画布内头顶 y
  const HEAD_TOP = [55, 79.5, 70, 48.9, 72.5, 54.6, 57.6, 68.1, 49.5];  // 每帧头顶在画布内的 y
  const HEAD_H = 165;                   // 头部高度（擦除椭圆的基准）
  const HEAD_W_IN = 480, HEAD_H_IN = 560;  // 整头素材画布尺寸
  const HEAD_CX_IN = 170, HEAD_TOP_IN = 55; // 素材内：头部中心 x / 头顶 y（= 画布 170 / 55）
  const WALK_SHEET_SRC = (window.LINGXI_ASSETS || {}).walk || '';

  /* —— 统一动画控制器：帧索引 / 朝向的唯一来源 —— */
  const CharacterAnimator = {
    FRAME_MS: 95,
    /* 当前该显示第几帧：站着=0（图一），走动=1..8 循环 */
    frameAt(walking, now){
      if(!walking) return STAND_FRAME;
      return WALK_START + (Math.floor((now || Date.now()) / this.FRAME_MS) % WALK_FRAMES);
    },
    /* 朝向：只输出 ±1，身体翻转和附件都用它 */
    facingOf(f){ return (f < 0) ? -1 : 1; },
    /* 某帧的头顶 y —— 头发/表情附件按它贴 */
    headTopAt(f){ return HEAD_TOP[f] === undefined ? HEAD_TOP[0] : HEAD_TOP[f]; },
    /* 把帧索引 / 朝向派发给一个角色元素 */
    dispatch(el, walking, now){
      const f = this.frameAt(walking, now);
      if(el){
        const w = el.offsetWidth || BODY_W;
        const pos = (-f * w) + 'px 0';
        if(el.style.backgroundPosition !== pos) el.style.backgroundPosition = pos;
      }
      return f;
    }
  };

  const _assets = window.LINGXI_ASSETS || {};
  const FACE_META = _assets.faceMeta || [];
  const _eyeSrcs = _assets.eye || [];
  const _mouthSrcs = _assets.mouth || [];
  const _hairSrcs = _assets.hair || [];
  const HERO_SRCS = _assets.hero || {};             // 整身立绘：{black,blue,green,brown,purple}
  const HERO_W = 193, HERO_H = 477;                 // 立绘在 340×560 画布内的尺寸
  const heroImgs = {};

  const walkImg = new Image(); let walkReady = false;
  const headImgs = [];          // 保留：整头图层（旧存档/外链兜底，第 34 版不再使用）
  const faceEyeImgs = [], faceMouthImgs = [], hairImgs = [];
  const loadImg = src => new Promise(res=>{
    if(!src) return res(null);
    const im = new Image();
    im.onload = ()=>res(im); im.onerror = ()=>res(null); im.src = src;
  });
  const sheetCache = new Map(), stillCache = new Map(), tintCache = new Map(), thumbCache = new Map();
  const charAssetsReady = Promise.all([
    loadImg(WALK_SHEET_SRC).then(im=>{ if(im){ walkImg.src = WALK_SHEET_SRC; walkReady = true; } return im; })
  ].concat(
    Object.keys(HERO_SRCS).map(c=>loadImg(HERO_SRCS[c]).then(im=>{ heroImgs[c] = im; })),
    _eyeSrcs.map((src,i)=>loadImg(src).then(im=>{ faceEyeImgs[i] = im; })),
    _mouthSrcs.map((src,i)=>loadImg(src).then(im=>{ faceMouthImgs[i] = im; })),
    _hairSrcs.map((src,i)=>loadImg(src).then(im=>{ hairImgs[i] = im; }))
  )).then(()=>rigLoad()).then(()=>outfitLoad()).then(()=>{ walkReady = true; sheetCache.clear(); stillCache.clear(); thumbCache.clear(); });

  const avKey = av => `o${(av&&av.outfit)|0}`;

  /* ========== canvas 实时渲染 ==========
     每个角色 = 容器 div（定位/缩放/呼吸/投影）+ 内部 <canvas>（真正画人）。
     绘制层级固定为：身体 → 下装 → 整头 → 上衣，
     以后加衣服只要往 CLOTH 里注册一张切好的 PNG，不用重新生成整条行走图。 */
  const CLOTH = { bottom:null, top:null };
  const clothImgs = {};
  const buf = document.createElement('canvas');
  buf.width = CELL_W; buf.height = CELL_H;
  const bufG = buf.getContext('2d');

  /* ===== 第 36 版：6 插槽分层渲染（body / bottom / top / shoe / hair / face） =====
     素材来自《灵犀公寓_换装素材包》：每款都是同一套 9 帧（00 站立 + 01~08 行走），
     所有部件按同一角色坐标系预对齐、预缩放后导出成横向 sprite sheet，运行时只做 drawImage。 */
  /* ===== 第 37 版：整套服装（S/A/B/C/D 分级） =====
     每套 = 一整套人物形象（发型+表情+上衣+下装+鞋子一起烘焙成 9 帧横向 sheet），
     选中直接换整条 sheet，不再做 6 插槽分层叠加。 */
  const OUTFIT = window.LINGXI_OUTFITS || null;
  const OUTFIT_LIST = (OUTFIT && OUTFIT.list) || [];
  const OUTFIT_IMGS = {};
  const OUTFIT_THUMBS = (OUTFIT && OUTFIT.thumbs) || {};
  let outfitReady = false;
  /* 只解码当前穿的这一套，其余等选中时再加载，避免首屏一次解码 12 张大图造成卡顿 */
  window.__outfitWatchers = window.__outfitWatchers || [];
  window.__lxOutfitReady = av => { const rec = OUTFIT_LIST[outfitIdx(av || {})]; return !rec || !!OUTFIT_IMGS[rec.k]; };
  window.__lxEnsureOutfit = av => { const rec = OUTFIT_LIST[outfitIdx(av || {})]; return ensureOutfit(rec && rec.k); };
  function ensureOutfit(k){
    if(!k) return Promise.resolve(null);
    if(OUTFIT_IMGS[k]) return Promise.resolve(OUTFIT_IMGS[k]);
    if(!OUTFIT || !OUTFIT.imgs || !OUTFIT.imgs[k]) return Promise.resolve(null);
    return loadImg(OUTFIT.imgs[k]).then(im=>{
      if(im){
        OUTFIT_IMGS[k] = im; outfitReady = true;
        try{ VIS_CACHE.clear(); }catch(e){}
        /* 别人刚换上的这套衣服是本端第一次见，图到齐后立刻重画一遍，别留空白 */
        try{ if(typeof window.__repaintOthers === 'function') window.__repaintOthers(); }catch(e){}
        try{ (window.__outfitWatchers || []).forEach(fn => { try{ fn(); }catch(e){} }); }catch(e){}
      }
      return im;
    });
  }
  function outfitLoad(){
    if(!OUTFIT) return Promise.resolve();
    const rec = OUTFIT_LIST[outfitIdx(AV)];
    return ensureOutfit(rec && rec.k).then(()=>{ if(!outfitReady) outfitReady = Object.keys(OUTFIT_IMGS).length > 0; });
  }
  function defaultOutfitIdx(){
    const i = OUTFIT_LIST.findIndex(o=>o && !o.hide);
    return i < 0 ? 0 : i;
  }
  function outfitIdx(av){
    const n = OUTFIT_LIST.length || 1;
    let i = (av && av.outfit) | 0;
    if(i < 0 || i >= n) i = 0;
    /* 第 70 版：已下架的时装（hide）自动回落到当前默认款 */
    if(OUTFIT_LIST[i] && OUTFIT_LIST[i].hide) i = defaultOutfitIdx();
    return i;
  }
  /* 第 68 版：皮肤归属。lock:'shop' 的皮肤只有买过（或控制台/邮件/兑换码发过）才能穿 */
  function outfitOwned(rec){
    if(!rec || !rec.lock) return true;
    const own = (state && Array.isArray(state.skins)) ? state.skins : [];
    return own.indexOf(rec.k) >= 0;
  }
  function skinPriceOf(rec){ return Math.max(1, Math.round(Number(rec && rec.price) || 350)); }
  /* 第 79 版：创角只能用已拥有的整套时装，避免预览穿上未解锁的 S 级皮肤 */
  function firstOwnedOutfitIdx(){
    for (let i = 0; i < OUTFIT_LIST.length; i++){
      const o = OUTFIT_LIST[i];
      if (o && !o.hide && outfitOwned(o)) return i;
    }
    return defaultOutfitIdx();
  }
  function shopSkinList(){
    return OUTFIT_LIST.map((o,i)=>({o,i})).filter(x=>x.o && !x.o.hide && x.o.lock === 'shop');
  }
  window.__skinOwned = k => { const rec = OUTFIT_LIST.find(o=>o.k===k); return !!rec && outfitOwned(rec); };
  window.__skinName = k => { const rec = OUTFIT_LIST.find(o=>o.k===k); return rec ? rec.n : k; };
  /* 登录同步：本机没存档时，直接用服务器上存的那套外观 */
  window.__applyServerOutfit = (av, skins)=>{
    try{
      if(!av || av.outfit === undefined) return;
      try{ if(localStorage.getItem(AV_KEY)) return; }catch(e){}
      const i = av.outfit | 0, rec = OUTFIT_LIST[i];
      if(!rec || rec.hide) return;
      if(rec.lock && (skins || []).indexOf(rec.k) < 0) return;
      AV.outfit = i;
      try{ localStorage.setItem(AV_KEY, JSON.stringify(AV)); }catch(e){}
      const paint = ()=>{
        const avv = ()=>{ try{ return Object.assign({}, (state && state.avatar) || {}, AV); }catch(e){ return AV; } };
        try{ const mb = document.getElementById('meBody'); if(mb) setBodyAvatar(mb, avv(), 0); }catch(e){}
        try{ const hm = document.getElementById('hallMeBody'); if(hm) setBodyAvatar(hm, avv(), 0); }catch(e){}
        try{ const fm = document.getElementById('floorMe'); if(fm) setBodyAvatar(fm, avv(), fm.__f|0); }catch(e){}
        try{ const ha = document.getElementById('hAva'); if(ha && typeof avatarUrl === 'function') ha.src = avatarUrl(); }catch(e){}
        try{ window.__repaintOthers && window.__repaintOthers(); }catch(e){}
      };
      try{ ensureOutfit(rec.k).then(paint).catch(paint); }catch(e){}
      paint();
    }catch(e){}
  };
  /* 控制台三处下拉共用：按 S/A/B/C 分组列出所有可购买时装 */
  window.__skinOptionsHtml = (sel)=>{
    const order=['S','A','B','C'];
    let html='<option value="">不发皮肤</option>';
    order.forEach(t=>{
      const arr=OUTFIT_LIST.filter(o=>o && !o.hide && o.lock==='shop' && o.t===t);
      if(!arr.length) return;
      html += `<optgroup label="${t} 级">` + arr.map(o=>`<option value="${o.k}"${sel===o.k?' selected':''}>${o.n}（${o.t} · ${skinPriceOf(o)}币）</option>`).join('') + '</optgroup>';
    });
    return html;
  };
  window.__openShop = ()=>openShopScr();
  { const sc = document.getElementById('shopClose'); if(sc) sc.addEventListener('click', ()=>{ const el=document.getElementById('shopScr'); if(el) el.classList.remove('on'); }); }
  function openShopScr(){
    paintShop();
    const el = document.getElementById('shopScr');
    if(el) el.classList.add('on');
  }
  function paintShop(){
    const grid = document.getElementById('shopGrid');
    if(!grid) return;
    const cn = document.getElementById('coinNum');
    const num = document.getElementById('shopCoinNum');
    if(num) num.textContent = cn ? cn.textContent : fmtCoin(state.coins || 0);
    const ico = document.querySelector('.coinIco');
    const sico = document.getElementById('shopCoinIco');
    if(ico && sico) sico.src = ico.src;
    const items = shopSkinList();
    if(!items.length){
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:#8A6A3C;font-weight:800;font-size:13px;padding:26px 0">商店暂时没有上新，过几天再来看看</div>';
      return;
    }
    grid.innerHTML = items.map(({o,i})=>{
      const owned = outfitOwned(o);
      return `<div class="wsCell shopCell ${owned?'owned':''}" data-o="${i}">
        <img src="${outfitFullURL(i)}" alt="">
        <div class="nm2">${o.n}</div>
        <span class="tierBadge t${o.t}">${o.t}</span>
        <button class="shopBuy" data-k="${o.k}" ${owned?'disabled':''}>${owned?'已拥有':`${skinPriceOf(o)} 灵犀币购买`}</button>
      </div>`;
    }).join('');
    grid.querySelectorAll('.shopBuy').forEach(b=>{
      b.onclick = (ev)=>{ ev.stopPropagation(); buySkin(b.dataset.k); };
    });
    grid.querySelectorAll('.wsCell').forEach(el=>{
      el.onclick = ()=>{
        const o = OUTFIT_LIST[+el.dataset.o] || {};
        if(outfitOwned(o)){ AV.outfit = +el.dataset.o; saveAvatar(); try{ wsPaint(); }catch(e){} paintShop(); toastOr(`已换上「${o.n}」`); }
        else toastOr(`还没解锁，先花 ${skinPriceOf(o)} 灵犀币买下`);
      };
    });
  }
  async function buySkin(k){
    const rec = OUTFIT_LIST.find(o=>o.k === k) || {};
    try{
      const d = await api('POST','/shop/buy-skin',{ k });
      state.coins = +d.coins || 0;
      if(Array.isArray(d.skins)) state.skins = d.skins;
      renderCoins(false);
      try{ wsPaint(); }catch(e){}
      paintShop();
      toastOr(`买下了「${rec.n || k}」，去衣柜换上吧`);
    }catch(e){
      const msg = String(e.message || '');
      if(/接口不存在|NO_ROUTE/i.test(msg)){
        toastOr('云函数还是旧版，请重新上传「2-CloudBase云函数/api」并部署');
      } else toastOr(msg || '购买失败');
    }
  }
  function outfitDraw(g, av, f, W, H){
    const rec = OUTFIT_LIST[outfitIdx(av)];
    if(!rec) return false;
    const im = OUTFIT_IMGS[rec.k];
    if(!im){ ensureOutfit(rec.k); return false; }
    const cw = (OUTFIT.cell && OUTFIT.cell[0]) || 340;
    const ch = (OUTFIT.cell && OUTFIT.cell[1]) || 560;
    const nf = rec.frames || OUTFIT.frames || 9;
    let fi = f | 0; if(fi < 0) fi = 0; if(fi >= nf) fi = nf - 1;
    g.drawImage(im, fi * cw, 0, cw, ch, 0, 0, W, H);
    return true;
  }

  const RIG = window.LINGXI_RIG || null;
  const RIG_IMGS = {};
  let rigReady = false;
  const RIG_ORDER = ['body', 'bottom', 'top', 'shoe', 'hair', 'face'];
  const rigTint = new Map();

  const rigSpec = (slot, key) => (RIG && RIG.slots[slot]) ? (RIG.slots[slot][key] || null) : null;
  const rigFi = (spec, f) => {
    const n = spec.n || 9;
    if(n === 9) return f;
    return Math.min(n - 1, Math.round(f * (n - 1) / 8));
  };
  function rigTinted(key, img, color){
    const ck = key + '|' + color;
    if(rigTint.has(ck)) return rigTint.get(ck);
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(img, 0, 0);
    rigTint.set(ck, c);
    return c;
  }
  function rigDraw(g, slot, key, f, k, color){
    const spec = rigSpec(slot, key);
    if(!spec) return;
    const nm = slot + '_' + key;
    let img = rigReady ? RIG_IMGS[nm] : null;
    if(!img) return;
    if(slot === 'hair' && color && color !== 'natural'){
      const cc = HAIR_COLORS.find(c=>c.k===color);
      if(cc && cc.v) img = rigTinted(nm, img, cc.v);
    }
    const fi = rigFi(spec, f);
    const p = spec.pos[fi] || spec.pos[0];
    const cw = spec.cell[0], ch = spec.cell[1];
    g.drawImage(img, fi * cw, 0, cw, ch, p.x * k, p.y * k, cw * k, ch * k);
  }
  function rigLoad(){
    if(!RIG) return Promise.resolve();
    const jobs = [];
    Object.keys(RIG.slots).forEach(slot=>{
      Object.keys(RIG.slots[slot]).forEach(st=>{
        const src = RIG.imgs && RIG.imgs[slot + '_' + st];
        if(!src) return;
        jobs.push(loadImg(src).then(im=>{ if(im) RIG_IMGS[slot + '_' + st] = im; }));
      });
    });
    return Promise.all(jobs).then(()=>{ rigReady = true; });
  }

  function renderFrameTo(g, av, f, W, H){
    g.clearRect(0, 0, W, H);
    av = av || {};
    f = f || 0;
    if(OUTFIT){
      if(outfitDraw(g, av, f, W, H)) return;
      // 整套服装还没解码完：先留空，避免回落到旧的裸身体素材
      const rec0 = OUTFIT_LIST[outfitIdx(av)];
      if(rec0 && !OUTFIT_IMGS[rec0.k]) return;
    }
    if(RIG && rigReady){
      const k = W / 340;
      const hi = HAIR_OPTS[av.hair|0] || HAIR_OPTS[0];
      const fi2 = FACE_OPTS[av.face|0] || FACE_OPTS[0];
      const ti = TOP_OPTS[av.topStyle|0] || TOP_OPTS[0];
      const bi = BOTTOM_OPTS[av.bottomStyle|0] || BOTTOM_OPTS[0];
      const si = SHOE_OPTS[av.shoeStyle|0] || SHOE_OPTS[0];
      rigDraw(g, 'body', 'base', f, k);
      rigDraw(g, 'bottom', bi.k, f, k);
      rigDraw(g, 'top', ti.k, f, k);
      rigDraw(g, 'shoe', si.k, f, k);
      rigDraw(g, 'hair', hi.k, f, k, av.color);
      rigDraw(g, 'face', fi2.k, f, k);
      return;
    }
    if(!HAS_HERO && !walkReady) return;
    const k = W / CELL_W;
    const hero = heroImgs[(av && av.color) || 'black'];
    if(hero){
      const kW = HERO_W*k, kH = HERO_H*k;
      const footY = 532*k;
      const walking = !!f;
      const ph = (f/8) * Math.PI * 2;
      const bob = walking ? Math.abs(Math.sin(ph))*3.2*k : 0;
      const rot = walking ? Math.sin(ph)*0.018 : 0;
      g.save();
      g.translate(W/2, footY - bob);
      g.rotate(rot);
      g.drawImage(hero, -kW/2, -kH, kW, kH);
      g.restore();
    } else if(walkReady){
      g.drawImage(walkImg, f*CELL_W, 0, CELL_W, CELL_H, 0, 0, W, H);
    }
  }
  const HAS_HERO = Object.keys(HERO_SRCS).length > 0;

  function paintBody(el){
    if(!el) return;
    const cv = el.querySelector ? el.querySelector('canvas') : null;
    if(!cv || !cv.getContext) return;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round((el.clientWidth || BODY_W) * dpr));
    const h = Math.max(1, Math.round((el.clientHeight || BODY_H) * dpr));
    if(cv.width !== w || cv.height !== h){ cv.width = w; cv.height = h; }
    const f = (el.__f === undefined || el.__f === null) ? 0 : el.__f;
    renderFrameTo(cv.getContext('2d'), el.__av || {}, f, w, h);
  }
  function setBodyAvatar(el, av, f){
    if(!el) return;
    el.__av = av || {};
    el.__f = (f === undefined) ? 0 : f;
    paintBody(el);
  }
  function bodyDataURL(av, f, w, h){
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    renderFrameTo(c.getContext('2d'), av, f||0, w, h);
    return c.toDataURL('image/webp', 0.92);
  }
  window.__lxChar = { renderFrameTo, bodyDataURL, paintBody, setBodyAvatar, isReady:()=>walkReady, heads:()=>headImgs };

  /* 每个时装的脚底位置不同（同一画布里角色高矮不一样），剑和影子必须按实际脚底对齐 */
  const FOOT_CACHE = new Map();   // 按 canvas 实际像素量：outfit|w|h
  function nodeFootRatio(el, av){
    const cv = el && el.querySelector ? el.querySelector('canvas') : null;
    if(!cv || !cv.width || !cv.height) return 0.771;
    const key = avKey(av || {}) + '|' + cv.width + 'x' + cv.height;
    if(FOOT_CACHE.has(key)) return FOOT_CACHE.get(key);
    let r = 0.771;
    try{
      const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      const W = cv.width, Hh = cv.height;
      for(let y = Hh - 1; y >= 0; y--){
        let hit = false;
        for(let x = 0; x < W; x += 2){ if(d[(y*W + x)*4 + 3] > 60){ hit = true; break; } }
        if(hit){ r = y / Hh; break; }
      }
    }catch(e){}
    FOOT_CACHE.set(key, r); return r;
  }
  function footRatio(av){
    const k = avKey(av || {});
    if(FOOT_CACHE.has(k)) return FOOT_CACHE.get(k);
    let r = 0.771;
    try{
      const c = document.createElement('canvas'); c.width = CELL_W; c.height = CELL_H;
      const g = c.getContext('2d');
      renderFrameTo(g, av || {}, 0, CELL_W, CELL_H);
      const d = g.getImageData(0, 0, CELL_W, CELL_H).data;
      for(let y = CELL_H - 1; y >= 0; y--){
        let hit = false;
        for(let x = 0; x < CELL_W; x += 2){ if(d[(y*CELL_W + x)*4 + 3] > 40){ hit = true; break; } }
        if(hit){ r = y / CELL_H; break; }
      }
    }catch(e){}
    FOOT_CACHE.set(k, r); return r;
  }
  let FOOT_REF = 0.771;
  window.__footRef = () => { FOOT_REF = footRatio({outfit:0}); return FOOT_REF; };
  window.__footRatio = footRatio;

  /* 各套时装在同一画布里"人"的高度不一样（西装比运动服高出约 15%），
     统一按可见高度归一化，保证所有角色在世界里一样高 */
  const VIS_CACHE = new Map();
  function visRatio(av){
    const k = avKey(av || {});
    if(VIS_CACHE.has(k)) return VIS_CACHE.get(k);
    let vis = 0.72;
    try{
      const c = document.createElement('canvas'); c.width = CELL_W; c.height = CELL_H;
      const g = c.getContext('2d');
      renderFrameTo(g, av || {}, 0, CELL_W, CELL_H);
      const d = g.getImageData(0, 0, CELL_W, CELL_H).data;
      let top = -1, bot = -1;
      for(let y = 0; y < CELL_H; y++){
        let hit = false;
        for(let x = 0; x < CELL_W; x += 2){ if(d[(y*CELL_W + x)*4 + 3] > 40){ hit = true; break; } }
        if(hit){ if(top < 0) top = y; bot = y; }
      }
      if(top >= 0 && bot > top) vis = (bot - top + 1) / CELL_H;
    }catch(e){}
    VIS_CACHE.set(k, vis); return vis;
  }
  let VIS_REF = 0;
  function visRef(){
    if(!VIS_REF){
      const v = visRatio({outfit:0});
      VIS_REF = (v > 0.45 && v < 0.95) ? v : 0.72;
    }
    return VIS_REF;
  }
  /* 身高归一化系数：把当前时装缩放成与基准套装同样的可见身高 */
  function bodyHScale(av){
    const v = visRatio(av || {});
    const ref = visRef();
    if(!v || v < 0.25) return 1;
    return Math.max(0.78, Math.min(1.25, ref / v));
  }
  window.__visRatio = visRatio;
  window.__bodyHScale = bodyHScale;
  window.__visRef = ()=>{ VIS_REF = 0; return visRef(); };

  function renderStill(av){
    if(!walkReady) return WALK_SHEET_SRC;
    const _rec = OUTFIT_LIST[outfitIdx(av || AV)];
    if(OUTFIT && _rec && !OUTFIT_IMGS[_rec.k]){ ensureOutfit(_rec.k); return ''; }
    const key = avKey(av) + '|s';
    if(stillCache.has(key)) return stillCache.get(key);
    const c = document.createElement('canvas'); c.width = 240; c.height = FRAME_H;
    const g = c.getContext('2d');
    const tmp = document.createElement('canvas'); tmp.width = CELL_W; tmp.height = CELL_H;
    renderFrameTo(tmp.getContext('2d'), av, 0, CELL_W, CELL_H);
    g.drawImage(tmp, 50, 0, 240, FRAME_H, 0, 0, 240, FRAME_H);
    const url = c.toDataURL('image/webp', 0.92);
    stillCache.set(key, url);
    return url;
  }
  /* 头部图层（表情 + 发型）单独画到 480×560 画布，供缩略图裁切复用 */
  function headLayerCanvas(fi, hi){
    const c = document.createElement('canvas');
    c.width = HEAD_W_IN; c.height = HEAD_H_IN;
    const g = c.getContext('2d');
    const meta = FACE_META[fi];
    if(meta){
      const ey = faceEyeImgs[fi], mo = faceMouthImgs[fi];
      if(ey && meta.eye) g.drawImage(ey, meta.eye[0], meta.eye[1], meta.eye[2], meta.eye[3]);
      if(mo && meta.mouth) g.drawImage(mo, meta.mouth[0], meta.mouth[1], meta.mouth[2], meta.mouth[3]);
    }
    const hair = hairImgs[hi];
    if(hair) g.drawImage(hair, 0, 0);
    return c;
  }
  /* 第 36 版：缩略图直接从分层渲染结果裁切，永远和角色本人一致 */
  function headCropURL(size){
    const c = document.createElement('canvas'); c.width = 340; c.height = 560;
    renderFrameTo(c.getContext('2d'), AV, 0, 340, 560);
    const o = document.createElement('canvas'); o.width = size; o.height = size;
    o.getContext('2d').drawImage(c, 52, 6, 236, 236, 0, 0, size, size);
    return o.toDataURL('image/webp', 0.9);
  }
  function optThumb(kind, idx){
    const key = 'th|' + kind + idx + '|' + avKey(AV) + '|' + (AV.topStyle|0) + (AV.bottomStyle|0) + (AV.shoeStyle|0) + (AV.color||'');
    if(thumbCache.has(key)) return thumbCache.get(key);
    const snap = {hair:AV.hair, face:AV.face, topStyle:AV.topStyle, bottomStyle:AV.bottomStyle, shoeStyle:AV.shoeStyle};
    if(kind === 'hair') AV.hair = idx;
    if(kind === 'face') AV.face = idx;
    if(kind === 'top') AV.topStyle = idx;
    if(kind === 'bottom') AV.bottomStyle = idx;
    if(kind === 'shoe') AV.shoeStyle = idx;
    const url = headCropURL(160);
    Object.assign(AV, snap);
    thumbCache.set(key, url);
    return url;
  }
  function hairThumb(i){ return optThumb('hair', i); }
  function faceThumb(i){ return optThumb('face', i); }
  /* 整套服装缩略图：画该套第 0 帧后裁头部 */

  function outfitThumb(i){ return OUTFIT_THUMBS[(OUTFIT_LIST[i]||{}).k] || ''; }
  function outfitFullURL(i){
    const k = (OUTFIT_LIST[i]||{}).k;
    /* 第 68 版：新皮肤没有预生成缩略图，直接用整身图当缩略图 */
    return OUTFIT_THUMBS[k] || ((OUTFIT && OUTFIT.imgs && OUTFIT.imgs[k]) || '');
  }

  /* 单件衣服缩略图（衣柜里展示款式本身） */
  function partThumb(slot, key){
    const ck = 'pt|' + slot + key;
    if(thumbCache.has(ck)) return thumbCache.get(ck);
    const spec = rigSpec(slot, key);
    const img = rigReady ? RIG_IMGS[slot + '_' + key] : null;
    if(!spec || !img) return '';
    const c = document.createElement('canvas'); c.width = 120; c.height = 120;
    const g = c.getContext('2d');
    const cw = spec.cell[0], ch = spec.cell[1];
    const sc = Math.min(104 / cw, 104 / ch);
    g.drawImage(img, 0, 0, cw, ch, (120 - cw * sc) / 2, (120 - ch * sc) / 2, cw * sc, ch * sc);
    const url = c.toDataURL('image/webp', 0.9);
    thumbCache.set(ck, url);
    return url;
  }
  /* 第 29 版：头像固定用图一，和衣柜/创角的面部发型彻底解耦 */
  const avatarUrl = () => {
    const arr = window.LINGXI_AVATARS || [];
    const p = Math.max(0, Math.min(arr.length - 1, (state && state.avaPick) | 0));
    return (arr[p] && arr[p].src) || A.avatar;
  };
  window.__avatarSrc = avatarUrl;
  window.__setAvaPickLocal = (i)=>{
    state.avaPick = Math.max(0, Math.min((window.LINGXI_AVATARS || []).length - 1, Number(i) || 0));
    try{ localStorage.setItem('lingxi_avapick', String(state.avaPick)); }catch(e){}
    try{ const h = document.getElementById('hAva'); if(h) h.src = avatarUrl(); }catch(e){}
    try{ const g = document.getElementById('ghAvaImg'); if(g) g.src = avatarUrl(); }catch(e){}
    try{ const w = document.getElementById('wsAva'); if(w) w.src = avatarUrl(); }catch(e){}
    try{ const u = document.getElementById('uAvaImg'); if(u) u.src = avatarUrl(); }catch(e){}
  };

  /* ---- 弹窗基础 ---- */
  let sheetOpen = null;
  const mask = $('#gxMask');
  function openSheet(id, lock){
    if(sheetOpen && sheetOpen !== id) $(sheetOpen).classList.remove('on');
    sheetOpen = id;
    mask.classList.toggle('lock', !!lock);
    mask.classList.add('on');
    $(id).classList.add('on');
  }
  function closeSheet(force){
    if(mask.classList.contains('lock') && !force) return;
    if(sheetOpen){ $(sheetOpen).classList.remove('on'); sheetOpen = null; }
    $('#sheetPanel').classList.remove('bagMode');
    mask.classList.remove('on');
    mask.classList.remove('lock');
  }
  mask.addEventListener('click', ()=>{ if(!mask.classList.contains('lock')) closeSheet(); });

  function toastOr(msg){
    if(typeof toast === 'function') toast(msg);
    else { $('#msgBox') && ($('#msgBox').textContent = msg); }
  }

  /* ================= 登录门 ================= */
  const gate = $('#gate'), loading = $('#loading'), createS = $('#create'),
        hall = $('#hall'), floorS = $('#floor');

  function paintEnterHint(){
    const nick = localStorage.getItem('lingxi_nick') || '';
    $('#enterHint').textContent = TOKEN ? `已登录${nick ? '：'+nick : ''} · 直接进入` : '未登录 · 先登录或注册';
  }
  window.paintEnterHint = paintEnterHint;
  paintEnterHint();

  $('#gAcct').addEventListener('click', ()=>{
    const on = !!TOKEN;
    $('#acLogout').style.display = on ? 'block' : 'none';
    if(on) $('#acTip').textContent = '当前已登录：' + (state.nickname || '住户');
    openSheet('#sheetAcct', !on);       // 未登录时不能点外面关掉
  });
  $('#gNotice').addEventListener('click', ()=>{
    /* 管理端「系统 → 游戏公告」写的线上公告，插到公告列表最前面 */
    const box = $('#sheetNotice');
    const old = box.querySelector('.ntItem.live'); if (old) old.remove();
    let txt = '';
    try{ txt = String((state && state.announce && state.announce.text) || '').trim(); }catch(e){}
    try{ if(!txt && typeof ME !== 'undefined' && ME && ME.announce) txt = String(ME.announce.text || '').trim(); }catch(e){}
    if (txt){
      const d = document.createElement('div');
      d.className = 'ntItem live';
      d.innerHTML = '<b>📢 公寓公告</b><span style="display:block;white-space:pre-wrap;line-height:1.6">' + txt.slice(0, 600).replace(/[&<>]/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])) + '</span>';
      d.style.cursor = 'default';
      box.insertBefore(d, box.querySelector('.ntItem'));
    }
    openSheet('#sheetNotice');
  });
  $('#gSet').addEventListener('click', ()=>{
    $('#setSound').textContent = '音效：' + ((window.state && state.muted) ? '关' : '开');
    openSheet('#sheetSet');
  });
  $('#setClose').addEventListener('click', ()=>closeSheet(true));
  $('#setSound').addEventListener('click', ()=>{
    state.muted = !state.muted;
    if(typeof save === 'function') save();
    if(!state.muted && typeof beep === 'function') beep(720,.1,'sine',.05);
    $('#setSound').textContent = '音效：' + (state.muted ? '关' : '开');
  });
  /* 第 74 版修正：兑换按钮原来被误嵌进「音效」的处理函数里，
     必须点一次音效才生效，所以看起来像“兑换入口没了”。现在独立绑定。 */
  const _sr = $('#setRedeem');
  if (_sr) _sr.onclick = async ()=>{
    const inp = $('#setCode');
    const code = (inp.value || '').trim();
    if(!code) return toast('先输入兑换码');
    _sr.disabled = true; const old = _sr.textContent; _sr.textContent = '兑换中…';
    try{
      const d = await api('POST', '/redeem', {code});
      if(d.state) applyState(d.state);
      else if(d.coins != null){ state.coins = d.coins; renderCoins(true); }
      inp.value = '';
      try{ SFX.coin(); }catch(e){}
      const bits = [];
      if(+d.gained > 0) bits.push(`+${d.gained} 灵犀币`);
      if(d.muts && d.muts.length) bits.push(`${d.muts.length} 颗异变作物`);
      if(d.vip) bits.push(`成长值 +${d.vip.growth - ((state.growth||0))} → VIP${d.vip.level}`);
      if(d.tools && d.tools.autoWater) bits.push(`自动浇水 ×${d.tools.autoWater}`);
      if(d.tools && d.tools.autoWater){ state.tools = state.tools || {}; state.tools.autoWater = (state.tools.autoWater|0) + d.tools.autoWater; }
      toast('兑换成功' + (bits.length ? '：' + bits.join('，') : '') + ' 🎉');
      if(d.vip) paintVipPanel(true);
    }catch(e){
      try{ SFX.no(); }catch(_){}
      toast(e.message || '兑换失败');
    }
    _sr.disabled = false; _sr.textContent = old;
  };
  $('#ntClose').addEventListener('click', ()=>closeSheet());
  $$('#sheetNotice .ntItem').forEach(el=>{
    el.addEventListener('click', ()=>{
      if(el.dataset.n === '1'){ $('#ntDetail').classList.add('on'); return; }
      $('#ntTextBody').innerHTML = `
        <h4>欢迎来到保卫公寓</h4>
        欢迎来到灵犀公寓，在一个温暖的午后，突然传出来不平静的声音……<br><br>
        种出来的作物可以放置在后院抵御危险，评分越高，伤害越高，评分在同区间的作物可合成更高级。<br><br>
        敌方进入公寓后，所有人种植获得 debuff：产量减半，成熟时间翻倍，作物更需要水分。<br><br>
        快来保卫家园吧！<br><br>
        <span style="color:#FFD98A">欢迎各位业主加入灵犀公寓交流 QQ 群：1134015213</span>`;
      $('#ntText').classList.add('on');
    });
  });
  $('#ntOk').addEventListener('click', ()=>$('#ntDetail').classList.remove('on'));
  $('#ntTextOk').addEventListener('click', ()=>$('#ntText').classList.remove('on'));

  let server = 0;
  $('#srvBox').addEventListener('click', ()=>$('#srvList').classList.toggle('on'));
  $$('#srvList .srvItem').forEach(el=>{
    el.addEventListener('click', ()=>{
      if(el.dataset.s === '1'){ toastOr('敬请期待'); return; }
      server = 0;
      $$('#srvList .srvItem').forEach(x=>x.classList.toggle('on', x === el));
      $('#srvList').classList.remove('on');
    });
  });

  /* 账号 */
  let acMode = 'login';
  function setAcMode(m){
    acMode = m;
    $('#tabLogin').classList.toggle('on', m === 'login');
    $('#tabReg').classList.toggle('on', m === 'reg');
    $('#acPass2Wrap').style.display = m === 'reg' ? 'block' : 'none';
    $('#acGo').textContent = m === 'reg' ? '注册并登录' : '登录';
    $('#acTip').textContent = '';
  }
  $('#tabLogin').addEventListener('click', ()=>setAcMode('login'));
  $('#tabReg').addEventListener('click', ()=>setAcMode('reg'));
  $('#acLogout').addEventListener('click', ()=>{
    TOKEN = '';
    try{ localStorage.removeItem('lingxi_token'); localStorage.removeItem('lingxi_nick'); }catch(e){}
    location.reload();
  });

  $('#acGo').addEventListener('click', async ()=>{
    const name = $('#acName').value.trim(), pwd = $('#acPass').value, pwd2 = $('#acPass2').value;
    const btn = $('#acGo'), tip = t=>{ $('#acTip').textContent = t; };
    if(!/^[a-zA-Z0-9_]{3,20}$/.test(name)) return tip('用户名要 3~20 位字母、数字或下划线');
    if(pwd.length < 6) return tip('密码至少 6 位');
    if(acMode === 'reg' && pwd !== pwd2) return tip('两次输入的密码不一致');
    btn.disabled = true; const old = btn.textContent; btn.textContent = '处理中…';
    try{
      const d = await api('POST', acMode === 'reg' ? '/auth/register' : '/auth/login-password', {username:name, password:pwd});
      TOKEN = d.token; localStorage.setItem('lingxi_token', TOKEN);
      mask.classList.remove('lock');
      closeSheet(true); paintEnterHint();
      startLoading();
      await enterAfterLogin();
    }catch(e){
      tip(e.message || '没成功，再试一次');
      btn.disabled = false; btn.textContent = old;
    }
  });

  /* 加载动画 */
  let loadTimer = null, loadGuard = null;
  function startLoading(){
    loading.classList.add('on'); $('#loadFill').style.width = '8%';
    try{ const _t = document.querySelector('#loading .tip'); if(_t) _t.textContent = '正在进入公寓…'; }catch(_){}
    let p = 8; clearInterval(loadTimer);
    loadTimer = setInterval(()=>{ p = Math.min(92, p + Math.random()*11); $('#loadFill').style.width = p+'%'; }, 170);
    /* 第 71 版：进楼最多等 15 秒，超时就退出来并说明，而不是一直转 */
    clearTimeout(loadGuard);
    loadGuard = setTimeout(()=>{
      if(!loading.classList.contains('on')) return;
      endLoading();
      try{ gate.classList.add('on'); gate.style.display = ''; }catch(_){}
      if(typeof netBanner === 'function') netBanner('进楼超时了（网络或云函数没响应）<br><span style="opacity:.8;font-size:11px">点重试；一直这样就截图发我</span>');
    }, 15000);
  }
  function endLoading(){
    clearInterval(loadTimer); clearTimeout(loadGuard); $('#loadFill').style.width = '100%';
    setTimeout(()=>{ loading.classList.remove('on'); $('#loadFill').style.width = '0'; }, 260);
  }

  /* 第 76 版：维护密钥（维护中进楼 / 进控制台都用它） */
  function adminKey(){ try{ return localStorage.getItem('lx_admin_key') || ''; }catch(e){ return ''; } }

  async function enterAfterLogin(){
    const t0 = Date.now();
    try{
      const ak = adminKey();
      const g = await api('GET', '/gate', ak ? { k: ak } : undefined);
      if(g && g.locked) return showMaintenance(g.message || '正在更新维护中');
    }catch(e){
      if(e.code === 'MAINTENANCE') return showMaintenance(e.message);
      if(e.code === 'BANNED'){ endLoading(); return toast('这个账号已被封禁，请联系公寓客服'); }
    }
    try{ await onlineBoot({manual:true}); }
    catch(e){
      endLoading(); gate.classList.add('on'); gate.style.display = '';
      if(e.code === 'NO_AUTH' || e.code === 'BAD_TOKEN'){
        TOKEN = ''; try{ localStorage.removeItem('lingxi_token'); }catch(_){}
        paintEnterHint(); openSheet('#sheetAcct', true);
        $('#acTip').textContent = '登录已过期，请重新登录';
      }else{
        if(typeof netBanner === 'function') netBanner(`进不去：${e.message}`);
      }
      return;
    }
    try{ if(state.nickname) localStorage.setItem('lingxi_nick', state.nickname); }catch(e){}
    await new Promise(r=>setTimeout(r, Math.max(0, 320 - (Date.now()-t0))));
    endLoading();
    gate.classList.remove('on');
    if(!state.hasChar){ showCreate(); return; }
    showHall(true);
  }
  window.__enterAfterLogin = enterAfterLogin;

  /* 维护中：盖住登录入口 */
  function showMaintenance(msg){
    endLoading();
    let m = document.getElementById('mtVeil');
    if(!m){
      m = document.createElement('div');
      m.id = 'mtVeil';
      m.innerHTML = '<div class="mtBox"><div class="mtIco">🛠</div>'
        + '<div class="mtT"><b>正在更新维护中</b><span id="mtTxt"></span></div>'
        + '<div id="mtAdmWrap"><input id="mtAdmKey" placeholder="维护密钥" autocomplete="off">'
        + '<button id="mtAdmGo">以维护身份进入</button><div id="mtAdmErr"></div></div>'
        + '<button id="mtAdmToggle">👑 维护进入</button></div>';
      document.body.appendChild(m);
    }
    const st = document.createElement('style');
    st.textContent = '#mtVeil{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;'
      + 'background:radial-gradient(120% 90% at 50% 30%,#2c2118,#120d0a 70%);color:#F3E7D4;text-align:center;padding:0 24px}'
      + '#mtVeil .mtIco{font-size:44px;margin-bottom:14px;filter:drop-shadow(0 6px 16px rgba(0,0,0,.5))}'
      + '#mtVeil .mtT b{display:block;font-size:19px;color:#F6D79B;letter-spacing:1px;margin-bottom:10px}'
      + '#mtVeil .mtT span{display:block;font-size:13px;line-height:1.7;color:#B7A88F;max-width:260px}'
      + '#mtAdmToggle{margin-top:20px;border:1px solid rgba(246,215,155,.5);background:rgba(246,215,155,.12);color:#F6D79B;font-size:12px;padding:8px 14px;border-radius:999px}'
      + '#mtAdmWrap{display:none;margin-top:16px;flex-direction:column;gap:8px;align-items:center}'
      + '#mtAdmWrap.on{display:flex}'
      + '#mtAdmKey{width:200px;padding:9px 12px;border-radius:9px;border:1px solid rgba(246,215,155,.35);background:rgba(0,0,0,.35);color:#F3E7D4;font-size:13px;text-align:center}'
      + '#mtAdmGo{padding:9px 16px;border:none;border-radius:999px;background:linear-gradient(180deg,#F6D79B,#D9B36C);color:#3A2A12;font-size:13px;font-weight:700}'
      + '#mtAdmErr{font-size:11px;color:#F09A8A;min-height:14px}';
    document.head.appendChild(st);
    const tx = String(msg || '').trim();
    document.getElementById('mtTxt').textContent = (!tx || tx === '正在更新维护中')
      ? '服务器正在做一次升级，请稍后再进来逛逛～'
      : tx;
    m.style.display = 'flex';

    /* 第 76 版：维护中给管理员留一条进楼通道，避免把自己锁在门外 */
    if (!m.__bound){
      m.__bound = true;
      const wrap = m.querySelector('#mtAdmWrap');
      const kEl = m.querySelector('#mtAdmKey');
      const errEl = m.querySelector('#mtAdmErr');
      const tog = m.querySelector('#mtAdmToggle');
      /* 有密钥缓存、或 URL 带 admin=1 时才显示这个入口，普通玩家看不到 */
      const isAdminish = !!adminKey() || /[?&]admin=1/.test(location.search);
      tog.style.display = isAdminish ? 'inline-block' : 'none';
      tog.onclick = () => {
        wrap.classList.add('on');
        tog.style.display = 'none';
        if (adminKey()) kEl.value = adminKey();
        kEl.focus();
      };
      const go = async () => {
        const k = String(kEl.value || '').trim();
        if (!k){ errEl.textContent = '先输入维护密钥'; return; }
        errEl.textContent = '校验中…';
        try{ await api('GET', '/admin/stats', { k }); }
        catch(e){ errEl.textContent = (e && e.code === 'NO_ADMIN') ? '密钥不对' : (e.message || '校验失败'); return; }
        try{ localStorage.setItem('lx_admin_key', k); }catch(e){}
        errEl.textContent = '';
        hideMaintenance();
        enterAfterLogin();
      };
      m.querySelector('#mtAdmGo').onclick = go;
      kEl.addEventListener('keydown', ev => { if (ev.key === 'Enter') go(); });
    }
  }
  function hideMaintenance(){
    const m = document.getElementById('mtVeil');
    if(m) m.style.display = 'none';
  }
  window.__showMaintenance = showMaintenance;
  window.__hideMaintenance = hideMaintenance;

  $('#enterBtn').addEventListener('click', async ()=>{
    if(!TOKEN){ openSheet('#sheetAcct', true); return; }
    startLoading();
    try{
      await enterAfterLogin();
    }catch(e){
      /* 第 71 版：任何一步出错都不能把玩家卡在「进楼…」转圈里 */
      try{ endLoading(); }catch(_){}
      try{ gate.classList.add('on'); gate.style.display = ''; }catch(_){}
      var msg = (e && (e.message || e.code)) || '未知错误';
      if(e && (e.code === 'NO_AUTH' || e.code === 'BAD_TOKEN')){
        TOKEN = ''; try{ localStorage.removeItem('lingxi_token'); }catch(_){}
        try{ paintEnterHint(); openSheet('#sheetAcct', true); $('#acTip').textContent = '登录已过期，请重新登录'; }catch(_){}
        return;
      }
      if(typeof netBanner === 'function') netBanner(`进不去：${msg}<br><span style="opacity:.8;font-size:11px">点重试；一直不行就截图发我</span>`);
      else alert('进不去：' + msg);
    }
  });

  /* ================= 创角 ================= */
  let cat = 'face';
  function renderPreview(){
    $('#charPreview').src = renderStill(AV);
    $('#charPreview').style.opacity = 1;
    const hp = document.getElementById('headPreview'); if(hp) hp.src = avatarUrl();
  }
  function renderCreate(){
    const row = $('#optRow');
    row.innerHTML = '';
    row.classList.add('outfitRow');
    const cur = outfitIdx(AV);
    OUTFIT_LIST.forEach((o,i)=>{
      if(o.hide) return;
      const locked = !outfitOwned(o);
      const d = document.createElement('div');
      d.className = 'chip outfitChip' + (cur === i ? ' on' : '') + (locked ? ' locked' : '');
      d.innerHTML = `<span class="tierBadge t${o.t}">${o.t}</span><img style="width:74px;height:118px;object-fit:contain;background:#FFF9EF;border-radius:9px;margin:0" src="${outfitFullURL(i)}"><div class="cn">${o.n}${locked?' 🔒':''}</div>`
        + (locked ? `<div class="lockTip">未解锁 ${skinPriceOf(o)}币</div>` : '');
      d.onclick = ()=>{
        if(locked){
          toastOr(`「${o.n}」是 ${o.t} 级时装，进公寓后到网购商店花 ${skinPriceOf(o)} 灵犀币解锁`);
          return;
        }
        AV.outfit = i; renderCreate(); renderPreview();
        ensureOutfit((OUTFIT_LIST[i]||{}).k).then(()=>renderPreview()); };
      row.appendChild(d);
    });
  }
  function showCreate(){
    /* 第 79 版：如果本机存档里是未解锁的时装，创角直接回落到第一套已拥有的 */
    try{
      const cur = OUTFIT_LIST[outfitIdx(AV)];
      if (cur && !outfitOwned(cur)) AV.outfit = firstOwnedOutfitIdx();
    }catch(e){}
    gate.classList.remove('on');
    createS.classList.add('on');
    renderPreview(); renderCreate();
    try{ ensureOutfit((OUTFIT_LIST[outfitIdx(AV)]||{}).k).then(()=>renderPreview()); }catch(e){}
  }
  $('#charGo').addEventListener('click', async ()=>{
    const name = $('#charName').value.trim();
    const tip = t=>{ $('#charTip').textContent = t; };
    if(name.length < 2) return tip('游戏 ID 至少 2 个字');
    const btn = $('#charGo');
    btn.disabled = true; btn.textContent = '创建中…';
    try{
      const d = await api('POST','/profile/create', {
        nickname: name, face: AV.face, hair: AV.hair, color: AV.color,
        top: AV.top, bottom: AV.bottom, shoes: AV.shoes
      });
      applyState(d);
      try{ localStorage.setItem(AV_KEY, JSON.stringify(AV)); }catch(e){}
      createS.classList.remove('on');
      startLoading(); await new Promise(r=>setTimeout(r, 600)); endLoading();
      showHall(true);
    }catch(e){
      tip(e.message || '创建失败');
      btn.disabled = false; btn.textContent = '进入公寓';
    }
  });

  /* ================= 大堂 ================= */
  const H = { x:500, y:700, facing:1, walking:false, zone:'hall', roomNo:'', timer:null, others:{} };
  let flyH = 0, flyT = 0, flyTarget = 0, jumpBoost = 0;   // 御剑：当前抬升 / 起伏计时 / 目标抬升 / 起跳过冲
  const meNode = $('#hallMe'), meBody = $('#hallMeBody');
  /* 电梯按钮：精确贴在正中那扇门的中间（按背景原图 900×1200 量出的门框中心 0.4926 / 0.4063） */
  /* 第 79 版新大堂：2048×1152，正中木门中心约 (0.5, 0.335)，门底约 0.45 */
  const DOOR_CX = 0.500, DOOR_CY = 0.340, HALL_SRC_W = 2048, HALL_SRC_H = 1152;
  function placeElev(){
    const e = document.getElementById('elevBtn'), w = document.getElementById('hallWorld');
    if(!e || !w) return;
    const ww = w.clientWidth || window.innerWidth;
    const wh = w.clientHeight || window.innerHeight;
    const k = Math.max(ww / HALL_SRC_W, wh / HALL_SRC_H);
    const iw = HALL_SRC_W * k, ih = HALL_SRC_H * k;
    const ox = (ww - iw) / 2, oy = (wh - ih) / 2;      // object-fit:cover + center center
    e.style.left = (ox + DOOR_CX * iw).toFixed(1) + 'px';
    e.style.top = (oy + DOOR_CY * ih).toFixed(1) + 'px';
    e.style.right = 'auto'; e.style.bottom = 'auto';
    e.style.transform = 'translate(-50%,-50%)';
    e.dataset.anchor = 'door';
  }
  (function fixElev(){
    const e = document.getElementById('elevBtn'), w = document.getElementById('hallWorld');
    if(e && w){
      if(e.parentElement !== w) w.appendChild(e);
      placeElev();
    }
  })();
  window.addEventListener('resize', ()=>{ if(hall.classList.contains('on')) placeElev(); });
  const layer = $('#hallLayer');

  const DEPTH_NEAR = 1.0, DEPTH_FAR = 0.64;   // 近大远小：近处 1.0，最深处 0.64
  const depthScale = y => {
    const t = Math.max(0, Math.min(1, (WALK.near - y) / (WALK.near - WALK.far)));
    return DEPTH_NEAR + (DEPTH_FAR - DEPTH_NEAR) * t;   // 同一 y 下所有角色尺寸完全一致
  };
  const HALL_BOOST = 1;

  // 障碍：侧墙、长椅、花盆、屏风
  const OBSTACLES = [];   // 走廊场景：地面平坦，只有前后/左右边界
  const ELEV = {x:760, y:800};

  /* 可行走区域随远近变窄：越往画面深处（y 小）走廊越窄，避免走到墙外/上天 */
  /* 新大堂是正面房间：角色在最下方走到门槛（y≈470），再靠里就站到门上了 */
  const WALK = {near:900, far:470, halfNear:300, halfFar:190};
  function walkHalf(y){
    const t = Math.max(0, Math.min(1, (WALK.near - y) / (WALK.near - WALK.far)));
    return WALK.halfNear + (WALK.halfFar - WALK.halfNear) * t;
  }
  function blocked(x,y){
    if(y > WALK.near || y < WALK.far) return true;
    if(x < HALL_X_MIN || x > HALL_X_MAX) return true;   // 横向世界边界
    return OBSTACLES.some(o=> x>o.x1 && x<o.x2 && y>o.y1 && y<o.y2);
  }

  /* 帧索引统一走 CharacterAnimator：站立=图一(0)，行走=1..8 循环 */
  const FRAME_MS = CharacterAnimator.FRAME_MS;
  function walkTick(el, walking, w){
    if(!el) return;
    const f = CharacterAnimator.frameAt(walking);
    if(el.__f !== f){ el.__f = f; paintBody(el); }
  }

  let camX = 0, camY = 0, camOn = false, hallWorldW = 0;
  let hallWorldH = 0;
  /* 第 82 版：大堂改成横向可滚动。背景是 16:9 的宽幅厅堂，手机竖屏只看到中间一截；
     现在按「高度铺满、宽度按原图比例展开」建世界，整间厅堂都能走到，镜头横向跟人。
     横向活动范围用世界百分比表示，90~910 大致对应两根边柱以内。 */
  const HALL_X_MIN = 70, HALL_X_MAX = 930;
  /* 越靠门（y 小）两侧柱子越近，可走宽度收窄；越靠前台越宽，避免站进柱子和屏风。 */
  function hallXRange(y){
    const t = Math.max(0, Math.min(1, (y - WALK.far) / (WALK.near - WALK.far)));
    const half = 350 + (440 - 350) * t;
    return [Math.max(HALL_X_MIN, 500 - half), Math.min(HALL_X_MAX, 500 + half)];
  }
  function hallWorldSize(){
    const vw = window.innerWidth, vh = window.innerHeight;
    /* 第 82 版：在 16:9 原图基础上再放宽到 1.95:1，横向可走范围更大；
       背景用 cover 轻微裁掉上下边缘，人物和木门仍然对齐。 */
    const ar = Math.max(HALL_SRC_W / HALL_SRC_H, 1.95);
    /* 竖屏：宽度取屏幕高度 × 1.95（约 1817px），比屏幕宽，产生横向滚动空间；
       横屏/超宽屏：至少铺满屏幕宽度，避免两侧露底。 */
    const ww = Math.max(vw, Math.round(vh * ar));
    const wh = vh;
    hallWorldW = ww; hallWorldH = wh;
    const w = document.getElementById('hallWorld');
    if(w){ w.style.width = ww + 'px'; w.style.height = wh + 'px'; }
    return ww;
  }
  function paintHallCam(){
    const st = document.querySelector('#hall .stage');
    if(!st) return;
    const vw = st.clientWidth || window.innerWidth, vh = st.clientHeight || window.innerHeight;
    const ww = hallWorldW || hallWorldSize();
    const wx = H.x/1000 * ww;
    let tx = wx - vw/2;
    tx = (ww <= vw) ? (ww - vw)/2 : Math.max(0, Math.min(ww - vw, tx));
    const wh = hallWorldH || hallWorldSize();
    let ty = (H.y/1000) * wh - vh*0.58;          // 纵向跟着角色，角色略偏下
    ty = (wh <= vh) ? (wh - vh)/2 : Math.max(0, Math.min(wh - vh, ty));
    if(!camOn){ camX = tx; camY = ty; camOn = true; }
    camX += (tx-camX)*0.2; camY += (ty-camY)*0.2;
    const w = document.getElementById('hallWorld');
    if(w) w.style.transform = `translate(${(-camX).toFixed(1)}px,${(-camY).toFixed(1)}px)`;
  }
  window.__resetHallCam = ()=>{ camOn = false; };

  function placeDoorPlate(){
    const st = document.querySelector('#hall .stage'); if(!st) return;
    const el = document.getElementById('doorPlate'); if(!el) return;
    const vw = st.clientWidth || 430, vh = st.clientHeight || 900;
    const w = document.getElementById('hallWorld');
    const ww = (w && w.clientWidth) || vw, wh = (w && w.clientHeight) || vh;
    const iw = HALL_SRC_W, ih = HALL_SRC_H;
    const k = Math.max(ww/iw, wh/ih);
    const ox = (ww - iw*k)/2, oy = (wh - ih*k)/2;      // 与背景同一条 cover 规则
    el.style.left = (ox + 0.5000*iw*k).toFixed(1) + 'px';
    el.style.top  = (oy + 0.4000*ih*k).toFixed(1) + 'px';
    el.style.fontSize = Math.max(8, Math.round(vw*0.027)) + 'px';
    const rm = state.user && state.user.room;
    const no = H.roomNo || (rm && (rm.no || rm.roomNo || rm.id)) || '';
    el.textContent = no ? String(no).slice(-4) : '大堂';
  }
  window.addEventListener('resize', ()=>{
    if(!hall.classList.contains('on')) return;
    hallWorldSize(); window.__resetHallCam?.(); placeElev(); placeDoorPlate();
  });

  function applyMe(){
    const sc = depthScale(H.y);
    meNode.style.left = H.x/10 + '%';
    meNode.style.top = H.y/10 + '%';
    meNode.style.zIndex = Math.round(H.y) + 300;
    const hs = bodyHScale(AV);
    const bw = Math.round(BODY_W*sc*HALL_BOOST*hs);
    meBody.style.width = bw + 'px';
    meBody.style.height = Math.round(BODY_H*sc*HALL_BOOST*hs) + 'px';
    const bob = H.walking ? Math.sin(flyT/130) : 0;          // 上下起伏
    const lift = H.walking ? (flyH + jumpBoost + bob*3.6) : 0;   // 剑上悬浮高度（含起跳过冲）
    meNode.style.transform = `translate(-50%,-100%) translateY(${(-lift).toFixed(1)}px)`;
    meNode.style.setProperty('--flyh', lift.toFixed(1)+'px');
    { // 剑顶精确贴住这只角色的实际脚底，阴影再压在剑下面
      const nh = BODY_H*sc*HALL_BOOST*hs;
      const footH = Math.max(0, 1 - nodeFootRatio(meBody, AV)) * nh;   // 脚底到容器底的像素
      const swdH = 0.168 * (bw * 0.70);                                 // 剑按 70% 宽等比，高约 0.168 倍宽
      const swdY = Math.max(0, footH - swdH + 12);   // +12 校准：大堂 canvas 有 190→body 缩放，扫描脚底偏低
      meNode.style.setProperty('--swoff', swdY.toFixed(1) + 'px');
      // 站着：阴影就贴着脚底；御剑：阴影落到剑下面
      const shb = H.walking ? Math.max(0, swdY - 9) : Math.max(0, footH - 5);
      meNode.style.setProperty('--shb', shb.toFixed(1) + 'px');
    }
    const fx = H.facing < 0 ? -1 : 1;
    meNode.style.setProperty('--fx', fx);
    meBody.style.setProperty('--fx', fx);
    meBody.style.transform = `scaleX(${fx}) scaleY(${(1 + (H.walking ? bob*0.035 : 0)).toFixed(3)})`;
    meNode.classList.toggle('fly', !!H.walking);
    meNode.classList.remove('walk');
    walkTick(meBody, false, bw);   // 御剑代替行走：永远用站立帧
  }

  /* 其他玩家：位置做插值，别人走路不再瞬移 */
  /* ===== 第 66 版：位置快照缓冲区 =====
     收到别人的位置包不直接画，先塞进缓冲区；渲染时永远取「当前时间 - 100ms」那一刻的插值位置，
     这样即使心跳包 1 秒才来一次，屏幕上也是每一帧连续移动的，且所有人怎么看都差 100ms 以内。 */
  const POSBUF = (()=>{
    const B = new Map();        // uid -> [{t,x,y,walking,facing,zone}]（t 用 performance.now 单调时钟）
    const LAG_MIN = 100, LAG_MAX = 200;
    let LAG = 100;              // 网络补偿延迟（毫秒），按实际心跳间隔自适应
    let avgGap = 350;           // 包间隔 EMA
    let lastArrive = 0;
    const KEEP = 3000;          // 每条快照保留时长
    function push(uid, snap){
      if(!uid) return;
      const t = performance.now();
      if(lastArrive && t - lastArrive > 40){
        avgGap = avgGap * 0.7 + (t - lastArrive) * 0.3;
        /* 延迟取「半包 ~ 0.55 包」，t 就稳稳落在最近两条快照之间，纯插值不会过冲也不会停住 */
        LAG = Math.max(LAG_MIN, Math.min(LAG_MAX, 60 + avgGap * 0.55));
      }
      lastArrive = t;
      let a = B.get(uid);
      if(!a){ a = []; B.set(uid, a); }
      const last = a[a.length-1];
      const rec = { t, x:+snap.x||0, y:+snap.y||0, walking:!!snap.walking,
                    facing:(+snap.facing < 0 ? -1 : 1), zone:String(snap.zone||'') };
      if(last && t - last.t < 12) a[a.length-1] = rec; else a.push(rec);
      while(a.length > 2 && t - a[0].t > KEEP) a.shift();
      if(a.length > 80) a.splice(0, a.length - 80);
    }
    /* 取 now-LAG 时刻的插值位置 */
    function sample(uid, now){
      const a = B.get(uid);
      if(!a || !a.length) return null;
      const t = (now || performance.now()) - LAG;
      if(a.length === 1 || t <= a[0].t) return a[0];
      const lastI = a.length - 1;
      if(t >= a[lastI].t){
        /* 新包还没到：按最后两段的速度往前外推，最多 220ms（防止长时间停住再跳） */
        const q0 = a[lastI], p0 = a[lastI - 1];
        if(p0 && q0.t - p0.t > 20 && t - q0.t < 140 && q0.walking){
          const k = Math.min(1, (t - q0.t) / (q0.t - p0.t)) * 0.6;
          return { t, x: q0.x + (q0.x - p0.x) * k, y: q0.y + (q0.y - p0.y) * k,
                   walking: true, facing: q0.facing, zone: q0.zone, lerped: true, ext: true };
        }
        return q0;
      }
      let lo = 0, hi = lastI;
      while(hi - lo > 1){ const mid = (lo + hi) >> 1; if(a[mid].t <= t) lo = mid; else hi = mid; }
      const p = a[lo], q = a[hi];
      const k = (t - p.t) / Math.max(1, q.t - p.t);
      return { t, x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k,
               walking: (k < 0.65 ? p.walking : q.walking), facing: p.facing, zone: q.zone, lerped: true };
    }
    function has(uid){ return B.has(uid); }
    function prune(alive){
      const now = performance.now();
      for(const uid of Array.from(B.keys())){
        if(alive && !alive.has(uid)){ B.delete(uid); continue; }
        const a = B.get(uid);
        if(a && a.length && now - a[a.length-1].t > 12000) B.delete(uid);
      }
    }
    function drop(uid){ B.delete(uid); }
    function size(){ return B.size; }
    function lag(){ return LAG; }
    function gap(){ return avgGap; }
    return { push, sample, has, prune, drop, size, LAG, lag, gap };
  })();
  window.__posbuf = POSBUF;

  function pNodeSmooth(el, xPct, yPct, walking, instant){
    const tx = xPct, ty = yPct;
    if(!el.__tx){
      el.style.left = tx + '%'; el.style.top = ty + '%';
      el.__tx = tx; el.__ty = ty;
    }
    /* 距离太大（换房间/传送）就直接落位，避免横穿整屏 */
    if(Math.abs(tx - el.__tx) > 18 || Math.abs(ty - el.__ty) > 18){
      el.style.transition = 'none';
      el.style.left = tx + '%'; el.style.top = ty + '%';
    } else if(instant){
      /* 位置已由 posLoop 逐帧缓动算好，这里直接写最终值，不再叠 CSS 过渡 */
      el.style.transition = 'none';
      el.style.left = tx + '%'; el.style.top = ty + '%';
    } else {
      el.style.transition = walking ? 'left .9s linear, top .9s linear'
                                    : 'left .45s ease-out, top .45s ease-out';
      el.style.left = tx + '%'; el.style.top = ty + '%';
    }
    el.__tx = tx; el.__ty = ty;
  }

  function renderOthers(){
    const seen = new Set();
    Object.values(H.others).forEach(p=>{
      seen.add(p.uid);
      let el = layer.querySelector(`[data-uid="${p.uid}"]`);
      if(!el){
        el = document.createElement('div');
        el.className = 'pNode'; el.dataset.uid = p.uid;
        /* 第 65 版：别人脚下也要有飞剑 */
        el.innerHTML = '<div class="pbody"><canvas></canvas></div><img class="swd" alt=""><div class="tag"></div>';
        const sw = (window.LINGXI_SWORDS || [])[0];
        if(sw && sw.src) el.querySelector('.swd').src = sw.src;
        layer.appendChild(el);
        el.__body = el.querySelector('.pbody');
        el.__tag = el.querySelector('.tag');
      }
      const sc = depthScale(p.y);
      const av = Object.assign({hair:1, face:1, color:'natural', topStyle:0, bottomStyle:0, shoeStyle:0}, p.avatar||{});
      pNodeSmooth(el, p.x/10, p.y/10, !!p.walking, POSBUF.has(p.uid));
      el.style.zIndex = Math.round(p.y) + 300;
      const body = el.__body || (el.__body = el.querySelector('.pbody'));
      const k2 = avKey(av);
      if(body.dataset.src !== k2){ body.dataset.src = k2; setBodyAvatar(body, av, body.__f|0); }
      const hs2 = bodyHScale(av);
      const bw = Math.round(BODY_W*sc*HALL_BOOST*hs2);
      const bh2 = Math.round(BODY_H*sc*HALL_BOOST*hs2);
      if(el.__sz !== bw + 'x' + bh2){
        el.__sz = bw + 'x' + bh2;
        body.style.width = bw + 'px'; body.style.height = bh2 + 'px';
      }
      const fx = p.facing < 0 ? -1 : 1;
      if(el.__fx !== fx){ el.__fx = fx; body.style.setProperty('--fx', fx); el.style.setProperty('--fx', fx); }
      (el.__tag || (el.__tag = el.querySelector('.tag'))).textContent = p.nickname || '住户';
      /* 第 65 版：别人一走动就是御剑（踩剑悬浮 + 站立帧），不再迈步 */
      const flying = !!p.walking;
      el.classList.toggle('walk', false);
      el.classList.toggle('fly', flying);
      walkTick(body, false, bw);
      if(flying || el.__wasFly){
        const nh0 = BODY_H*sc*HALL_BOOST*hs2;
        const footH0 = Math.max(0, 1 - nodeFootRatio(body, av)) * nh0;
        const swdH0 = 0.168 * (bw * 0.70);
        el.style.setProperty('--swoff', Math.max(0, footH0 - swdH0 + 20).toFixed(1) + 'px');
        el.style.setProperty('--shb', Math.max(0, footH0 - swdH0 + 11).toFixed(1) + 'px');
      }
      const flyh = flying ? '24px' : '0px';
      if(el.__flyh !== flyh){ el.__flyh = flyh; el.style.setProperty('--flyh', flyh); }
      el.__wasFly = flying;
    });
    layer.querySelectorAll('.pNode').forEach(el=>{ if(!seen.has(el.dataset.uid)) el.remove(); });
  }

  /* 素材（别人的衣服）加载完成后强制重画所有在线玩家 */
  window.__repaintChamp = ()=>{ try{ paintChamp(); }catch(e){} };
  window.__repaintOthers = ()=>{
    try{
      layer.querySelectorAll('.pbody').forEach(b=>{ b.dataset.src = ''; b.__f = -1; });
      renderOthers();
    }catch(e){}
  };

  function syncJoy(){
    const on = hall.classList.contains('on') || floorS.classList.contains('on');
    $('#joy').style.display = on ? 'block' : 'none';
  }

  function showHall(fromLogin){
    $$('.screen').forEach(s=>s.classList.remove('on'));
    hall.classList.add('on'); floorS.classList.remove('on');
    syncJoy();
    $('#hallLoc').textContent = '大堂';
    H.zone = 'hall'; H.roomNo = '';
    H.x = 500 + (Math.random()*100-50);
    H.y = 800 + (Math.random()*20-10);
    H.enterT = performance.now(); elevArmed = true;   // 进场 0.8s 内不自动弹窗
    setBodyAvatar(meBody, Object.assign({}, state.avatar||{}, AV), 0);
    if(window.__resetHallCam) window.__resetHallCam();
    hallWorldSize(); placeElev();
    paintHallCam();
    placeDoorPlate();
    if(typeof paintHud === 'function') paintHud(state.user.room ? 'hall' : 'lobby');
    meNode.querySelector('.tag').textContent = state.nickname || '我';
    $('#hAva').src = avatarUrl();
    applyMe();
    pushMsg('系统', `欢迎来到灵犀公寓，${state.nickname || '业主'}`);
    startPresence('hall');
    if(fromLogin && shouldShowVerPop()) showVerPop();
    else if(!state.user.room) setTimeout(()=>openPickRoom(), 400);
    syncSelfLayers();
  }

  function shouldShowVerPop(){ try{ return localStorage.getItem('lingxi_ver_nomore') !== '1'; }catch(e){ return true; } }
  function showVerPop(){ $('#verPop').classList.add('on'); }
  $('#verOk').addEventListener('click', ()=>{
    if($('#verNoMore').checked){ try{ localStorage.setItem('lingxi_ver_nomore','1'); }catch(e){} }
    $('#verPop').classList.remove('on');
    if(!state.user.room) setTimeout(()=>openPickRoom(), 220);
  });

  /* 择房 */
  function openPickRoom(){
    hall.classList.remove('on'); floorS.classList.remove('on');
    syncJoy();
    if(typeof show === 'function') show('lobby');
    syncSelfLayers();
    /* 第 79 版：还没入住时不给「回大堂」通道，必须先选一间房 */
    if(!state.user || !state.user.room) return;
    const head = document.querySelector('#screenLobby .apart-head');
    if(head && !document.getElementById('lobbyBack')){
      const b = document.createElement('button');
      b.id = 'lobbyBack'; b.className = 'lobbyBack'; b.textContent = '← 回大堂';
      b.onclick = ()=>{ b.remove(); showHall(false); };
      head.insertBefore(b, head.querySelector('#accBtn'));
    }
  }
  /* 第 79 版：首次择居必须入住 —— 除了选房/换楼层，其它按钮一律先拦下 */
  document.addEventListener('click', function(e){
    const lobby = document.getElementById('screenLobby');
    if(!lobby || !lobby.classList.contains('on')) return;
    /* 只在「择居界面真的露出来」时拦截。加载层 / 门厅 / 创角盖在上面时放行，
       否则会把「进入公寓」重试按钮也拦掉，玩家只能一直卡在加载页。 */
    const gateEl = document.getElementById('gate');
    const loadEl = document.getElementById('loading');
    const createEl = document.getElementById('create');
    if((gateEl && gateEl.classList.contains('on')) ||
       (loadEl && loadEl.classList.contains('on')) ||
       (createEl && createEl.classList.contains('on'))) return;
    if(!state.user || state.user.room) return;
    const t = e.target;
    if(!t || !t.closest) return;
    /* 选房后的「入住」弹窗属于正常入住流程，里面的独居/合住/确认入住/再看看都要放行；
       之前只放行房间卡，弹窗里的按钮被一起拦了，导致无法选合住、也无法确认入住。 */
    if(t.closest('.roomcard') || t.closest('#moveSheet') ||
       t.closest('#floors button') || t.closest('#accBtn')) return;
    if(t.closest('button')){
      e.preventDefault(); e.stopPropagation();
      toast('先选一间空房入住，才能进行其他操作');
    }
  }, true);
  $('#hMap').addEventListener('click', ()=>openMapPanel());

  /* 摇杆 */
  const joy = $('#joy'), knob = $('#joyKnob');
  let joyOn = false, jx = 0, jy = 0;
  function joyStart(e){ joyOn = true; joy.setPointerCapture?.(e.pointerId); joyMove(e); }
  function joyMove(e){
    if(!joyOn) return;
    const r = joy.getBoundingClientRect();
    let dx = e.clientX - (r.left+r.width/2), dy = e.clientY - (r.top+r.height/2);
    const max = r.width/2 - 12, len = Math.hypot(dx,dy) || 1;
    if(len > max){ dx = dx/len*max; dy = dy/len*max; }
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    jx = dx/max; jy = dy/max;
  }
  function joyEnd(){ joyOn = false; jx = jy = 0; knob.style.transform = 'translate(0,0)'; }
  joy.addEventListener('pointerdown', joyStart);
  joy.addEventListener('pointermove', joyMove);
  joy.addEventListener('pointerup', joyEnd);
  joy.addEventListener('pointercancel', joyEnd);

  let lastT = 0, _healN = 0;
  // 自愈：每半秒扫一遍花盆，作物在但贴图节点丢了/被隐藏就强制重画
  // （线上偶发「种下去了，盆里却空着」，靠这里兜住）
  function healPlots(){
    if(!cellEls || !cellEls.length) return;
    for(let i=0;i<N;i++){
      const p = PLOTS[i], el = cellEls[i];
      if(!p || !el || !el.root || !el.root.isConnected) continue;
      if(!p.crop) continue;
      const imgOk = el.plant && el.plant.isConnected;
      const fbOk = el.fallback && el.fallback.isConnected;
      const hidden = imgOk && el.plant.style.display === 'none';
      const broken = imgOk && el.plant.complete && el.plant.naturalWidth === 0;
      let zeroBox = false;
      try{ const b = el.plant && el.plant.getBoundingClientRect(); zeroBox = !!(b && (b.width < 2 || b.height < 2)); }catch(e){}
      if(!imgOk || broken || zeroBox || (hidden && !fbOk)){
        el.root.dataset.art = '';
        paintCell(i);
      }
    }
  }
  function loop(now){
    requestAnimationFrame(loop);
    if(!lastT) lastT = now;
    const dt = Math.min(60, now-lastT); lastT = now;
    flyT += dt;
    if(hall.classList.contains('on')){ hallStep(dt); paintHallCam(); }
    if(floorS.classList.contains('on')) floorStep(dt);
    /* 只在阳台可见时自愈花盆，其它场景不做无谓 DOM 查询 */
    if(++_healN % 40 === 0 && document.getElementById('screenBalcony').classList.contains('on')){ healPlots(); fitBalconyStage(); }
  }
  requestAnimationFrame(loop);

  function hallStep(dt){
    const vx = Math.abs(jx) > 0.1 ? jx : 0;
    const vy = Math.abs(jy) > 0.1 ? jy : 0;
    const moving = !!(vx || vy);
    const wasWalking = H.walking;
    if(moving){
      const sp = 0.22 * dt;
      // 空气墙贴合大堂真实地面：左右到柱子内侧为止，最远到远处台阶前、最近到近处台阶上沿
      const ny = Math.max(602, Math.min(884, H.y + vy*sp*0.55));   // 到近处台阶前就停，不上台阶
      const xr = hallXRange(ny);
      const nx = Math.max(xr[0], Math.min(xr[1], H.x + vx*sp));
      H.x = nx; H.y = ny;
      if(Math.abs(vx) > 0.15) H.facing = vx > 0 ? 1 : -1;
      H.walking = true;
    }else{
      H.walking = false;
    }
    // 起跳：先窜高一点(过冲)再落稳在剑上，全程 ~0.5s，看得见"跳"的动作
    if(moving && !wasWalking) jumpBoost = 15;
    jumpBoost *= Math.max(0, 1 - dt/500);
    if(jumpBoost < 0.2) jumpBoost = 0;
    flyTarget = H.walking ? 26 : 0;
    const k = Math.min(1, dt / (flyTarget > flyH ? 480 : 260));
    flyH += (flyTarget - flyH) * k;
    if(!H.walking && flyH < 0.4) flyH = 0;
    applyMe();

    // 电梯：走到门上按钮跟前就亮起来并弹出楼层选择（走远后重新武装，可再次触发）
    elevatorProximity();
  }

  /* 电梯按钮贴在正中门上：按门在背景图里的位置换算成世界坐标，再和角色脚下比距离 */
  let elevArmed = true;
  /* 电梯接近判定：全部用世界坐标（角色 x/y 都是 0~1000 世界值），不再混用像素，
     否则不同屏幕高度下会一进大堂就误弹、真正走到门口反而不弹。 */
  function doorWorldX(){
    const w = document.getElementById('hallWorld');
    if(!w) return DOOR_CX * 1000;
    const ww = w.clientWidth || window.innerWidth;
    const wh = w.clientHeight || window.innerHeight;
    const k = Math.max(ww / HALL_SRC_W, wh / HALL_SRC_H);
    const iw = HALL_SRC_W * k;
    const ox = (ww - iw) / 2;
    return (ox + DOOR_CX * iw) / ww * 1000;      // 门中心在 world 里的 x（0~1000）
  }
  function elevatorProximity(){
    const el = document.getElementById('elevBtn');
    if(!el) return;
    const dx = Math.abs(H.x - doorWorldX());
    // 角色走到走廊最深处（门口）且横向对准门：y 越小越靠里
    /* 第 79 版：新大堂角色最远只能走到 y=602（台阶前），靠近判定必须按这个落点，
       否则永远达不到 y<496，电梯既不高亮也不弹楼层。 */
    const atDoor = H.y < 615;
    const near = atDoor && dx < 150 && (performance.now() - (H.enterT || 0) > 800);
    el.classList.toggle('near', near);
    if(near){
      if(elevArmed){
        elevArmed = false;
        const sheet = document.getElementById('sheetPanel');
        if(!(sheet && sheet.classList.contains('on'))) openFloorPicker();
      }
    }else if(!elevArmed && (H.y > 680 || dx > 235)){
      elevArmed = true;      // 走开（往后退或往旁边走）后重新武装
    }
  }

  window.__elevDbg = ()=>({ x:+H.x.toFixed(1), y:+H.y.toFixed(1), doorX:+doorWorldX().toFixed(1),
    armed:elevArmed, near:document.getElementById('elevBtn').classList.contains('near'),
    sheetOn:document.getElementById('sheetPanel').classList.contains('on') });

  /* 在线心跳 */
  function startPresence(zone){
    H.zone = zone;
    clearInterval(H.timer);
    let lastIdle = 0, lastSent = 0, lastKey = '', seqNo = 0;
    const tick = async ()=>{
      if(document.hidden) return;   // 第 65 版：切后台不发心跳，回来立刻补一次
      /* 在房间 / 阳台 / 后院时没人看你走位，心跳降到 3 秒一次，省流量也更顺 */
      const onWalkMap = hall.classList.contains('on') || floorS.classList.contains('on');
      const nowT0 = Date.now();
      if(!onWalkMap){
        if(nowT0 - lastIdle < 3000) return;
        lastIdle = nowT0;
      }
      try{
        /* 第 65 版：走廊里用「第几扇门 + 站在多深」当坐标，别人才能在你屏幕上走到正确位置 */
        const onFloor = String(H.zone).indexOf('floor') === 0;
        const px = onFloor ? Math.round(Math.max(0, Math.min(15, F.x)) / 15 * 1000) : Math.round(H.x);
        const py = onFloor ? Math.round(Math.max(0, Math.min(1, F.y)) * 1000) : Math.round(H.y);
        /* 第 66 版：走动时 350ms 一包，静止时退回 1.2s（setInterval 本身 350ms 触发，这里节流） */
        const posKey = (onWalkMap ? (H.zone + '|' + px + '|' + py + '|' + (H.walking ? 1 : 0)) : '');
        if(onWalkMap && nowT0 - lastSent < 350) return;   // 第 66 版：大堂/走廊 350ms 一包，别人位置才能连续
        lastKey = posKey; lastSent = nowT0;
        const mySeq = ++seqNo;
        const d = await api('POST','/presence', {
          zone: H.zone, x: px, y: py,
          facing: H.facing, walking: H.walking, roomNo: H.roomNo,
          /* 外观一起带上：别人换装后自己这边能立刻看到 */
          /* 只发服务端已经确认的外观，避免本地默认时装把别人刚换的衣服盖回去 */
          avatar: state.avatar || null
        });
        /* 第 66 版：350ms 高频心跳下请求可能乱序返回，只认最新那次，避免旧位置把别人拉回去 */
        if(mySeq !== seqNo) return;
        if(d.kicked){
          clearInterval(H.timer); H.timer = null;
          api('POST','/kick/clear',{}).catch(()=>{});
          TOKEN=''; try{ localStorage.removeItem('lingxi_token'); }catch(_){}
          state.hasChar = false; H.others = {};
          document.querySelectorAll('.screen').forEach(x=>x.classList.remove('on'));
          const gEl = document.getElementById('gate');
          if(gEl){ gEl.classList.add('on'); gEl.style.display = ''; }
          openSheet('#sheetAcct', true);
          $('#acTip').textContent = '你已被请下线，重新登录后可继续';
          toast('已被请下线');
          return;
        }
        const map = {}; (d.players||[]).forEach(p=>{ if(p.uid !== state.uid) map[p.uid]=p; });  // 别把自己也画成幽灵
        // 第 66 版：把每个位置包压进快照缓冲区，交由 posLoop 按 now-100ms 插值渲染
        // 注意：已有缓冲的玩家，H.others 里只更新元数据（昵称/外观），位置交给插值，别被回包拉回去
        Object.keys(map).forEach(uid=>{
          const p = map[uid];
          POSBUF.push(uid, p);
          const old = H.others && H.others[uid];
          if(old && POSBUF.has(uid)){ p.x = old.x; p.y = old.y; p.walking = old.walking; p.facing = old.facing; }
        });
        H.others = map;
        if(hall.classList.contains('on')) renderOthers();
        else if(floorS.classList.contains('on')) renderFloorOthers();
      }catch(e){}
    };
    window.__presenceNow = tick;
    tick();
    H.timer = setInterval(tick, 350);
  }

  /* 消息栏 */
  const msgs = [];
  function pushMsg(ch, text){
    // 系统提示统一进「系统」聊天频道，不再单独飘在底部条
    if(ch === '系统'){
      if(typeof window.__chatSysNote === 'function') window.__chatSysNote(text);
      return;
    }
    const last = msgs[msgs.length-1];
    if(last && last.text === text && last.ch === ch) return;
    msgs.push({ch, text}); while(msgs.length > 3) msgs.shift();
    const _mb = $('#msgBox');
    if(_mb) _mb.innerHTML = msgs.map(m=>`<div class="ln"><b style="color:#FFD98A">[${m.ch}]</b> ${String(m.text).replace(/[<>&]/g,'')}</div>`).join('');
  }
  window.__pushMsg = pushMsg;
  window.__showHall = ()=>showHall(false);
  window.__openFloor = (f, di)=>openFloor(f, di);

  /* ================= 楼层 ================= */
  const F = { floor:1, x:0, y:0.55, step:0, doorH:0 };
  const C5 = [0.575, 1.575, 2.450, 3.400, 4.390];
  const doorPos = i => i;   // 走廊图：一张图一扇门
  const roomNoOf = (fl, i) => String(fl*100 + i + 1);

  function layoutFloor(){
    const vw = window.innerWidth, vh = window.innerHeight;
    // 走廊图 2048×1152：图中门高占 63.8%（y 0.195→0.833）
    // 门要缩到角色的 1.5 倍 = 160*1.5 = 240px → 整图高 = 240/0.638 ≈ 376
    F.personH = 160;
    // 门墙(图中 y 0→0.833) 与 地面 的高度比 = 1:1
    // 墙高 = 0.833*tileH，地面高 = (vh-bgTop) - 0.833*tileH，两者相等 → tileH = (vh-bgTop)/1.666
    F.tileH = Math.round((vh - Math.round(vh*0.02)) / (2 * 0.833));
    F.tileW = Math.round(F.tileH * 2048/1152);
    F.step = F.tileW;
    F.doorH = F.tileH;
    F.bgTop = Math.round(vh * 0.02);                 // 门和墙整体上移：顶部只留一点点空
    F.bgBottom = vh - F.bgTop - F.tileH;             // 图底距屏底
    F.footTop = F.bgTop + F.tileH*0.833 + 46;        // 地板线往下 22px 起可以站人
    F.footBot = vh - 34;                             // 最靠下（最近）
    const bg = $('#floorBg');
    bg.style.width = `${Math.round(F.tileW*15)}px`;  // 15 扇门 = 15 张走廊图平铺
    bg.style.height = `${F.tileH}px`;
    bg.style.bottom = `${F.bgBottom}px`;
    bg.style.backgroundSize = `${F.tileW}px 100%`;   // 屏宽被吃掉后整数 tile 宽，平铺边界落在整像素，消除竖向接缝
    bg.style.backgroundPositionY = '0%';
    const fill = $('#floorFill');
    fill.style.top = 'auto';
    fill.style.bottom = '0px';
    fill.style.height = `${Math.max(0, vh - F.bgTop - F.tileH + 3)}px`;
    fill.style.setProperty('--ftile', F.tileW + 'px');
    $('#floorStrip').style.bottom = `${F.bgBottom}px`;
    const me = $('#floorMe');
    me.style.width = '116px';
    me.style.height = '190px';
    // 门热区宽度：门在图里占 19.8% 宽 → 132px，热区放大到 1.45 倍方便点
    F.doorW = Math.round(F.tileW * 0.198 * 1.45);
  }

  function buildFloor(fl){
    layoutFloor();
    let html = '';
    for(let i=0;i<15;i++){
      const w = F.doorW || Math.round(F.step*0.29);
      const left = Math.round(doorPos(i)*F.step + F.step*0.504 - w/2);
      html += `<div class="door" data-i="${i}" style="left:${left}px;width:${w}px;height:${Math.round(F.doorH)}px;bottom:0">
        <span class="no">${roomNoOf(fl,i)}</span>
        <i class="doorHit"></i>
        <i class="slot sBoard"></i><i class="slot sDoor"></i>
        <i class="slot sWallL"></i><i class="slot sWallR"></i>
        <i class="slot sFloor sFloor1"></i><i class="slot sFloor sFloor2"></i><i class="slot sFloor sFloor3"></i></div>`;
    }
    const strip = $('#floorStrip');
    strip.innerHTML = html;
    strip.style.width = (15*F.step) + 'px';
    strip.style.height = Math.round(F.doorH) + 'px';
    strip.querySelectorAll('.door').forEach(d=> d.onclick = ()=>{
      if(decoMode){ toastOr('点黄色虚框选装饰位置'); return; }   // 装饰中别弹「回家/装饰门口」
      openDoor(+d.dataset.i);
    });
    paintDeco();
  }

  function openFloor(fl, doorIdx){
    F.floor = fl;
    // doorIdx：从房间出门时，回到自己房门那一扇，而不是永远站第一扇门
    const di = (doorIdx === undefined || doorIdx === null) ? 0 : Math.max(0, Math.min(14, doorIdx|0));
    F.x = doorPos(di); F.doorAt = di; F.y = 0.3;
    F.rooms = null;
    $$('.screen').forEach(s=>s.classList.remove('on'));
    buildFloor(fl);
    api('GET','/rooms?floor='+fl).then(d=>{
      if(F.floor !== fl) return;
      const m = {}; (d.rooms||[]).forEach(r=>{ m[r.no] = r; });
      F.rooms = m;
    }).catch(()=>{});
    hall.classList.remove('on'); floorS.classList.add('on');
    syncJoy();
    setBodyAvatar($('#floorMe'), Object.assign({}, state.avatar||{}, AV), 0);
    H.zone = 'floor'+fl;
    startPresence(H.zone);
    paintFloor();
    window.__floorNo = fl;
    if(typeof paintHud === 'function') paintHud('floor');
    syncSelfLayers();
    pushMsg('系统', `来到 ${fl} 楼，走走看，点门就能敲门`);
  }

  /* ---------- 门口装饰：自己的门出现待选框 ---------- */
  let decoMode = false;
  function myDoorIdx(){
    const rn = state.user.room; if(!rn) return -1;
    for(let i=0;i<15;i++){ if(roomNoOf(F.floor, i) === rn) return i; }
    return -1;
  }
  function paintDeco(){
    const idx = decoMode ? myDoorIdx() : -1;
    $$('#floorStrip .door').forEach(d=> d.classList.toggle('decoMine', +d.dataset.i === idx));
    $('#floor').classList.toggle('deco', !!decoMode);
  }
  /* 门口装饰品：目前还没有上线的，占位卡显示「暂无」；以后往这个数组里加就行 */
  const DECO_ITEMS = [];
  function renderDecoList(){
    const box = document.getElementById('decoList');
    if(!box) return;
    if(!DECO_ITEMS.length){
      box.innerHTML = `<div class="decoCard empty"><div class="ic">🪧</div><div class="nm">装饰品<br>制作中</div></div>`;
      return;
    }
    box.innerHTML = DECO_ITEMS.map((it,i)=>`<div class="decoCard" data-d="${i}">
      <div class="ic">${it.ic || '🎏'}</div><div class="nm">${it.n}</div></div>`).join('');
    box.querySelectorAll('.decoCard').forEach(el=> el.onclick = ()=>{
      toastOr('装饰品还没做出来，下一版就能摆上去');
    });
  }
  document.getElementById('decoDone').addEventListener('click', ()=> setDecoMode(false));

  function setDecoMode(on){
    if(on){
      if(myDoorIdx() < 0){ toastOr('先走到自己住的那一层，才能装饰自家门口'); return; }
    }
    decoMode = !!on;
    paintDeco();
    renderDecoList();
    const jy = document.getElementById('joy');
    if(jy) jy.style.display = on ? 'none' : 'block';   // 装饰时收起摇杆，底部整条留给装饰卡
    const cb = document.getElementById('chatBar');
    if(cb) cb.style.display = on ? 'none' : '';   // 顺手收起底部聊天条，避免叠在卡片下
    if(on) toastOr('点虚框选装饰位 · 灯笼、门牌、花架即将上线');
  }
  window.__setDeco = setDecoMode;
  window.__decoOn = ()=>decoMode;

  function nearestDoor(){
    let best = 0, bd = 1e9;
    for(let i=0;i<15;i++){ const d = Math.abs(doorPos(i)-F.x); if(d<bd){ bd = d; best = i; } }
    return best;
  }

  function paintFloor(){
    const vw = window.innerWidth, vh = window.innerHeight;
    const ox = Math.round(vw/2 - (F.x*F.step + F.step*0.504));   // 让门/白牌落在屏幕中线
    $('#floorStrip').style.transform = `translateX(${ox}px)`;
    $('#floorBg').style.backgroundPositionX = ox + 'px';
    $('#floorBg').style.backgroundPositionY = '0%';
    $('#floorFill').style.setProperty('--fox', ox + 'px');
    const footY = Math.round((F.footTop||vh*0.4) + ((F.footBot||vh-40) - (F.footTop||vh*0.4)) * F.y);
    const me = $('#floorMe');
    const hsF = bodyHScale(AV);                       // 身高归一化：换时装也不变高矮
    me.style.width = Math.round(116*hsF) + 'px';
    me.style.height = Math.round(190*hsF) + 'px';
    const bob = H.walking ? Math.sin(flyT/130) : 0;
    jumpBoost *= Math.max(0, 1 - (1000/60)/500);
    if(jumpBoost < 0.2) jumpBoost = 0;
    const lift = H.walking ? (flyH + jumpBoost + bob*3.6) : 0;
    me.style.bottom = (vh - footY + lift) + 'px';
    const fsc = 0.88 + 0.12 * Math.max(0, Math.min(1, F.y));
    me.style.setProperty('--sc', fsc.toFixed(3));
    me.style.setProperty('--fx', H.facing < 0 ? -1 : 1);
    me.style.setProperty('--sy', (1 + (H.walking ? bob*0.032 : 0)).toFixed(3));
    me.style.setProperty('--flyh', lift.toFixed(1) + 'px');
    { // 楼层同理：剑顶贴脚底，阴影在剑下面
      const nhF = 190 * bodyHScale(AV);
      const footH = Math.max(0, 1 - nodeFootRatio(me, AV)) * nhF;
      const swdH = 0.168 * (116 * hsF * 0.66);
      const swdY = Math.max(0, footH - swdH);
      me.style.setProperty('--swoff', swdY.toFixed(1) + 'px');
      const shbF = H.walking ? Math.max(0, swdY - 9) : Math.max(0, footH - 5);
      me.style.setProperty('--shtb', shbF.toFixed(1) + 'px');
    }
    me.classList.toggle('fly', !!H.walking);
    me.style.zIndex = Math.round(footY);
    me.classList.remove('walk');   // 走廊也保持站立，不迈步
    const fw = Math.round(F.personH * 0.7233 * hsF);
    walkTick(me, false, fw);   // 御剑：楼梯走廊也用站立帧
    const near = nearestDoor();
    $$('#floorStrip .door').forEach(d=> d.classList.toggle('near', +d.dataset.i === near));
    $('#floorLoc').textContent = `${F.floor}F · ${roomNoOf(F.floor, near)}`;
  }

  /* ---------- 第 65 版：走廊里的其他玩家（踩着飞剑、实时位置） ---------- */
  function renderFloorOthers(){
    if(!floorS.classList.contains('on')) return;
    const vw = window.innerWidth, vh = window.innerHeight;
    const ox = Math.round(vw/2 - (F.x*F.step + F.step*0.504));
    const footTop = F.footTop || vh*0.4, footBot = F.footBot || (vh-40);
    const seen = new Set();
    const meAv = state.avatar || {};
    Object.values(H.others || {}).forEach(p=>{
      if(!p) return;
      seen.add(p.uid);
      let el = document.querySelector(`#floor > .pNode[data-uid="${p.uid}"]`);
      if(!el){
        el = document.createElement('div');
        el.className = 'pNode';
        el.dataset.uid = p.uid;
        el.innerHTML = '<div class="pbody"><canvas></canvas></div><img class="swd" alt=""><div class="tag"></div>';
        const sw = (window.LINGXI_SWORDS || [])[0];
        if(sw && sw.src) el.querySelector('.swd').src = sw.src;
        document.getElementById('floor').appendChild(el);
        el.__body = el.querySelector('.pbody');
        el.__tag = el.querySelector('.tag');
      }
      const gx = Math.max(0, Math.min(15, (+p.x || 0)/1000*15));
      const gy = Math.max(0, Math.min(1, (+p.y || 0)/1000));
      const px = ox + gx*F.step + F.step*0.504;
      const footY = Math.round(footTop + (footBot - footTop)*gy);
      el.style.transition = POSBUF.has(p.uid) ? 'none'
        : (p.walking ? 'left 1s linear, top .9s linear' : 'left .5s ease-out, top .4s ease-out');
      el.style.left = px + 'px';
      el.style.top = footY + 'px';
      el.__px = px; el.__py = footY;
      el.style.zIndex = Math.round(footY);
      const av = Object.assign({hair:1, face:1, color:'natural', topStyle:0, bottomStyle:0, shoeStyle:0}, p.avatar || {});
      const body = el.__body || (el.__body = el.querySelector('.pbody'));
      const k2 = avKey(av);
      if(body.dataset.src !== k2){ body.dataset.src = k2; setBodyAvatar(body, av, body.__f|0); }
      const fsc = 0.88 + 0.12*gy;
      const hs = bodyHScale(av);
      const bw = Math.round(116*hs*fsc), bh = Math.round(190*hs*fsc);
      if(el.__sz !== bw + 'x' + bh){
        el.__sz = bw + 'x' + bh;
        el.style.width = bw + 'px';
        body.style.width = bw + 'px'; body.style.height = bh + 'px';
      }
      const fx2 = p.facing < 0 ? -1 : 1;
      if(el.__fx !== fx2){ el.__fx = fx2; body.style.setProperty('--fx', fx2); el.style.setProperty('--fx', fx2); }
      (el.__tag || (el.__tag = el.querySelector('.tag'))).textContent = p.nickname || '住户';
      el.classList.remove('walk');
      el.classList.toggle('fly', !!p.walking);
      walkTick(body, false, bw);
      {
        const footH = Math.max(0, 1 - footRatio(av)) * bh;
        const swdH = 0.168 * (bw * 0.70);
        el.style.setProperty('--swoff', Math.max(0, footH - swdH + 20).toFixed(1) + 'px');
        el.style.setProperty('--shb', Math.max(0, footH - swdH + 11).toFixed(1) + 'px');
      }
      const fh = p.walking ? '24px' : '0px';
      if(el.__flyh !== fh){ el.__flyh = fh; el.style.setProperty('--flyh', fh); }
    });
    document.querySelectorAll('#floor > .pNode').forEach(el=>{ if(!seen.has(el.dataset.uid)) el.remove(); });
  }
  window.__repaintFloorOthers = ()=>{ try{ renderFloorOthers(); }catch(e){} };

  /* ===== 第 66 版：位置插值渲染循环（约 30fps） ===== */
  let posLastPaint = 0, posLastForce = 0;
  const POS_SM = new Map();   // uid -> {x,y} 屏幕上的平滑位置（朝缓冲区目标缓动）
  function posLoop(ts){
    requestAnimationFrame(posLoop);
    if(document.hidden) return;
    const hallOn = hall.classList.contains('on');
    const floorOn = floorS.classList.contains('on');
    if(!hallOn && !floorOn){ POSBUF.prune(null); return; }
    if(ts - posLastPaint < 33) return;
    posLastPaint = ts;
    const now = performance.now();
    const alive = new Set(Object.keys(H.others || {}));
    let moved = false;
    alive.forEach(uid=>{
      const base = H.others[uid]; if(!base) return;
      const sa = POSBUF.sample(uid, now);
      if(!sa) return;
      let st = POS_SM.get(uid);
      if(!st){ st = { x:+sa.x || 0, y:+sa.y || 0 }; POS_SM.set(uid, st); }
      const dx = (+sa.x || 0) - st.x, dy = (+sa.y || 0) - st.y;
      const far = Math.abs(dx) + Math.abs(dy) > 220;   // 传送/换房间才直接落位，正常跑动都用缓动追
      const k = 0.5;
      st.x = far ? (+sa.x || 0) : st.x + dx * k;
      st.y = far ? (+sa.y || 0) : st.y + dy * k;
      if(Math.abs(st.x - (+base.x || 0)) > 0.25 || Math.abs(st.y - (+base.y || 0)) > 0.25) moved = true;
      base.x = st.x; base.y = st.y;
      if(!!base.walking !== !!sa.walking) moved = true;
      base.walking = !!sa.walking;
      if(sa.facing) base.facing = sa.facing;
    });
    for(const uid of Array.from(POS_SM.keys())) if(!alive.has(uid)) POS_SM.delete(uid);
    POSBUF.prune(alive);
    if(moved || now - posLastForce > 400){
      posLastForce = now;
      try{ hallOn ? renderOthers() : renderFloorOthers(); }catch(e){}
    }
  }
  requestAnimationFrame(posLoop);
  window.__posLoop = ()=>posLoop(performance.now());

  /* 走廊：走到自家门口自动弹「回家 / 装饰门口」（走开再回来会再弹一次） */
  let doorAutoArmed = false;
  function doorProximity(){
    const idx = myDoorIdx();
    if(idx < 0){ doorAutoArmed = false; return; }
    // 触发区 = 装饰界面「地面中间那个黄色待选框」的实际范围（.door .slot.sFloor2: left28% w44% h10.5% top86.6%）
    const px = Math.abs(doorPos(idx) - F.x) * (F.step || 940);
    const sheetOn = $('#sheetDoor').classList.contains('on');
    if(px > 260 || sheetOn){ doorAutoArmed = true; return; }     // 走开一屏外才重新武装
    const doorEl = document.querySelectorAll('#floorStrip .door')[idx];
    const meEl = $('#floorMe');
    let inBox = false;
    if(doorEl && meEl){
      const dr = doorEl.getBoundingClientRect(), mr = meEl.getBoundingClientRect();
      const bw = dr.width * 0.44, bh = dr.height * 0.105;       // 与 sFloor2 同尺寸
      const bx = dr.left + dr.width * 0.50;                      // 框中心
      const by = dr.top + dr.height * 0.866;
      const footY = mr.bottom - (1 - footRatio(AV)) * mr.height; // 角色脚底屏幕 y
      const meCX = mr.left + mr.width/2;
      inBox = Math.abs(meCX - bx) < bw/2 && footY > by - bh*0.6 && footY < by + bh*1.4;
    }
    if(doorAutoArmed && inBox && !decoMode){
      doorAutoArmed = false;
      openDoor(idx);
    }
  }

  function floorStep(dt){
    const vx = Math.abs(jx) > 0.1 ? jx : 0;
    const vy = Math.abs(jy) > 0.1 ? jy : 0;
    if(vx || vy){
      F.x += vx * dt * 0.0008;
      F.y = Math.max(0, Math.min(1, F.y + vy * dt * 0.0009));
      if(F.x < -0.15) F.x += 15;
      if(F.x > 14.9) F.x -= 15;
      if(Math.abs(vx) > 0.15) H.facing = vx > 0 ? 1 : -1;
      if(!H.walking) jumpBoost = 15;
      H.walking = true;
      flyTarget = 26;
      flyH += (flyTarget - flyH) * Math.min(1, dt/480);   // 缓出上浮，看得见跳上剑
      const near = nearestDoor();
      H.roomNo = roomNoOf(F.floor, near);
      paintFloor();
      doorProximity();
    }else{
      if(H.walking || flyH > 0.4){
        H.walking = false;
        flyTarget = 0;
        flyH += (flyTarget - flyH) * Math.min(1, dt/260);   // 缓动落地
        if(flyH < 0.6) flyH = 0;
        walkTick($('#floorMe'), false, Math.round(F.personH * 0.7233));
        paintFloor();
      }
    }
  }

  $('#floorBack').addEventListener('click', ()=>{ floorS.classList.remove('on'); showHall(false); });
  window.addEventListener('resize', ()=>{ if(floorS.classList.contains('on')){ buildFloor(F.floor); paintFloor(); } });

  /* 通用的「这扇门能做什么」：回家 / 串门 / 装饰门口 / 加好友 */
  function roomActions(no){
    const mine = state.user.room === no || myRoomId() === no;
    $('#sheetDoor').innerHTML = `
      <h3>${no}</h3>
      <div class="sub">${mine ? '这是你自己的家' : '站在门口，可以进去看看，也能加个好友'}</div>
      <button class="gxBtn" id="raGo">${mine ? '🏠 回家' : '🚪 敲门进入'}</button>
      ${mine ? '<button class="gxBtn ghost" id="raDeco">🎏 装饰门口</button>' : '<button class="gxBtn ghost" id="raFrd">➕ 加好友</button>'}
      <button class="gxBtn ghost" id="raClose">再看看</button>`;
    openSheet('#sheetDoor');
    $('#raClose').onclick = ()=>closeSheet();
    $('#raGo').onclick = ()=>{
      closeSheet(true);
      floorS.classList.remove('on');
      if(mine){ show('room'); return; }
      hall.classList.add('on'); syncJoy();
      if(typeof onlineVisitRoom === 'function') onlineVisitRoom(no);
    };
    const deco = $('#raDeco');
    if(deco) deco.onclick = ()=>{ closeSheet(true); setDecoMode(!decoMode); };
    const fr = $('#raFrd');
    if(fr) fr.onclick = async ()=>{
      try{
        if(typeof onlineReqFriend === 'function'){
          await onlineReqFriend(no);
          pushMsg('好友', `已向 ${no} 发出好友申请`);
        }
      }catch(e){ pushMsg('好友', e.message || '申请失败'); }
      closeSheet();
    };
  }

  async function openDoor(idx){
    const no = roomNoOf(F.floor, idx);
    if(!F.rooms){
      try{
        const d = await api('GET','/rooms?floor='+F.floor);
        const m = {}; (d.rooms||[]).forEach(r=>{ m[r.no] = r; });
        F.rooms = m;
      }catch(e){}
    }
    if(F.rooms && !F.rooms[no]){ toastOr(no + ' 还是空房，暂时没人住'); return; }
    roomActions(no);
  }

  /* 地图：全部房间一览（可串门 / 加好友） */
  window.__openMapPanel = (f,v)=>openMapPanel(f,v);
  async function openMapPanel(startFloor, visitMode){
    let fl = startFloor || (state.user.room ? Math.floor(Number(state.user.room)/100) : 1);
    const body = panel(visitMode ? '串门 · 公寓地图' : '公寓地图 · 房间一览',
      `<div class="flTabs" id="mapTabs"></div>
       <button class="mapGo" id="mapGoFloor">🚪 进入 6 楼走廊</button>
       <div class="mapGrid" id="mapGrid"><div class="sub">正在读取…</div></div>`,
      '点空房能搬过去住，点开着合住的单人房能申请合住，点有人的房能去串门');
    const tabs = body.querySelector('#mapTabs');
    const grid = body.querySelector('#mapGrid');
    const paintTabs = ()=> tabs.innerHTML = [6,5,4,3,2,1].map(f=>
      `<button data-f="${f}" class="${f===fl?'on':''}">${f}F</button>`).join('');
    const goBtn = body.querySelector('#mapGoFloor');
    const syncGo = ()=>{ if(goBtn) goBtn.textContent = `🚪 进入 ${fl} 楼走廊`; };
    if(goBtn) goBtn.onclick = ()=>{ closeSheet(true); openFloor(fl); };
    async function load(f){
      fl = f; syncGo(); grid.innerHTML = '<div class="sub">正在读取…</div>';
      let rooms = [];
      try{ const d = await api('GET','/rooms?floor='+f); rooms = d.rooms||[]; }
      catch(e){ grid.innerHTML = '<div class="sub">没连上，换个楼层或稍后再试</div>'; return; }
      const map = {}; rooms.forEach(r=>map[r.no]=r);
      let html = '';
      for(let i=1;i<=15;i++){
        const no = String(f*100+i), info = map[no];
        const mine = state.user.room === no || (info && (info.uids||[]).includes(state.uid));
        if(!info) html += `<div class="mCell empty" data-no="${no}"><b>${no}</b><i>空房</i></div>`;
        else {
          const one = (info.members||[]).length === 1;
          const open = one && info.shareOpen;
          html += `<div class="mCell${mine?' mine':''}" data-no="${no}"><b>${no}</b><i>${mine?'🏠 家':(open?'可合住':((info.members||[])[0]||'有人'))}</i></div>`;
        }
      }
      grid.innerHTML = html;
      grid.querySelectorAll('.mCell').forEach(el=>{
        el.onclick = ()=>{
          const no = el.dataset.no, info = map[no];
          const mine = state.user.room === no;
          if(!info){
            if(mine) { closeSheet(true); enterRoom(); return; }
            if(state.user.room) { closeSheet(true); openMapMove(no); return; }
            closeSheet(true); openMoveIn(no); return;
          }
          if(mine){ closeSheet(true); visiting = null; enterRoom(); return; }
          const open = (info.members || []).length < 2 && info.shareOpen;
          if(open && state.user.room){
            closeSheet(true);
            openVisit(no, {roomName: info.name, mates: info.members || [], uids: info.uids || [], shareOpen: true});
            return;
          }
          closeSheet(true);
          openVisit(no, {roomName: info.name, mates: info.members || [], uids: info.uids || [], shareOpen: !!info.shareOpen});
        };
      });
    }
    paintTabs();
    tabs.querySelectorAll('button').forEach(b=> b.onclick = ()=>{
      tabs.querySelectorAll('button').forEach(x=>x.classList.toggle('on', x===b));
      load(+b.dataset.f);
    });
    await load(fl);
  }

  /* 地图上点空房 → 确认搬家 */
  function openMapMove(no){
    const body = panel('搬到 ' + no + '？',
      `<div class="sub" style="margin-bottom:10px">你现在住在 ${state.user.room}${state.user.roomName ? '「'+state.user.roomName+'」' : ''}。搬过去以后，花盆会清空，异变记录和排行榜成绩都还在。</div>
       <button class="gxBtn" id="mvYes">🚚 确认搬到 ${no}</button>
       <button class="gxBtn ghost" id="mvNo">再想想</button>`,
      '合住的房间要先退出合住才能单独搬走');
    body.querySelector('#mvNo').onclick = ()=> closeSheet(true);
    body.querySelector('#mvYes').onclick = async ()=>{
      const b = body.querySelector('#mvYes');
      b.disabled = true; b.textContent = '正在搬…';
      try{
        online.busy = true;
        if(state.user.room) await api('POST','/rooms/leave',{});
        const d = await api('POST','/rooms/move-in',{roomNo: no, name: state.user.roomName || undefined});
        applyState(d);
        PLOTS = state.plots; paintAll();
        closeSheet(true);
        show('room');
        toast('已搬到 ' + no + '，新家干净利落 🏠');
      }catch(e){
        toast(e.message || '搬家失败，稍后再试');
        b.disabled = false; b.textContent = '🚚 确认搬到 ' + no;
      }
      online.busy = false;
    };
  }

  /* 电梯 / 楼层选择 */
  function openFloorPicker(){
    let html = '<h3>坐电梯</h3><div class="sub">选一个楼层，去走廊串门</div>';
    for(let f=6; f>=1; f--){
      const cur = (state.user.room && String(state.user.room).startsWith(String(f))) ? ' · 我家在这层' : '';
      html += `<div class="listRow" data-f="${f}" style="cursor:pointer"><b>${f} 楼</b>
        <span>${f===6?'顶楼':f===1?'一楼':''}${cur}</span><em>进入 ›</em></div>`;
    }
    html += '<button class="gxBtn ghost" id="flClose">取消</button>';
    $('#sheetPanel').innerHTML = `<div id="panelBody">${html}</div>`;
    openSheet('#sheetPanel');
    $('#flClose').onclick = ()=>closeSheet();
    $$('#sheetPanel .listRow').forEach(el=>{
      el.onclick = ()=>{ closeSheet(); openFloor(+el.dataset.f); };
    });
  }
  $('#elevBtn').addEventListener('click', openFloorPicker);
  { const fm = document.getElementById('floorMap'); if(fm) fm.addEventListener('click', ()=>openMapPanel(F.floor)); }

  /* 走廊顶部那排小图标：和阳台/大堂同一套面板 */
  $$('#floor .flIcons button').forEach(b=>{
    b.addEventListener('click', ()=>{
      const a = b.dataset.act;
      if(a==='rank'){ if(typeof openRank==='function') openRank(); else openRankPanel(); }
      else if(a==='mail'){ if(typeof openMail==='function') openMail(); else openMailPanel(); }
      else if(a==='friend'){ if(typeof openFriends==='function') openFriends(); else openFriendPanel(); }
      else openProperty();
    });
  });

  /* ================= 面板 ================= */
  function panel(title, html, sub){
    $('#sheetPanel').classList.remove('bagMode');
    $('#sheetPanel').innerHTML = `<div id="panelBody">
      <h3>${title}</h3>${sub?`<div class="sub">${sub}</div>`:''}
      <div id="pMain">${html}</div><button class="gxBtn ghost" id="pClose">关闭</button></div>`;
    openSheet('#sheetPanel');
    $('#pClose').onclick = ()=>closeSheet();
    return $('#panelBody');
  }

  /* 个人资料 */
  function openProfilePanel(){
    const body = panel('个人资料', `
      <div style="display:flex;gap:12px;align-items:center;margin-bottom:10px">
        <div style="width:64px;height:64px;border-radius:50%;overflow:hidden;border:2px solid #E4A93E;flex:none">
          <img src="${avatarUrl()}" style="width:100%;height:100%;object-fit:cover">
        </div>
        <div style="min-width:0">
          <div style="display:flex;align-items:center;gap:5px;font-weight:800;font-size:15px;font-family:inherit;color:#5B3D18">
            <span id="pVipTag" class="vipTag" hidden></span><span>${state.nickname || '住户'}</span>
          </div>
          <div id="pVipBox"></div>
          <div style="font-weight:700;font-size:11px;font-family:inherit;color:#A98C64">ID：${state.uid || '-'}</div>
          <div style="font-weight:700;font-size:11px;font-family:inherit;color:#A98C64">房间：${state.user.room ? state.user.room + '「' + state.user.roomName + '」' : '还没入住'}</div>
        </div>
      </div>`);
    body.querySelector('#pMain').insertAdjacentHTML('beforeend', `
      <input id="pNick" maxlength="10" placeholder="改个名字（2~10 字）" value="">
      <button class="gxBtn" id="pNickGo">保存昵称</button>
      <div class="tipBox">我的 ID：${state.uid || '-'}</div>
      <button class="gxBtn ghost" id="pSet">设置 / 兑换码</button>
      <button class="gxBtn ghost" id="pOut">退出登录</button>`);
    $('#pNickGo').onclick = async ()=>{
      const n = $('#pNick').value.trim();
      if(n.length < 2) return toastOr('名字至少 2 个字');
      try{
        const d = await api('POST','/me/profile',{nickname:n});
        applyState(d);
        try{ localStorage.setItem('lingxi_nick', state.nickname); }catch(e){}
        paintEnterHint(); meNode.querySelector('.tag').textContent = state.nickname;
        toastOr('昵称已更新'); closeSheet(true);
      }catch(e){ toastOr(e.message || '改名失败'); }
    };
    paintVipPanel(true);
    $('#pSet').onclick = ()=>{ $('#setSound').textContent = '音效：' + (state.muted?'关':'开'); openSheet('#sheetSet'); };
    $('#pOut').onclick = ()=>{
      TOKEN=''; try{ localStorage.removeItem('lingxi_token'); localStorage.removeItem('lingxi_nick'); }catch(e){}
      location.reload();
    };
  }

  /* 背包 */
  window.__openBag = (__tab)=>openBag(__tab || 'crop');
  let bagTab = 'crop';
  function bagInfo(kind, k){
    const c = CROPS[k]; if(!c) return;
    const isSeed = kind === 'seed';
    const n = isSeed ? (state.seeds[k] || 0) : ((state.bag || {})[k] || 0);
    const ic = CROP_EMOJI[k] || (isSeed ? '🌱' : '🌾');
    const rows = isSeed
      ? [`成熟要 ${c.total} 秒，收获后能卖 ${c.unit} 灵犀币/个`,
         `种子售价 ${c.seed} 灵犀币/颗 · 现在有 ${n} 颗`,
         `用法：去阳台点空花盆，选这种种子就能种下`]
      : [`成熟要 ${c.total} 秒，一个卖 ${c.unit} 灵犀币`,
         `现在有 ${n} 个 · 还没长成的在阳台花盆里`,
         `用法：点「出售全部普通作物」一键卖，也可以留着等涨价`];
    const box = document.createElement('div');
    box.className = 'bagInfoBox';
    box.innerHTML = `<div class="bagInfoCard">
      <div class="biIc">${ic}</div>
      <b class="biName">${c.name}${isSeed ? '种子' : ''}</b>
      <span class="biTag">${isSeed ? '种子' : '作物'}</span>
      <p class="biDesc">${rows.join('<br>')}</p>
      <button class="biOk" data-close="1">知道了</button>
    </div>`;
    document.body.appendChild(box);
    const shut = ()=>box.remove();
    box.addEventListener('click', e=>{ if(e.target === box) shut(); });
    box.querySelector('[data-close]').onclick = shut;
  }

  function bagCell(cls, ic, name, qty){
    return `<div class="bCell ${cls||''}">
      <div class="bIc">${ic}</div>
      <div class="bName">${name}</div>
      <span class="bQty">${qty}</span>
    </div>`;
  }
  async function openBag(tab){
    bagTab = tab || 'crop';   // 每次从外面打开都回到「作物」栏
    const b = state.bag || {};
    let muts = [];
    if(bagTab === 'crop'){
      try{ const d = await api('GET','/mutations'); muts = d.list || []; }catch(e){}
      muts.sort((x,y)=>y.score-x.score);
    }
    let grid = '';
    if(bagTab === 'item'){
      // 道具栏：化肥 / 水滴 / 装饰还没上线，先给一句提示，避免点开一片空白
      grid = '<div class="bagEmptyTip">还没有道具<br>化肥、水滴、装饰上线后会出现在这里</div>';
    }else if(bagTab === 'seed'){
      grid = CROP_KEYS.map(k=>bagCell('', CROP_EMOJI[k], CROPS[k].name+'种子','×'+(state.seeds[k]||0))
        .replace('class="bCell "', `class="bCell" data-seed="${k}"`)).join('');
    }else{
      grid = CROP_KEYS.map(k=>bagCell('', CROP_EMOJI[k], CROPS[k].name,'×'+(b[k]||0))
        .replace('class="bCell "', `class="bCell" data-crop="${k}"`)).join('');
      grid += muts.map((m,mi)=>{
        /* 第 79 版：背包里的异变作物一次性全部渲染成闪卡，不再等 2.5 秒的补丁 */
        const st = (window.__lxMutStats || ((sc,sr)=>{const q=+sc||0,t=Math.max(1,Math.min(5,+sr||1));
          const b=Math.max(1,Math.min(10,Math.floor(q/100000)+1));const k=(b<=1?1:1+0.5*(b-1))*[0,1,1.15,1.3,1.45,1.6][t];
          return {atk:Math.round((10+q/100)*k),def:Math.round((5+q/200)*k),hp:Math.round((50+q/20)*k)};}))
          (m.score, m.star);
        const spec = window.__lxHasSpecial ? window.__lxHasSpecial(m) : ((+m.score > 700000) && (+m.star >= 5));
        const spName = (window.__lxSpecialNames || {})[m.crop] || '特殊技能';
        const spText = window.__lxSpecialText ? window.__lxSpecialText(m.crop) : '';
        return `<div class="bCell mut cardMut" data-mut="${mi}">
          <div class="mcWrap">
            <div class="mcTop">
              <img class="mcIcon" src="${(window.__lxIcons||{})[m.crop]||''}" alt="">
              <div class="mcNm">${(window.__lxMutNames||{})[m.crop]||''}<br><span class="mcStar">${'★'.repeat(Math.max(1, Math.min(5, +m.star || 1)))}</span></div>
            </div>
            <div class="mcSc">${fmt(m.score)}</div>
            <div class="mcAttrs"><span>⚔${fmt(st.atk)}</span><span>🛡${fmt(st.def)}</span><span>❤${fmt(st.hp)}</span></div>
            <div class="mcSkill">✦ ${escapeHtml(skillSummary(m.crop, +m.star, spec))}</div>
          </div>
        </div>`;
      }).join('');
    }
    const sellBar = bagTab === 'crop'
      ? `<div class="bagFootRow">
           <button class="gxBtn bSell" id="bagSell">🧺 出售普通作物</button>
           <button class="gxBtn bFuse" id="bagFuse">✨ 星级合成</button>
           <button class="gxBtn bSellMut" id="bagSellMut">💠 出售异变作物</button>
         </div>` : '';
    $('#sheetPanel').innerHTML = `<div class="bagDark">
      <div class="bagHead2">
        <b class="bagTitle">背包</b>
        <span class="coinPill"><img class="coinIco" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAGAAAABYCAYAAAAKsfL4AAA2AklEQVR42u29d5Rc13Xm+zvhhoqdI7objQYaGSAiAWYSIqhMW5ZEOYxtzbLlGTm+sexxeGOBGM3ye2/ske2x/cZBHgd5HCRZpiSKks2cAYLIuQF0o3NOleuGc94f1ZA4smcUDFLSejxr3VW9uladuvfs8O397X1OwZvjzfH/5yG+m2/eWitWnsEKIeyb4nxzfNNDfTff/EPvuWfrwfvu2pfys9HQyMjim+J8g9yOEIIdm/r6H/3M7z135fSX4z/6rx/7Y0AKIb7r3Kr8DsCgb27BHn5YWGvp7G5d29XVvq2rs1m6nki8VkZvgvA3oskglJTWGPMa7UaA5esAqgDY2NPc/mMf/oEPpxPJ3udeOv43f/PpJx9bsZA33cT/auFWopYb0QuA2tjT03HPPZvTr/nf151nxdXofXv63v7ud+77MLDpa+b9rhn6DfTbVgjxlb99WP3rv/4rP6Vcb/OLLx37XSHEP2Sa2LBn+770pUsjFycnJ0v/q3mstc0//zMf+uCB++74gea25u73vm/o2Mf+02/8mhDixA2M+G5xRW8EBgghhN2zbduGH/mRDzwghLBvP7j/js99/i8/+dYH3vKL5eLy0ujItYaPHf7ww4/87V89fuDAXR+cnJx05dcA6o3F39DXte0Tf/xbv/+hD/3o/1Ofrdu1ML/Ycs/d97zjv/7Oxz/x7oP3HRBCWCml/W4BY/1GaP5P/uQP33nPbXf96vnzF8/+qx/4nsyHf+KDv7K+f83uLz/22LnBaxcqv/CRn/g/Nm/esu/chYHnzp449xfAUmyMWMECYW0NFw7ctfvWn/3pHzu0f99t71hcXObIS0fs6NgEpUJkbrvjzp0/8+/+3e/UNbf82l/+9aceFUJEpjbHdx0w37TFt9aK5ubmjheeeeT5Yy8+Nv6LP/cjv3filS+OlnIX7RNf+qPpX/7I+1748uf/2+TolefsI5/+w+dd2LDyaQFIa61Qqpaq7L6l/9Z/+OJfvlyYv2wXJs7Ep49+yTz66U/YP/itw/bzn/lz++IzX4qHBs7ZV4+8MP1Lv/ALvww0AkgpOXTokPxOtQjxusxpwa5EM//p8M/+9Ae+/33/+fzpU6NuQrtve/vB3ssDF6rPPffsVFdHl9e/fmv7ieNnH/8/D/3mLw8NTZ+I41gqpcxroqPs97//4AM/9ZM/8dE7btuzLQpjW8iXRBBUCcOYyclJgsjS2NhBUI1Ntq5FhlHM8y++8Le/+Vsf/51Lly69fEMQcRy/lrr4jrCM18MFWQQIBE1NTZl3f89bf6RQnLXlcNHbvvvWtmJ52U5Mjou+desad+3akz565PSlP//zv/6ta9cmT6wAhgGy+3dvW/eu9zyw/7Z9+97R3ta8v6uruSmMKrZSqoo4DMAakimPuroM166NUpdtpaN9lYxiYa2t8Ja33PeBTZs37jh5+swjn/vi577w+JcePyeEWL6x6DcCgm+3EG66AO65555mJ11peOKLR6++5a3bd3b1NN8yPnZNbN7c17qqo82/cvU6iUTa6d+w2UH4Ymhk6uL43KL9sR976N3d3WvbW5vrWzpWtW1bu7Z3/6rOtp7GxjqJCZifm7W5xXmxtLiM4zi0t3eQStchlYvBBSsol4pExgqUxfN8tu/YvGHTlg2/dO99t//Q9Z/68IvT09Nnrw5dvfipv37kzLVr14aEEPG3GyfEzfT5Qgj7cz/3wQ9IHff81n/55B/8/u9+5Bf/9Y+999dMXEJLj2oZLg9cp7NnNS1tXYyMTEcXL129YGJR6uvtXZvNppuamxtkKpWprYcNiapVk88vipnpSTE7M0U6mWb16tVkG5qROkkcGrR0iKKIxaVlrl27RrlaoqGxkabGdtPc0iwS6UYBEhvnGR+fKA0MXDrz2GOPfeK//NYnHgMmv53WcLMsQKyEfnLL5jX3VCuFYQd61/e13+fICihrhYlFxVh6ulZTV9+CCSGTbVD7bt2/PZlIkk4lgdjGRAaq1hgrbWxFqVSR+VwRrKW9rY2WphbqmpuxQoIJEVJgCdG+g+NLhDA4jiK/uIiIrUz5CkfFVmtprEB09bQku3pa92/a0Lf9bW+//0e/9OUnPv3xj3/ib4DZG/jw9XiomykofZO0HyEE3/u9extaW5LbTx8/P/Gxh9/9vvUbmncaU7AghJKSdCZLJpMhNIIoNtTXNQiERgiswWKiGGtDGVtDFIQsLS0zOz1DFFUpFZbJ55bRWxSZ+gRSK6IwQGmNkD4QUy7lOXniBOOjE/T29tDQkCaXn2bt2j5R15BVXsJHRtrGVtLe2ZJsaW28a9vWzXtv3bN7/3/46Ec/eu3a3DXz1fD3n0to7Hc0BuzbtyvT1uh179/b+77O7sbWtlYvVS4vWT9Rh3JcokCSX84RWkki1VDz2+UKkYmEiQKMCdHCEocB5WqFSrlCGFYo5HOcOnmSsZFhGuuzdLbWga0gbIxwNCEeyBSYKhOTozzz3HPcHt3KXXfdinYMpcoi0UIRP5lCSUdUqzFjY+MUl0u2f0O//653HPzBark0+6M/9pFfBcr/jJu2P/XjH1hPHBz8/T/9+78F5l773neMAFRUVpmETW7bsLnH9QVRVLEpPy2UToBIEFRjhoaGae3oJpXRDA5ep1SuUtfYgLSW+Zkpzp87zfD1QYSC1au7WdXRxsTYGK++epxKscS1K1foX92Ip6toIoyAyEmBrmN6Ypy5uQmqUYGl/CyVcoGlBcPFi+dYXF6gVC1Tn21l8+YdLM0tMXDpsnjx+efMnXfdIdb19f7g977j3qeFEJ+7gWcAn/rUp+RDDz0U79mzsW/njq2/195Vt/bXPvZn/5e1dg4eFkIc/he5pJsqgKGBy644sCmKQ0lghU1kskI4HkK5REHI1WvXWc4X6e7r5/rwCGNjM7S2d6Kky5XLl3js0Ud5/rmnmB4fJTIhvWu6uP8t97J182a2b7mFZ55+ipeef5GOJpeNa1ehZYDFYFWJXGWBp554kkuXTrF9x3ruu/8u4jDk2eeeY3h4lMnpCeYW5kklG1m39iz33f0Wtm7dw+TkiHzu6edYs6av+dZdO97+yGPP/IOUsvK1z1YuLUc9PU08cP+dHzx/5epLQojP3Az6+2YKQNal1fZU0mk0QdU6WguBQaxY6WJunvnlWXp61jG/MMvg0Dgdq9aglOTZJ5/gs5/9LKdPnWRhcYFU0mfjpq3cecc+Nm/uR0vBzu3bSPkuzz37D3zms1/g4H23sbqrHceRLCxOcfTEWV565SQb+9fwtnccJJWpI5Wqp71tNbNz85w5e5aXXjnCyNg0jz/5PNeuTPPAAwd54OA9tLe229GrV+loaXr7u+697dOPPvPyk1/rXlxPxMXiMqtWNTVsWduxq7eTs9/zzne9b3h08m8e+fLxa9+qO9I3KwLqafN69+7Z8kNtjUlXUjGugyAKsbZMJASlQp6ujhasCZianKCluYnc4gJf/vITPP3kM1y6dIEgsHSuaubAfXfznve+l21bNgMhLz33DC+8/Dx33XkngoAvPfZ5/uwvPk1v7yoSCZ+J6RmuXLvOjh27eetb387Y6CjLxUs8+OD72XXLJqoVw95bb6dnTS9/+3d/x9LSRU6ePsPU1DRTU5P80A+8V7Tva0Io2XP2wuXd9umXnpJSWmuteP/7328Bcrm8CCoVm0n7Qsbh1jt2rf/AwXv2Hn7hpVeX4fjv3QhE3nABrHyx/ukPH/zBHdvWvi2ulmwUl0QUWkKKRLaAVVnyC0Wmp5cJQsWmLTsZm1jkt3/zd3nxxePkcgG+L9h5yyYOHLiP7bds49q1IZ5//iXSaY/GujSLhQJ/9ZlPcfDAAb7v/R/g1PGjpNM+nu/RIj3W9G9l155buXjpCseOv8refXs5c/YiAxdH6e3ppbOrg3vvvZsgrLK8mOdi4Trjk9P85f/4a8bGx/i3P/7DZt+te2RLe+tWIYQjpQxqxZ2HAagWClTLBbQNEXF19eb+3oZVLUk8FfQBrpIyeMNdUA2spH3obf0P3HHr5g/WJWKnnC/ayISiWMoRWYX2G5haGOf6xByOm2bnzv0sL87zp3/y33nu+SMUipb6rGb//lvZv/825ufm+eSff5Kz5y9TrFRxXUl7ewutbQ2MjVwnCA3veffb+Dc/+WHqG9JIJQmqlumZRZ5/6RW++KWnkVpx9JXzPPX0q/jaZd3atXSv6sBLeUTCcv/9b6E+e5bjJ86Ry5V4/KnnyOUWxc/+5L/ltv373/3DP/iu93zyrx79W2stn/70QwLAhLGKg1BUTGyjoJrK+iop4rLVMm4DEhaCb8UN/YsEIKW0nQ22+6HvO/AzHU2JtVG1YAWISjUijjRRZFnOL3H12jA6kWHzpvUUCvP85V/9PU8//QzGQkuLz71372Z9/3pOn36Z06fOs7SYoxgIlOsTW8Ho+DzTM4tYEXLk1TMsLMxz4O59HDxwD+lsiovnB3jiyZc4duIsswt5jFCMTi6jsPgOzM5McspPEGMJbUw2W8+W7Tto7+zhiaeeZWZ6jldPnRe//ft/YP79z/9M/dsP3v/Rs6cHBqWUxz70oQ9JIBZSOJ6jMVEYK4GW2urYVoWX9NuBFLD8RlrAjcqU8xM/fP9D2zd1H0joQIDFCoGQEqwmDCpYK9i6eSMNze2gFY+/+DTF3Cx33bkFG0u6u1ezc89uhq+PkU5pbtu3G6U8IqF55fhp5ueX0VJjQovSPuVihZMnLjJw8RpjY7N0r1rFE08+y4VLgxgkbiJFNYyxVuAIAQbiuMxyvoSNIYhCrg9OEFYF9xw4SCKV4tHHvsjk1BxHT5yVv/G7/6/5pV/82c3/5sP/6hc//NMf/Td/+Id/uPxHf/RHQjvSU67P0vKywVq3vi6biGxMbOKUB17VGvGtMDv6W3M9IITl9r1Nt9x2+44frcs4bjXIWYQVvpvEdWOCcox2HFpbmkhmGgitYGE5z85tm9mzaw/JVBaMwvGTxFKTSCRJ+BkWFoq0tXQi3ASnz55HS4ESAsf3wAqsUVjPpVwJ+LvPPYXnuZRLFXw/jdIOYRQhsLXoy2piY7AhaCUwsUGrFJl0mtOnzlGqBLzvoffz/dmH+PSnH2F0eIIjx06JRx97zH7/+7/3e3/pIx8cEkL8qhDCFEuVFjeRYGZmGkfhNzRkE2EUUCrlk20tdI7MiqFvhVv7VhqzxH/8j8ICDR/5qff/3O4d695pbA4hImkMVCshJgLPc0lnUwglqcQBxhi0duhoW0UmU4fvpBFCs7hY5JXj53jssSd44olniWKohjHPPPMio8PjuK6HlhprbM27GhBCIbUijCxBHONqHyEUQRCCBa0kwlqElVgL1tTocSsE1lii0CC0Yn5ujsnxcW6/7TZWdXQzPDZBMZ8XE+MjtLc3qAMH7t48NjxwbvD6TO5DH/reH99/287tZ08fsyKO3O7eTmd2btYOXL4aZVOpRCqppyZmyhPfrBC+aQEcOoR85hnsO9+6be9D73vwF1atqm8uVxaRIhICiMIYLR204xILqEQxMYowllgcpmZznD9/jcuXr/Pkky/zuS88wRcee5bjxwfo6e6ld00/Z89e4sL5S2jtgbFIKRBCIgUIDFYaEBbH1TiOrr1nJFLUrlo5rVbyFiuXETXLVVLXlEFpHOUwMz3L3Mwct995N8l0iitXLrG4UBbTM+N2x45Nia3bN/e3tKaaH3z3Aw92dNTXjQxeEtmUr7L1GTFw9Wo0Mjhkd27fvSWZqaseOz38xDcbin4LLugQcJi1azas6uxe15qqjykXJzBhBTC4rsJRitCCtRrluIRGsbBU5trQEBcHrpPLVzl54hLXrk4ShmClZuuW7ezbdzsnjp/gypUrJBMJBBpjTU2ba6qPVYJafVHWLMKCtGKFFZVYAXal10BaC2LFCgQgDNYaHEdjjEUoQTZTz8Clqxw7coQde3dy7mw/Z85c5MrApPjCF75sf/4Xfmbvjp1b16/uakmE5QJtLfVCG8NyfpkrV66I1d1d6W0b+9yF3OUUwP+OzLspXREPP/ywBfCzCS+RycpEsg7tJVGOj+f4uK6PsQLHSWNJMzSa4x+ePM2f/sWj/OEn/o7QpsGpZ3hykVC4+Kkst+7bz969t3LkyCsMXLmG1h5SOmAtSqivajWghESh0Eg0Ci0USkikEEghEEIghIOQCiUlWoCSAqUkSkqUUmghcJSsYYvSNNQ3cOL4ccZHh3n7A/fT0dqEAE6dOieuXL1q+/v76zINdS4SWlpbSKZ8RkdGCSol3d+/xkn4kkJ+afYNbUspFyrFoFysEBuwCi09pHZBeTh+A+XA4dkXz/KfP/4/+M3f+Xs+8/dHSNV1sXrtNk6eu0IpjPBTCbbvvIU77ridoaEhRkZGcLSHoxI1HVcKIWuvSmuU1mipUF9xLCtBgRQgBUKClgJHWhyxIiwh0RK0EGihcKWuuUihcZSuhaquolIucOzlo/St6eXAfbeRzWhmZxd49dhxsbS8ZJEuSrmkEwlK+TxLszNsXr/OdrTWUzVRnCuXRlcUVLwhAjh75sLkxPjodLmYI6xWMTYGAdZRVIxgcHSeU+dHeeXEENfH8yQyDezbfzdnT1/g2sAgnvLRUnHXnbcTRyGXL14i6floKZDC1vy9sP/TBQYhRM0iVrRdCoEWoCVICRKLxCCE/YpFSCHRwqJkDUOUsDVBaYWSAhOHpHyXqakJLl04x52376e7qxMTwclXTzF0dVAIaxACECFLuUmaW9Ns2bLW1jdlRbFUmr58ZXLgDbGAGsgITh47Pzk+OXq9Wi1j48g6ysEgiWLJmQtXGJ1ZJMAjFhqloH/jOpTWPPn400gj8JSDNYZqJWB6YpxyqUAcRmAMwoIUAiVACVbCylpoqaVAa4lWX72UrAG0BpRcuUQNF6So/a2kQFmLEitzS4GjVlwToDFIG/Hkk48TxwE7dmxDCpgcG2dkaAhTLoEJQVuyjVnWrV9HQ3MzfrKepXzl8otniteElBw+fPj1z4SFgOUqczOTk9ewm/C0R1jN46ZTXLx0nctD42TrVzN4fZx8PiKV9ehbu5rx8QkqlQBP+2gpqUYhV69cRQuLIyXakZhI4GgHQ/TP6keNYa3dAwisYAWkawGglLXAztTsgBuaKwUIB4QVNXCuNW+glMVaibUa6yZYWlhgcHCIHTt28OLzz2PiMlKCJcbYGCfh0bW6D2k8XLdeDA9P2tmlYglKjVgx+UZggF2JtCpT0zPTueV8nEpmEMIF4ZMvxPT0rgfhMTQ4QWygtbmNxvpGRkdGcaSDIzTKSnzH5drVqwwNDuH6LmBRjsQKswKg//RSK7GzghVtXtFoVsJQu4IPApSSaKW+6nqg5n60QGuBxKxghsKTDgnHw5cO0+NTrOroYvXqXtraO+jqWIVyFEbEOH6SupYesq39pBvXiIUlU21p6932Rx//uV+21npvBBckrMUCano274zPLMaZdR2O9rNgFZs3bqFqkvzdZ59haXERIaC7oxltYhanpvCEQDgSqIHjwuw8AovnuEgpEUJiV2J/eaPZ+Sst5wKEQNqvPqVdsQYhBTEGhQBRwwEpBTY2GGvQjqaxqZEwipifX0AphdQSay1aWTCChOOgnQaW55cxUcT69f1UqwV6+9aAtAhirHCQTgNKNbA8VyRZ3+Lc07+xp1SsHGxo+B1/cZHqG0BFWNHg+y1Ye+vg0LBbl9GmqT4pJNC1qoPhiRzXrl6iXKqirKCruR6vXMZZzJGoVImFxjoujnKxvsJEcU1zrai5FikQ9qsppZDyfyrQCvPVfNMKMDeSNekgYrtiohaJQChFqRphhSSZzNK9uodTp0+zsDBPKuGiiNEYkikfz0kQGYsNqpTyy6zvX0csYrL1jbV0GgflaKzQLOeLLBby9PStli3tLfbFZ46OLC7yTVPS+ltYfIQQdu/evrsynrNveWaOE0eXRO/abvrXryEmJpX2WLO2m65VF1mcydGWcmkxcEfvWiqxZWBmlPlyuZaVSoV11NeAfM3MvtaYjYDYGFaUvJaYYYlNjI0N1tSKIhZLbC3WWkxsCKKQGEtp4DKxgA2bNnH2zGlKuSUa0glSriSbckg4Do6bIFeuUC3kaWttpmN1F+lMHdhFpPIoFJYplYvEsU99Q4Otr8+I6clJ+8LLrzwDVF5bT349BCCklDYLjb2rmx7saK1vSrmezS0uifPnLmKQbNvZQF0mzUPf90662tspzi2yo7ePcGye9rAPawRZF86ODrNsDFWhiV7TImat5bW7ZrBgrMGu+L3IrDybsTWizRhia1YIQgW25vsdz0NrhXY09Z6Ldh1AMjE9h5/KsLZ/A9cvnScOStQ1NdKY9kkoD9f1CcpFcnPT7L9zP11r167chgFhmJqcADRtHWvJZpLMzc/a518+cuZTf//oF254xNfNAm6U3Tbs6rqnsaH+3oZ0AmUNKS/DbG6ep59+iSByWb9xI22t7Tz0/vejo5jS5DTziTGWmCI3OcP6rg4qJuDY9VHKxhIB1qwssgVr4pryryy+sRasxaw4FikUvueRTCXxfR8/mcD1fVzfxXeT1DXU097WQiZTTzabJZFOkkyn8TyP60MjfP6RR1jTs4qdO29h5MoFkp5LwvHx0CSUi2cNublp6jJJGprqwVawVIjCPElfUl/XQsLXDFw+Hz/9zAu5i+cGRz3lia+EiK+XAKQUFkhtWrP6Pc116RZpQ4SNcVwXoVwmZyZ5+chxLl4eoVAOSHopwmKRKJ+jva6JHT39bOjtZmpqgssLixTLIQUZY5VCqlqmq4TE0RpHO/hJn1QqTSKVrC14Ok06U099tp6Wlhaampqor6urLa7v4ScSJFMp0qkUyXQKz/VRStb81QqOmNDSvaqLL37hs6TqM9x7392UZqdoSdUhqyEzM/PYOKJcKpBbWoS4jKVIHBWIwhLZTIKx4Wtcu/p8fH1sqmqt1nfese9uq/wXXz52/bkVU3xdBCCsxa5ZlVrb3pzZm3atMGHZGmGEECCEJpttpre3n8nJOT7/+SeZX8jR0lTP7u2buTp0lsHr47zrvoOs2bOH1YWI+NQAyaTP9j276ejoRCBI+j6u65JOp2lsaCCbrSOZSuL4Hql0hnQ6SzqVIZlIkEwmV/DAgo2JrEUgv7pRz0IUhVgbY2pN6WgUu7dv44Vn/5Gp6XF2b7mDrk39OMUq4UKe+YlpyuUyVBOE1SLYEpYcYVwkDAKWF3KMj4+DtPaWW7a6vb1rnIWFsn3ymWPF17UidkOwa/q6bmtsqF/nOIo4KgkTG4TVKFtbvO6eHhwvTa5Q5fpIAUf6tLZ2MzC7zJeefJ6h6xM8+OC76dm0mU27djBfLvK2dz3I7bfdge84OI6L5+iaH3ddkBITR0RxTLVaxcQxQTmgsLTE/PQ0pXKRYmGZoFyhGgaYyBIGAXEUIkRN+6M4JLYxjuMhY4uNYgqLi1y/epWFbZu45567GTtxElEq0+QlEJUqplrFhFWwVWxcoJSfIw4Dkgmf7dt34rpJrZwEuVyZc6eOHX3y2aMvHTp0SK5QQTcdhEXN/Vjd3th4Sybpaikig1LSAEIphDCUy2Xy+TyO56JdHysEYcUQVAyOkwDX59LoOJN/8Um27dxLb38fenaOkydO0remj1237EAqRTFfYGFhjqX5WWbn55mammR5aZlCoUAhv0gpn6dcLlMqlahWKpQLRcJKQBzHtaq4WanCWFsDT2mQUqGUrjGhWlGqlIlLBY689BwHtm8h6bvMzc+ScRUuFhtWiKMSmArEVSrFPKVihYX5criUj8PlfCkuVUx5bGTu9NEjZz957dryxcOHD5vXOwxtqM8k1/q+hzFVwjDA83yE45CyEowlCAJS2UZ8XyOtpZgrUSws47gOVkhSyTSVasCRoy/T0d1DU2snY9ev88k/+VMu7tqN67qMjo4wNT7K4sIsiwvzLC8uUSwUMSYCIkwcr5hkTddqmbGsJWkGXKmR6kaCZmuJma7xp65S4LikfJdkYz0zU1M89o+P8da9u8m0ZSnKkIAynpMkl19gaW4W1wuoFEMKyyXGJ2bMteHpIJerlMcmZhdyy8FyJp1c89CDu94zPbd0+dmXBi8CxZsqgEOHEIcPW9u3yq1PJrwW33fIL4eiWCpR19iIVAmUErhaUywUaGjuIJ1JIIFCqUKxlCOVcnG1RAtBJpshjkOmh4dYnJllVVcf07ll/uTIy8RRSKlcwoYVtLRopdBa49QMDuU4uMoHakSaEKBXAFbImo93hKyxqkogsFhpUFIhZI24c5SDUArjCKJUgieefYbenmbuuGMPifEp1NmXSbfUMzIxhj4p2bBhNdMT84yMjJDKNHjbN29wLTp17NgpJXudujV9fQdam5vFYqGa27r15K/+3h8+9jev2e1zMyygVgVra+pIJ1OJpkTSZ2E2pFgMUNrHdRykgFQiQW5+Gbka2tuaUQ6UQ1gqlGmqz5D2XSQWopCE45BqbKRcCRkfukpHxyqaMmlmpifJeho/nUErcJSDlgqMQQoFytbYzxu7oaT4SngshECp2kLrFZ7ImqgmLClqYI0BExERYq0kiCpIX2NSCbLretBUqCY1qYZGRidnOXXmLD/4Q++jWAoZuHKVTCrN9h23iL61XU5X+70tnp+gsalVGIwZuDrhl8s5XwhhpBQ3zwIuXLggANJJL+londRKEUYRYWxWMleD67mk0wnmZqYpLRfobG7DcyWV0DA5vUhPRyu+7xEUq0jlriyoJp3w0dowPTZKJp2iuS6DlAZHrVTAZK1yhb3BE5naYgqBtTFKihu7vkAKlBIrNWSLtQYjLMKYr5QvhQVjQowQWAnlcoFMfYautT1EWnDk9GkWShXWJxo4f2GAs6fP09zWzl13beedb3srTXVZ0o1p0sk0qqNJSOVQKodcunI1Ghocnrvt1g0Pbt22s/n//s3f+/OZGabtjeT8ZmCAdrQnlPIMknilziqVwHE02tXU16cZGZsiCCp0tLRSl06SLxaYmpqnElmSyTTV5TLCqbkWqWp6nPIclElgwoBEKomjFULaGm1sV+oBdqUwIy1K1hhPIWWNcLM19pOVukANgGuEs7HUErgaJtd2bwLaCiJrMHFMfTZLa0cbhXKJI8dOIXUa5WQYHJphbCpgbHKG5rZmNvS04CqJlYYwCLBmZTYb09jQqHbtqGuRKvs9Fy5P95XLfA6YvqkgrLSjrUUIqYitQEpJJp0mNgFKQ0dnC4PXxwnCCs1N9bS1NjI1U2BpaYnl5QL19Q1MDg2RSDgIa3CVRliw1lCfTiCtQEnAhjVqeoX2lKKm1QiLkhpZ4+tAyBVhfGXv6T/lj6zESL0iDFOLimxNKrGtZeD1jU3UNTYwOjLJ5NQCq1avYzFXYmRympb2BAfuv5vVPR1YyoShwa4I2tqa+/N9n1WrsnJkdNZ//IkXH//03z/z8Xx+96AQJ/h6tNA3VA/YvHlzbRZl4nJQirxEgrq6eowVuL6P5zqUSjkcR9Lc0sTs3CxuQtO7thshoVCsMjkxTnNrPV7GARmhdYxDhK8sCS3xlSDpKlxpSDiSpCPwNLia/+nVUeA6Fq0tjqq9uqr2vq/AUwJfCzwFCSVW5pZ4WuJphetotJa4jqyVPiXUN2bRWjM9N4fWmvb2TgaHBllYDrjn3v3s3bmNZMLBKguuRqha/VMoUVtBIahUqnY5V2BuPjf+7JHho0KcCL+RjX/fkABudEIoa5ptUFZxpUBzYxZpAkylRF3Sp1oqoIhpbW9hbmGeIKyyYeM66us9DDA4MkasFFu3b8HaAGVjXAGOAF9bPGVxhcFXAkeAqzSuUiRcjacVvqNwlMDTFteRJH2HhO+Q9B2SnoOnFY6EhCtwFfhurRijpcRTElfJ2pyiFopqJXG1xtEaKSUISRRHdPV0UayUOXdxgExacPu+W+jqbEZag1ZurRdJipW5BY6QOAgyUtqelhbq0plKR0dH9RtlI74RFySEFDaRSHT2trW8tSPrJ3OTw2QznmjzNdH8DJZ6TG6JKJ2hp6OHa0NjLC7Ms3HdOvp6u1iYv8bkXIFLV4Z54M69zI+NE+ZLCCeBkgKtDFrUWhBrNHOtGwIBSgmEAUWNqEMItKvIpNNk0imUlNjQYKKIUrlEEFSxViCkIjICG0dEUYSwCqsVpuZ3iAU4otZbtLRcpBzEdPd2079hLZ999EmGx+bYv2s1WzevITYVKss5gkIeaSJsWEXEFhMasJIoNgSBFXNLEeWFhWuTk5Olb5SW1t9YDoA9uKvv/u0bVz+4ti2tbDVntamKTauaEUGR4kwFp1qBwhLb99zG7PQcZwdG0Spi397tXLp0nXwp5uTJ8+zasok1G7Zw6eQJcATalzjCIq1BCVMLObE1gF3x6ULWOhxSyQxSSPykV2M5EwmkjVfaFaFYdllazqOUQyFfRMUxQtaEaBGE1iBljZATSKxy8bw0o8OTzMws0L9xM7Ozec5euMqqrg7edvAOetd0UsotMjsyzPTICFGxiAwjHKmwWBytsQgbo8TUkgknx2eur/iNb6hV/eu2Jj7zjOXw4cPsuWX19/S0Z9/S1ZjWWU+IhBJkEy6+4+I6LlJIHKVZs7aPhuYmQhNTqhTp7u5mbHSE6YklKuWIUnGJLVs2k0x75HILtc9rjatkrTCvJFILEr6H7/uAQWmJn/RpaW2iPpMlmUrj+UmklChiHKXwfRfXdUglk2QyGWwcEccBSkI6lcBPuAgU2BCtba21RTugHSZmZkg3Ztmwvp/OrlX09a3m1lu3smVjN3UpjQwqjA4MMj8+QYOfRkcCX7l4WuM5Lp6fIJXIiKujs1cfffbMfxubr8zAs+LZZ7E3LQqqhNXm6+PjXpaSbfKEcGyEjQIq1YggNlTCgGRdmvziPK2rurnrtl2MTy+xXAi55649TE3MMTaR59zlEXp6B9i/ezOlYo7i/CKu76Ocmh83JkRLTVtTM67nkM8XUFriJTxSiSRaKWIhqW9pxZEwPTyICULSJPETHslEgtgYdFsbmXSSqFohlUwTRoYZs4SJLYJaCByEIcZErO7pYmxkzD762GNm564dKp1RJP0EmYTAtVWq5RJBvsDc+AzB3BLagONIhNZo10c6DnOFwJy+OPLKkcuLYwCHD99kLiiKwtxyrmiHTVmopjp8GRKUSkRBSLEc4iR90pk0ywtzpFubyGTTrE11MDdX5IEDt1GtVPjSl15gYnqZF46+TGNDgo2btnL25Vco5UtkGxvQQpDIZHG0xFWCbCqB72qkkjieIjaGMI7QmSxd/X24Cqamr1PMFWuNKAo8Dxzt4tYl8VwJcQYlFPlSmWTSBZmhWKoQRhGloEJk4f777uT67Hj0+JOPRYkkia1b1uFriY5iwmpAUCyigHQixdzUOI41+K6Hcn3cRARai6GJhfLg6PQAkBdihQe8OQKowbkph9OebgqlsK6SGkQMIsZagxI1oqsahgwOXiPb2YrvWKxx6GhK0dbUT1dHG7fv28OpswM88/yzjE2O8NZ77yZp4OKx4ywXC7S3N9LR1YbWksWFeUolSzqdRmtJFIcUiyXwknSu6mTN5g0EYYH28U6uFxYJgiqFiiSyEYYC6WwGL+0RVCOWiiUqNibb3EQWh8GxCRKOQrdAV98auvo6EZnI2b6719mxczPZhCYs5DGVKqYaszSfo1CqkEwnyGkFYS3JUxJcBYYYGwaGyFahVmG9iWRcrcxZn65r6O3oUj1ZTVaF2LiAryyBExFSphIbTDlg9PxlSKfZsusWPC+F9jWOFnR3ZGhtu5W9+3by7gffAkbR1dyOt+82zqzv59jRF5AyhkwKL+mTVpZ8IYeyMXWJBIWlIoVqlQ1btrFp915Uth6Rj2nu6iI/N0N+ah4v4ZKpTzM9NwuBItvQRDm2VLVLuqGFhJ/EItnd20fvhjW42RR+wsWqkHXbV5Gt8xA2pLq8RFQqI2LILeY5f+4iM5OTZBwXtIvj1lxUMuHhex5Sa9Z0O954Lurn7HLWWnLf6H6xryeAG4dwOPX1dR3d7W2y2RfGIRSKOoSpisjEpKIIJ5HAS/hMzE8zMT6Dkxykp7ubwK+Sydbheh5aODTWJ2ht7kO5aUwxQkqX/QfvpW/beubnp2sthkoRBSUW52cISyU810FlMjSgWbNtO/WruomNpGoUTe1deNsihp1LCCFobm3BzaZxEhkSDQ204KB1kmQ6g+f6SMfF9X2SdWnwwFJBqQhslbCSwwZVwlKZcrHM0lKRibFJpNRs6N+EiGOWk3X4ro+ra7mEo7QFTGcK+iv6rrdtr6z98pmJk4cOfWM48HUtYKW812xiusfHp8VMXBVag6MVSU8aJS2OJ0VrY1b09fexbttmro5eZ6lcYXx8mpbGBlylsTZGugoIMcQIYYmlohpUkUrTuaaHjjU9KyVFAzYkrOQo5XKUi2WCakiqoZFsexuhEdhIIvCRwqetqxetFXEUkUil6Eo14CQyyISH46dr3RKiVi8wYe08loqNqPEqESIoYqMSVCtE5RLFxWXyyyWmZnMgXDZt2oaygpmJSRZz01FswkhCVK5WAmNEHJs4joQyc8VoMXKimgs6XGOQbxYIRxPTM0OVQm5AREF9OagmY0ilk55MaIuIq2Qb6tg6M8ftt++mb8MWZpcWiIOQKI7IF0okrMWzLsqNUVoicZFeAuVIivklYuORzDYCtQYrrMD1sjgJF5nL4UWCuqZWIqGpliHppkhoQcEuE4uIlu4epBJo7SC8LEi/1jdkWWmbFhgTUo1KKMclkUkhiIgrIfFKdSyuVqmWy4TlCKV9mppSaOmwMDnOyLXrVEtVLlwaXJiYXZozCBnEVCOjQoOIDXZhLlf5zMtDy1cBDnP4poDwjUnmj54//5/bM3V/5jnJ5kjadpRo17rQ7ti4N6XY1WW8VZnhSVUsPsudB+4i05Jlfm4Ra6EaxZhiiTgq4ziCarGIn6riphoRykeamPzyNEQVXNfDCg1xjDABiBDPEaTq6jBKYENBIplFyTS2FKHxcRyD1AHGBERRiLQljAiwFqTQK5yNACIUIUpKwvwScVjFVgsEpUXiapkoDIliSyA0xShGSMHk2DiDZ89CEFvXS4hyYHKDE0uPxModNdoNwzgKrJIVG4jZwfHls3z1tBV7M8NQM7HI6MTi8ujXbId1gfrt3Q3ft2F90692dnR1LRemWC4si8ZVrYTWsri0jFYSz1WktCXpa7xUEpAYoZAqRMQx0lTIzeUwxiBigSM0cRCAMqSbmlCOhhh8J1uDt6iCiquISpWoElCNlgjCImFYoBpFeH4aISQCgZv0EVIglEQ6LrpSJooD4ihAhFVMUKZSKVEsVykHEYVqiHKSNGUTxJUiaU/blvY2q5wkZ65OTAxNqD+foDzwT0+2eX33CYtDIDh0g6CrnSkmpZw5M7r4+f27g4dEwu2uzzTHbiYh3WRKNDS2UQ0sQTUAzyUkwDgSN5lGum6ts01GCA2JtEdYqmIrIUKAjWOCMGBpfoml3CLZhiZcJ4XvZpEyjYo1+elpZiYGKRZzRCIktGXKlRxWW/r615NKp0GAiWOkcJDSXdnkESFEGakCMDGO71IOK9bxfEIT4sTSZuvraWtpIT89Iar5hJAJJVzPI1by7ATBqLVWPCyEeHhF0x8GcfgrZZ/XRwD2MNgbuFJDeCFWSKfZ8dm55y9cGdvb1OSn11Ykrk7T2JC0ceSwvJwjXZcUba11pBIgda3PxRqJ0H5tN6P1sGkHUQkISgHlQoAJI7TvEwRlFicnIIrxnATKeIiqJD87zfT0CAu5RdxUCpFyKYUB23btorm9mzioIkRMNpvBSSYwWiOcBLGp1qpJokamSStttrVNBFXD5MQsshqK5tYO6hobCZXP9YVCYKNSvlCaGrw4NPkpoIIQHL6xJt+Ey7nZh3XcOEQtPHd15E/L5dA0NaYfqpJcPTA4k8rniiK/XGB+boam5jruuOdWu+WW9TQmkxCHxLEVWIuUBiTYGEpxRLlaJRaSxu4eWlyPhakJFidG0FSJyosQadxQQ3Eeqksk3Jhkg0/RQGNjF+tv2Y+TSVNYmKGwOMPM/CINCLxMFistsRUo4dmaEJQoGyPGJ2ajy5cGx68OjIxGYRQ3tbQ6qXTKDF0ZHB64NHdyYX7x2sDwxJWLo+HllabsmzJu9sGt6d6O5O3N9fXb/Yy7VljWmdD0RNVSq9ImtWZdt3P73fvYvm0dnS2NpBMJlBBIGyBFSByHGGOIjQCbJN3QSjKTJS4VGT53EpObx1QKqAAaElny84sMjw8j0j5eaytFHNZs2MGabbtACiqFRUqLU+QWp9GORDkuRmviGFzHIzaShVwpvnR19MzZS1eeev65E88PXRkZXpwNC7laRhsBhZVzIF6XExVvpgBWKJCvWldra6op42e7fDfqxcYbhbQbmlsaN/R0tXZsXNvZvLa73V/b2ymSaUnSk6QSLqlUilgoymVDuWxxtEt9JktcWGZu7CrR8hxBvkxTXQtBNWRyehqVTlLRLpmOTtZv2gHapVwpYeMKrjIoERHFVcrlMoVSQKkcM7dUro5MLV49NzD8D59/7Kk/uzxYvADEX9smf2Pv78MPC7GSWJnvVAF8ZT5b64X92t9SkEBq1arm9tY6d1NHS/buzubU2+++85b1d9yxUzdkE/ha4TiSyFjiWGIiRRwJquUSvq5pdHVxjrBYBmsJgpBKJQDHhUSazv61oHyUdqzrgNIIISKUjFdaVCxRYO34+IL44hNHXvriE8f/yxOvDv8jUBRCWGOMQIh/blFet/NEb/bJufZrOrRf+ywGyI+Pz+XHx7lynonL73nHltWhpdcapRFurWBiakcIKCExjrblUiSK5WUGp0YJSnnSWtFcn6VaKZIr5HCTCbAOCMng0KgN0aJ3Ta/wkymktjYWtgZUcW3/fBBWMRiymUxda1tLMwy7QOHbdYLuG3miuDh06JA4fPiw2dDpbnj3O+/51/v2bPtXba11HZpYWiIydWkyqSyZZAYpE4zPLHD63MVoeGgoyi1M6YSKdWdzIzu2bmDN6m7m52cplqpMTs4zu1hkYGxmoWz0xNr167zenlWdq7obU9n6FEIYi4lFOVdicWGeoBqQTjawsFSZfuX0pS9/7kvP/e6JS3PHvx0n6L7hR7q/dU/ngz/03oOHbt25cVdDXZY4jpien2FyYY5yEOL6GbCOHR9b5vjpy2PD0+ODxdxSZXVr3ZZb1q1elXIFmaQU+/buoj5Tz9FXTzExMWNC4csLQ7Onnj154eHI6Knujub+dZtWHdy4fs271vR0Npo4tGEYipSv6WjO0lKXQQpBoWR5+filM0+9cOq3//LRVz+FEEXewN+hUW+UkBsh++Pvv+NnPvD2e359W197f2NCQFiyRFXhKIXnJ/BT9TayLteGZsXzR8+ePnXx+m+X8vEfz+XKz3e1tHau71+3Le35olhYZnl+gaWFHFPTC0Q4ohRoJuYLn3zyxMgfL+TD4aGJxXPHz4y84Ck7lkxk9nS0tWeaGuttczYpmpIKx5YhqFptrG1vaGhf3dFx8JaNq7uPnjv7QrVK+Y1Sztf9N2Ru9G3u3Lv+9s72tn9nwqB9bGTcxk0p6jJaSCXxnCQt6ax1Im1HJyfkwODksfMDw4fODkw9BbVtn1ln+rczdXWiyRG7Uk55ja1WnFKuZCPpi7l8df7i4MhfX7g8+wmgeggr/6MQBuzs5584+ydYt9pUn/3Y6o71PY2eMaYwJ7FV4oplZrEsJxZKUTVWrqPlfb2Njf1ncgtH3ygLeN0FcCOcKwbhwqXrM0fHx6f3Z9yoZUNXg966vsPUpRxSGUW5WODc1Wn5wskrrz750ulfvjAw/9RKXCsBe3po+pXTQ9P/ur9dHXjL3nW/0dLXscnzEnZuuRKcPHftTx45OvrRFWGJw2BW3Ejt7Ekh/qJUmCuY8n0fO7Bn02Y3jKI4NnJ6tiifPnb+pZNXxj4dWDmzXA4XFhYWrrzekc8bKoAbD3Lk9NCxC0PzP76ls/72tqbkeyuBeUcilW7dvr6HQkVy9PxFnj8z+OyrF4c/cmFg/vghkIftjTOyVraoSVG5MhU/vm6i8Jm1Xe5HXd8X18eGH33k6OhvWGsDIYT8mjjdCCHEoUOH5OHDhz9bLX15Llgu/s79+zfusCbi7LWpq5954sSvHLteeI5v0/i2/K5KGpp3b+44uHlt53u39HevqQRh9dyVkWefO375vw/OBVdec2/2n7lf2+nTffC+Xf8h4TqZl46f+PUzY+G5r9OFfOOQQe7a3Hbr9xy8/d8rZRuPnRz4xF89feFvrbXmxjEz38oul++m8doN8ACNHqwFegDnm5yrDqj/ZhTpNflJsw+rqR038W1TxG+rIA4d+sqPb35lcwXf+OEh4jWf+aYW72u/99u+EN9h32+/hc/af8H3vvnDk2+ON8eb483x5vi2jf8PejtaWsgjKpQAAAAASUVORK5CYII=" alt=""> <b>${fmtCoin(state.coins||0)}</b></span>
      </div>
      <div class="bagTabs2">
        <button data-t="item" class="${bagTab==='item'?'on':''}">道具</button>
        <button data-t="crop" class="${bagTab==='crop'?'on':''}">作物</button>
        <button data-t="seed" class="${bagTab==='seed'?'on':''}">种子</button>
      </div>
      <div class="bagGrid2" id="bagGrid">${grid}</div>
      <div class="bagFoot" id="bagFoot">${sellBar}</div>
    </div>`;
    $('#sheetPanel').classList.add('bagMode');
    openSheet('#sheetPanel');
    $$('.bagTabs2 button').forEach(btn=>{
      btn.onclick = ()=>{ openBag(btn.dataset.t); };
    });
    const fuseBtn = document.getElementById('bagFuse');
    if(fuseBtn) fuseBtn.onclick = ()=>{ if(window.__openFuse) window.__openFuse(); };
    const sellMutBtn = document.getElementById('bagSellMut');
    if(sellMutBtn) sellMutBtn.onclick = ()=>openMutBatch(muts);
    const sellBtn = document.getElementById('bagSell');
    if(sellBtn) sellBtn.onclick = async ()=>{
      const can = CROP_KEYS.filter(k=>(state.bag[k]||0) > 0);
      if(!can.length) return toastOr('没有可出售的普通作物');
      const total = Math.round(can.reduce((a,k)=>a + state.bag[k]*CROPS[k].unit, 0)*100)/100;
      const nAll = can.reduce((a,k)=>a+state.bag[k],0);
      for(const k of can){ try{ await sell(k, state.bag[k]); }catch(e){} }
      toastOr(`卖出 ${nAll} 件，约 +${total} 灵犀币`);
      openBag('crop');
    };
    if(bagTab === 'crop'){
      $$('#bagGrid .bCell[data-mut]').forEach(el=>{
        const m = muts[+el.dataset.mut];
        if(m) el.onclick = ()=>openMutBox(m);
      });
    }
    // 每种物品点一下都有说明弹窗
    $$('#bagGrid .bCell[data-crop]').forEach(el=> el.onclick = ()=>bagInfo('crop', el.dataset.crop));
    $$('#bagGrid .bCell[data-seed]').forEach(el=> el.onclick = ()=>bagInfo('seed', el.dataset.seed));

  }

  window.__openMutBox = (m)=>openMutBox(m);

  /* 第 82 版：批量出售异变作物
     - 可以按自定义评分上限一键勾选（含等于），也可以手动多选
     - 只要选中里有一颗 ≥ 60 万分，整体只弹一次二次确认，不会每颗弹一遍 */
  function openMutBatch(muts){
    muts = (muts || []).filter(m=>m && m.id);
    if(!muts.length) return toastOr('还没有可出售的异变作物');
    let selected = new Set();
    let confirming = false;
    const box = document.createElement('div');
    box.className = 'mutBatch';
    box.innerHTML = `<div class="mbWrapBox">
      <h3>💠 出售异变作物</h3>
      <div class="mbHint">按评分上限勾选，或点下面的卡片手动选中。评分 ≥ 60 万分的异变作物，整批只确认一次。</div>
      <div class="mbThr"><input id="mbThr" type="number" min="0" placeholder="评分上限，例如 200000"><button id="mbPickThr">勾选 ≤ 该评分</button></div>
      <div class="mbListBox" id="mbList"></div>
      <div class="mbConfirm2" id="mbConfirm2" hidden>
        <p id="mbConfirmTxt"></p>
        <div class="row"><button class="yes" id="mbYes">确认出售</button><button class="no" id="mbNo">再想想</button></div>
      </div>
      <div class="mbBatchActs"><button class="sell" id="mbSell">出售选中（0）</button><button class="close" id="mbxClose">关闭</button></div>
    </div>`;
    document.body.appendChild(box);
    const $b = id => box.querySelector('#' + id);
    const iconOf = m => (window.__lxIcons || {})[m.crop] || '';
    const nameOf = m => (window.__lxMutNames || {})[m.crop] || (CROPS[m.crop] && (CROPS[m.crop].mutName || CROPS[m.crop].name)) || '异变作物';
    const paintList = ()=>{
      $b('mbList').innerHTML = muts.map(m=>{
        const on = selected.has(m.id);
        const st = Math.max(1, Math.min(5, +m.star || 1));
        return `<div class="mbRow${on?' sel':''}" data-id="${m.id}">
          <img src="${iconOf(m)}" alt="">
          <div class="nm"><b>${nameOf(m)} ${'★'.repeat(st)}</b><span>评分 ${fmt(m.score)}</span></div>
          <div class="sc">+${fmt(Math.max(1, Math.floor((+m.score||0)/300)))}</div>
          <div class="ck">${on?'✓':''}</div>
        </div>`;
      }).join('');
      $b('mbSell').textContent = '出售选中（' + selected.size + '）';
      $b('mbSell').disabled = selected.size === 0;
      $b('mbSell').style.opacity = selected.size ? '1' : '.5';
    };
    const close = ()=>box.remove();
    const doSell = async (ids)=>{
      const btn = $b('mbSell'); if(btn){ btn.disabled = true; btn.textContent = '出售中…'; }
      if($b('mbYes')) $b('mbYes').disabled = true;
      if($b('mbNo')) $b('mbNo').disabled = true;
      let gain = 0, sold = 0;
      try{
        /* 第 84 版：整批只发一次请求，服务端一次结算、并行删除，避免逐颗等待造成卡顿 */
        const d = await api('POST', '/mutations/sell-batch', { ids: ids });
        if(d && d.coins != null) state.coins = d.coins;
        gain = (+d.gain || 0); sold = (+d.sold || 0);
      }catch(e){
        const msg = String(e.message || '');
        if(/接口不存在|NO_ROUTE|404/i.test(msg)) toastOr('云函数还是旧版，请重新部署「2-CloudBase云函数/api」后再批量出售');
        else toastOr(msg || '批量出售失败，请稍后重试');
      }
      if(sold){
        toastOr(`卖掉 ${sold} 颗异变作物，共 +${Math.round(gain*100)/100} 灵犀币`);
        close(); renderCoins(true); openBag('crop');
      }else{
        if(btn){ btn.disabled = false; btn.textContent = '出售选中（' + selected.size + '）'; }
        if($b('mbYes')) $b('mbYes').disabled = false;
        if($b('mbNo')) $b('mbNo').disabled = false;
      }
    };
    const askSell = ()=>{
      if(confirming) return;   /* 二次确认期间只认「确认出售 / 再想想」，避免底部按钮绕过 */
      const ids = [...selected];
      if(!ids.length) return toastOr('先勾选要出售的异变作物');
      const picked = muts.filter(m=>selected.has(m.id));
      const high = picked.filter(m=>(+m.score||0) >= 600000);
      if(high.length && !confirming){
        confirming = true;
        const maxSc = Math.max(...high.map(m=>+m.score||0));
        $b('mbConfirmTxt').textContent = `⚠️ 选中 ${ids.length} 颗，其中 ${high.length} 颗评分 ≥ 60 万（最高 ${fmt(maxSc)} 分），卖掉就找不回来了。确认整批出售？`;
        $b('mbConfirm2').hidden = false;
        return;
      }
      doSell(ids);
    };
    $b('mbList').onclick = e=>{
      const row = e.target.closest('.mbRow'); if(!row) return;
      const id = row.dataset.id;
      if(selected.has(id)) selected.delete(id); else selected.add(id);
      paintList();
    };
    $b('mbPickThr').onclick = ()=>{
      const raw = ($b('mbThr').value || '').trim();
      const n = Number(raw);
      if(!raw || !Number.isFinite(n) || n < 0) return toastOr('先填一个评分上限');
      selected = new Set(muts.filter(m=>(+m.score||0) <= n).map(m=>m.id));
      if(!selected.size) return toastOr('没有评分低于这个上限的异变作物');
      paintList();
    };
    $b('mbSell').onclick = askSell;
    $b('mbYes').onclick = ()=>doSell([...selected]);
    $b('mbNo').onclick = ()=>{ confirming = false; $b('mbConfirm2').hidden = true; };
    $b('mbxClose').onclick = close;
    box.addEventListener('click', e=>{ if(e.target === box) close(); });
    paintList();
  }

  /* 异变作物的战斗属性（与后院同一套公式） */
  function mutStatsOf(score, star){
    if (typeof window.__yardStats === 'function'){
      try{ return window.__yardStats(score, star); }catch(e){}
    }
    const s = +score || 0, st = Math.max(1, Math.min(5, +star || 1));
    const b = Math.max(1, Math.min(10, Math.floor(s / 100000) + 1));
    const coef = b <= 1 ? 1 : 1 + 0.5 * (b - 1);
    const mul = [0, 1, 1.15, 1.30, 1.45, 1.60][st];
    return { atk: Math.round((10 + s / 100) * coef * mul), def: Math.round((5 + s / 200) * coef * mul),
             hp: Math.round((50 + s / 20) * coef * mul), coef: +coef.toFixed(2), starMul: mul, star: st };
  }
  function mutSkillText(crop, star){
    const st = Math.max(1, Math.min(5, star || 1));
    if (crop === 'cabbage'){
      const heal = st >= 5 ? 20 : (st >= 3 ? 15 : 10);
      return `每 3 回合恢复全队 ${heal}% 血量`;
    }
    if (crop === 'potato'){
      if (st >= 5) return '每 3 回合全队减伤 50%，持续 3 回合';
      if (st >= 3) return '每 4 回合全队减伤 35%，持续 2 回合';
      return '每 4 回合全队减伤 25%，持续 2 回合';
    }
    if (st >= 5) return '每 3 回合火球 300% 攻击 + 焦土（减疗 50%）';
    if (st >= 3) return '每 4 回合火球 200% 攻击 + 灼烧';
    return '每 5 回合火球 150% 攻击';
  }
  const MNAME_OF = k => ({ cabbage:'阳光普照', potato:'坚固防御', tomato:'烈焰火球' }[k] || '技能');
  const SPECIAL_INFO = {
    cabbage: ['生命回流', '治疗溢出量的 50% 转成全队攻击，持续 2 回合'],
    potato:  ['荆棘壁垒', '减伤期间被攻击会反弹 15% 伤害，并吸引僵尸仇恨'],
    tomato:  ['末日审判', '每场战斗 1 次，对全部僵尸造成 500% 攻击的真伤']
  };


  /* ===== 第 82 版：异变作物技能面板（PVP / PVE 双表，全部读 1.xlsx 生成的数据） =====
     数据结构来自 window.LX_SKILLS（app-data.js 末尾，由 1.xlsx 直接导出）：
       pvp[{id,crop,star,mut,name,target,coef,main,sub,effect,dur,cost,cd,note}]
       pve[{id,crop,star,mut,name,interval,scope,ratio,effect,dur,note}] */
  const SKILL_DB = () => (window.LX_SKILLS || { pvp: [], pve: [] });
  const SKILL_CROP_ID = { cabbage: '1001', potato: '1002', tomato: '1003' };
  const SKILL_KIND_NAME = { pvp: 'PVP（180 秒即时制）', pve: 'PVE（自动回合触发）' };

  function skillSummary(crop, star, mut){
    try{
      const p = skillOf(crop, star, mut, 'pvp').cur, v = skillOf(crop, star, mut, 'pve').cur;
      if (!p && !v) return '技能数据加载中…';
      const tag = mut ? '质变' : ((Math.max(1, Math.min(5, star || 1))) + '★');
      return 'PVP ' + (p ? p.name : '—') + ' · PVE ' + (v ? v.name : '—') + '（' + tag + '）';
    }catch(e){ return '技能数据加载中…'; }
  }

  function skillOf(crop, star, mut, kind){
    const db = SKILL_DB()[kind] || [];
    const cid = SKILL_CROP_ID[crop];
    const st = Math.max(1, Math.min(5, star || 1));
    const rows = db.filter(r => String(r.crop) === cid && !r.mut);
    const mutRow = db.find(r => String(r.crop) === cid && r.mut);
    if (mut && mutRow && st >= 5) return { cur: mutRow, rows, mut: true };
    const cur = rows.find(r => Number(r.star) === st) || rows[0] || null;
    return { cur, rows, mut: false };
  }

  function skillPaneHTML(crop, star, mut, kind){
    const { cur, rows, mut: isMut } = skillOf(crop, star, mut, kind);
    if (!cur) return '<div class="mbSkillEmpty">这一档还没有技能数据</div>';
    let body;
    if (kind === 'pvp'){
      const dash = v => (v == null || v === '' || v === '-' || Number.isNaN(Number(v))) ? '—' : v;
      body = `
        <div class="mbSkRow"><span>作用对象</span><b>${escapeHtml(cur.target || '—')}</b></div>
        <div class="mbSkRow"><span>目标数系数</span><b>${escapeHtml(dash(cur.coef))}</b></div>
        <div class="mbSkRow"><span>主 / 次目标倍率</span><b>${escapeHtml(dash(cur.main))} / ${escapeHtml(dash(cur.sub))}</b></div>
        <div class="mbSkEff"><span>附加效果</span><p>${escapeHtml(cur.effect || '—')}</p></div>
        <div class="mbSkRow"><span>能量消耗</span><b>${escapeHtml(dash(cur.cost))}</b></div>
        <div class="mbSkRow"><span>冷却</span><b>${escapeHtml(dash(cur.cd))}${dash(cur.cd) !== '—' ? ' 秒' : ''}</b></div>`;
    } else {
      const dash = v => (v == null || v === '' || v === '-' || Number.isNaN(Number(v))) ? '—' : v;
      body = `
        <div class="mbSkRow"><span>触发间隔</span><b>${escapeHtml(dash(cur.interval))} 回合</b></div>
        <div class="mbSkRow"><span>作用范围</span><b>${escapeHtml(cur.scope || '—')}</b></div>
        <div class="mbSkRow"><span>伤害倍率</span><b>${escapeHtml(dash(cur.ratio))}</b></div>
        <div class="mbSkEff"><span>附加效果</span><p>${escapeHtml(cur.effect || '—')}</p></div>
        <div class="mbSkRow"><span>持续</span><b>${escapeHtml(dash(cur.dur))} 回合</b></div>`;
    }
    const tier = rows.map(r => `<div class="mbSkTier ${r.id === cur.id ? 'on' : ''}">
        <i>${r.mut ? '质变' : (r.star + '★')}</i><span>${escapeHtml(r.name)}</span>
        <em>${escapeHtml((r.effect || '').slice(0, 26))}</em></div>`).join('');
    const unlock = (!isMut && Number(star) >= 5)
      ? (mut ? '' : '<div class="mbSkHint">质变技能需「评分 ≥ 70 万分 + 5★」：当前评分未达线，先按 5★ 普通档结算。</div>')
      : '';
    return `
      <div class="mbSkCur">
        <div class="mbSkName">${escapeHtml(cur.name)}<span>${cur.mut ? '质变档' : (cur.star + '★')}</span></div>
        ${body}
        ${cur.note ? `<div class="mbSkNote">${escapeHtml(cur.note)}</div>` : ''}
        ${unlock}
      </div>
      <div class="mbSkList">${tier}</div>
      <div class="mbSkSrc">数据来源：1.xlsx · ${escapeHtml((SKILL_DB().version) || 'v1.0')} · ${escapeHtml((SKILL_DB().date) || '')} · ${SKILL_KIND_NAME[kind]}</div>`;
  }

  function bindSkillTabs(box){
    const pane = box.querySelector('.mbSkillPane');
    if (!pane) return;
    const crop = pane.dataset.crop, star = +pane.dataset.star || 1, mut = pane.dataset.mut === '1';
    const draw = kind => { pane.innerHTML = skillPaneHTML(crop, star, mut, kind); };
    draw('pvp');
    box.querySelectorAll('.mbTab').forEach(b => b.onclick = () => {
      box.querySelectorAll('.mbTab').forEach(x => x.classList.toggle('on', x === b));
      draw(b.dataset.tab);
    });
  }

  function openMutBox(m){
    const cp = CROPS[m.crop] || {name:'作物'};
    const price = Math.max(1, Math.floor((m.score||0)/300));
    const st = mutStatsOf(m.score, m.star);
    const star = Math.max(1, Math.min(5, +m.star || 1));
    const spec = (+m.score > 700000) && star >= 5;
    const sp = SPECIAL_INFO[m.crop] || ['特殊技能', '达到 70 万分 + 5★ 解锁'];
    const box = document.createElement('div');
    box.className = 'mutBox';
    box.innerHTML = `<div class="mutCard mutDetail">
      <div class="mutTop"><img class="mutTopIcon" src="${(window.__lxIcons||{})[m.crop]||''}" alt=""><span>${'★'.repeat(star)}</span></div>
      <b class="mutName">${cp.mutName || ('异变·'+cp.name)}</b>
      <div class="mutScore">评分 ${m.score}</div>
      <div class="mbAttrList">
        <div class="mbAttr" data-k="atk"><em class="mbK kA">攻</em><span>攻击</span><b>${fmt(st.atk)}</b><i>▾</i></div>
        <p class="mbMore" data-for="atk">每次普通攻击造成约 <b>${fmt(Math.max(1, Math.round(st.atk*100/(100+15))))}</b> 点伤害（已按僵尸 15 点防御折算）。番茄的火球按攻击力的 1.5～3 倍结算。</p>
        <div class="mbAttr" data-k="def"><em class="mbK kD">防</em><span>防御</span><b>${fmt(st.def)}</b><i>▾</i></div>
        <p class="mbMore" data-for="def">受到的伤害按 <b>100 ÷（100 + 防御）</b> 折算，约减伤 <b>${Math.round(st.def/(100+st.def)*100)}%</b>。土豆还能给全队加护盾。</p>
        <div class="mbAttr" data-k="hp"><em class="mbK kH">血</em><span>血量</span><b>${fmt(st.hp)}</b><i>▾</i></div>
        <p class="mbMore" data-for="hp">最多能扛 <b>${fmt(st.hp)}</b> 点伤害。僵尸每 3 回合发起一次攻击；血量归零会重伤退场，<b>6 回合后</b>以 50% 血量归队。</p>
        <div class="mbAttr" data-k="star"><em class="mbK kS">星</em><span>星级</span><b>${'★'.repeat(star)}</b><i>▾</i></div>
        <p class="mbMore" data-for="star">${star} 星，战力倍率 <b>×${st.starMul.toFixed(2)}</b>（1★=×1.00 → 5★=×1.60）。评分区间系数 ×${st.coef}。两颗同种、同星级、同评分区间可合成升 1 星。</p>
        <div class="mbSkillHead"><em class="mbK kJ">技</em><span>技能（1.xlsx 数值表）</span></div>
        <div class="mbSkillTabs">
          <button class="mbTab on" data-tab="pvp">⚔️ PVP 技能</button>
          <button class="mbTab" data-tab="pve">🌱 PVE 技能</button>
        </div>
        <div class="mbSkillPane" data-crop="${m.crop}" data-star="${star}" data-mut="${spec ? 1 : 0}"></div>
      </div>
      <p class="mutDesc">收获时受到神秘力量祝福的产物，放到后院花盆里就能上场战斗。</p>
      <button class="gxBtn mutSellBtn" id="mutSell2">💰 出售这颗（+${price} 灵犀币）</button>
      <div class="mbConfirm" id="mutConfirm" hidden>
        <div class="mbCWarn">⚠️ 这颗评分 ${fmt(m.score)}（60 万分以上），卖掉就找不回来了</div>
        <div class="mbCRow">
          <button class="gxBtn mutSellYes mbSellYes" id="mutSellYes">确定出售 +${price}</button>
          <button class="gxBtn mutKeep" id="mutCancel">再想想</button>
        </div>
      </div>
      <button class="gxBtn mutKeep" id="mutClose">先留着</button>
    </div>`;
    document.body.appendChild(box);
    bindSkillTabs(box);
    const shut = ()=>box.remove();
    box.addEventListener('click', e=>{ if(e.target === box) shut(); });
    box.querySelectorAll('.mbAttr').forEach(row=>{
      row.onclick = ()=>{
        const k = row.dataset.k;
        const more = box.querySelector('.mbMore[data-for="' + k + '"]');
        const open = row.classList.toggle('on');
        if(more) more.classList.toggle('on', open);
      };
    });
    document.getElementById('mutClose').onclick = shut;
    const doSell = async ()=>{
      const btn = document.getElementById('mutSellYes') || document.getElementById('mutSell2');
      if(btn) btn.disabled = true;
      try{
        const d = await api('POST', `/mutations/${m.id}/sell`);
        if(d.coins != null) state.coins = d.coins;
        toastOr(`卖掉这颗异变作物，+${d.gain} 灵犀币`);
        shut(); renderCoins(true); openBag('crop');
      }catch(e){
        toastOr(e.message || '卖不出去，稍后再试');
        if(btn) btn.disabled = false;
      }
    };
    /* 第 66 版：评分 ≥ 60 万的异变作物，出售前必须再确认一次 */
    document.getElementById('mutSell2').onclick = ()=>{
      if (+m.score >= 600000){
        const cf = document.getElementById('mutConfirm');
        const b2 = document.getElementById('mutSell2');
        if(cf){ cf.hidden = false; if(b2) b2.style.display = 'none'; }
        else doSell();
        return;
      }
      doSell();
    };
    const yes = document.getElementById('mutSellYes');
    if(yes) yes.onclick = doSell;
    const cancel = document.getElementById('mutCancel');
    if(cancel) cancel.onclick = ()=>{
      const cf = document.getElementById('mutConfirm');
      const b2 = document.getElementById('mutSell2');
      if(cf) cf.hidden = true;
      if(b2) b2.style.display = '';
    };
  }

  /* 衣柜 */
  let wardCat = 'top';
  /* ---------- 全屏换装（参考换装游戏布局） ---------- */
  let wsCat = 'D';
  const WS_CATS = [
    {k:'S', n:'S 级', i:'💎'}, {k:'A', n:'A 级', i:'🌟'}, {k:'B', n:'B 级', i:'🔷'},
    {k:'C', n:'C 级', i:'🔹'}, {k:'D', n:'D 级', i:'▫️'}
  ];
  const TIERS = ['S','A','B','C','D'];
  function wsRefreshChar(){
    document.getElementById('wsChar').src = renderStill(AV);
    document.getElementById('wsAva').src = avatarUrl();
    if(meBody) setBodyAvatar(meBody, Object.assign({}, state.avatar || {}, AV), meBody.__f|0);
    const fm = document.getElementById('floorMe');
    if(fm) setBodyAvatar(fm, Object.assign({}, state.avatar || {}, AV), fm.__f|0);
    const ha = document.getElementById('hAva'); if(ha) ha.src = avatarUrl();
  }
  function wsPaint(){
    const tabs = document.getElementById('wsTabs');
    tabs.innerHTML = WS_CATS.map(c=>`<button data-w="${c.k}" class="${c.k===wsCat?'on':''}"><i>${c.i}</i>${c.n}</button>`).join('');
    tabs.querySelectorAll('button').forEach(b=> b.onclick = ()=>{ wsCat = b.dataset.w; wsPaint(); });
    const grid = document.getElementById('wsGrid');
    const cur = outfitIdx(AV);
    const items = OUTFIT_LIST.map((o,i)=>({o,i})).filter(x=>x.o.t === wsCat && !x.o.hide);
    if(!items.length){
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:#8A6A3C;font-weight:700;font-size:13px;font-family:inherit;padding:26px 0">这个等级还没有服装</div>';
      return;
    }
    grid.innerHTML = items.map(({o,i})=>{
      const locked = !outfitOwned(o);
      return `<div class="wsCell ${cur===i?'on':''}${locked?' locked':''}" data-o="${i}">
      <img src="${outfitFullURL(i)}" alt=""><div class="nm2">${o.n}${locked?' 🔒':''}</div>
      <span class="tierBadge t${o.t}">${o.t}</span>${locked?`<div class="lockTip">未解锁 ${skinPriceOf(o)}币</div>`:''}</div>`;}).join('');
    grid.querySelectorAll('.wsCell').forEach(el=>{
      const idx = +el.dataset.o;
      el.onclick = ()=>{
        const o = OUTFIT_LIST[idx] || {};
        if(!outfitOwned(o)){
          toastOr(`「${o.n}」还没解锁，网购商店 ${skinPriceOf(o)} 灵犀币`);
          document.getElementById('wardScr').classList.remove('on');
          if(window.__openShop) window.__openShop();
          return;
        }
        AV.outfit = idx; ensureOutfit(o.k).then(()=>wsRefreshChar());
        saveAvatar(); wsPaint(); wsRefreshChar(); };
    });
  }
  function paintSwords(){
    const box = document.getElementById('wsSwords');
    if(!box) return;
    const defs = window.LINGXI_SWORDS || [];
    const cur = window.__swordKey ? window.__swordKey() : 'a';
    box.innerHTML = '<div class="ttl">脚下飞剑</div>' + defs.map(d=>`
      <div class="wsSword ${d.k===cur?'on':''}" data-k="${d.k}">
        <span class="eq">已装备</span>
        <img src="${d.src}" alt=""><div class="nm">${d.n}</div>
      </div>`).join('');
    box.querySelectorAll('.wsSword').forEach(el=> el.onclick = ()=>{
      if(window.__setSword) window.__setSword(el.dataset.k);
      paintSwords();
    });
  }
  window.__openWard = ()=>openWardScr();
  function openWardScr(){
    document.getElementById('wsNick').textContent = state.nickname || '我';
    document.getElementById('wsRoomNo').textContent = state.user.room ? ('房间 ' + state.user.room) : '还没入住';
    const cn = document.getElementById('coinNum');
    document.getElementById('wsCoinNum').textContent = cn ? cn.textContent : '0';
    const ico = document.querySelector('.coinIco');
    if(ico) document.getElementById('wsCoinIco').src = ico.src;
    document.getElementById('wardScr').classList.add('on');
    wsPaint(); wsRefreshChar(); paintSwords();
  }
  document.getElementById('wsClose').addEventListener('click', ()=> document.getElementById('wardScr').classList.remove('on'));
  document.getElementById('wsSave').addEventListener('click', ()=>{
    document.getElementById('wardScr').classList.remove('on');
    toastOr('已保存，角色已经换成新样子');
  });

  function openWard(){
    // 第 37 版：衣柜统一走全屏换装界面，按 S/A/B/C/D 分级选整套服装
    openWardScr();
  }
  function renderWard(){ /* 旧的分栏渲染已废弃，统一由 wsPaint 处理 */ }
  window.__lxState = () => Object.assign({}, (state && state.avatar) || {}, AV || {});
  window.__setOutfit = i => { AV.outfit = +i; return ensureOutfit((OUTFIT_LIST[+i]||{}).k).then(()=>{ saveAvatar(); applyMe(); if(floorS.classList.contains('on')) paintFloor(); return outfitIdx(AV); }); };
  function saveAvatar(){
    /* 第 68 版：本地存档里如果留着没解锁的皮肤，自动回落成默认款 */
    try{ if(!outfitOwned(OUTFIT_LIST[outfitIdx(AV)])) AV.outfit = 0; }catch(e){}
    try{ localStorage.setItem(AV_KEY, JSON.stringify(AV)); }catch(e){}
    $('#hAva').src = avatarUrl();
    setBodyAvatar(meBody, Object.assign({}, state.avatar||{}, AV), 0);
    if(floorS.classList.contains('on')) setBodyAvatar($('#floorMe'), Object.assign({}, state.avatar||{}, AV), 0);
    if(TOKEN){
      api('POST','/me/avatar', Object.assign({}, AV)).then(d=>{
        if(d && d.user && d.user.avatar) state.avatar = d.user.avatar;
        /* 换完装马上把新外观心跳出去，别人这一秒就跟着变 */
        if(window.__presenceNow) window.__presenceNow();
      }).catch(()=>{ try{ if(window.__presenceNow) window.__presenceNow(); }catch(e){} });
    }
  }

  /* 物业：买种子 */
  window.__openProperty = (cb)=>openProperty(cb);
  function openProperty(onBought){
    const list = CROP_KEYS.map(k=>{ const c = CROPS[k];
      return `<div class="buyCell" data-k="${k}">
        <div class="ic">${CROP_EMOJI[k]}</div>
        <b>${c.name}种子</b>
        <i>${c.total<90 ? c.total+' 秒' : Math.round(c.total/60)+' 分钟'}</i>
        <em>${c.seed} 币/颗</em>
        <span class="buyStock">库存 ${seedsOf(k)}</span>
      </div>`; }).join('')
      + `<div class="buyCell waterCell" id="buyWaterCell">
        <div class="ic">🚿</div>
        <b>自动浇水</b>
        <i>作物永远水润</i>
        <em>${AUTO_WATER() ? '已拥有 ×' + (state.tools.autoWater|0) : '道具'}</em>
        <span class="specialPrice">${AUTO_WATER() ? '已生效' : '活动获取'}</span>
      </div>`;
    const body = panel('物业 · 买种子', `<div class="buyGrid">${list}</div>
      <div class="tipBox" id="propTip">当前余额 ${fmtCoin(state.coins||0)} 灵犀币。点一种种子选数量，一次最多买 99 颗，买下的种子放进背包，去阳台点空花盆就能种。</div>
      <div class="qtyRow" id="propQty"></div>`,
      '种子买进背包，随时能种');
    $$('#sheetPanel .buyCell').forEach(el=>{
      el.onclick = ()=>{
        if(el.id === 'buyWaterCell'){
          toast(AUTO_WATER() ? '已拥有自动浇水：所有作物永久保持 100% 水分，也不用再点浇水 🌊'
                             : '自动浇水是活动道具，参与活动就能获得，拿到后作物永远水润 🎁');
          return;
        }
        const k = el.dataset.k, c = CROPS[k];
        $('#propTip').textContent = `${c.name}种子 ${c.seed} 币/颗，挑个数量：`;
        const qty = [1,10,50,99];
        $('#propQty').innerHTML = qty.map(n=>{
          const ok = (state.coins||0) >= c.seed*n;
          return `<button class="qtyBtn" data-n="${n}" ${ok?'':'disabled'}>买 ${n} 颗 · ${c.seed*n} 币</button>`;
        }).join('');
        $$('#propQty .qtyBtn').forEach(b=>{
          b.onclick = async ()=>{
            b.disabled = true;
            const n = +b.dataset.n;
            const ok = await buySeed(k, n, onBought);
            if(!ok){ b.disabled = false; return; }
            if(onBought){ closeSheet(); }
            else { setTimeout(()=>openProperty(), 120); }
          };
        });
      };
    });
  }

  /* 排行榜 */
  async function openRankPanel(){
    const body = panel('排行榜', '<div class="sub" id="rankSub">正在读取…</div>', '按展示栏最高分排');
    try{
      const d = await api('GET','/rank?crop=cabbage');
      const list = (d.list||[]).slice(0, 20);
      $('#rankSub').outerHTML = list.length ? list.map((r,i)=>`
        <div class="listRow"><b>${i+1}. ${r.nickname||r.name||'住户'}</b>
          <span>${r.room||''}</span><em>${r.score||0}</em></div>`).join('')
        : '<div class="sub">还没有人上榜，快去种一颗吧。</div>';
    }catch(e){
      const s = document.getElementById('rankSub');
      if(s) s.textContent = '排行榜读取失败：' + (e.message || '网络问题');
    }
    const btn = document.getElementById('pClose');
    if(btn) btn.onclick = ()=>closeSheet(true);
  }

  /* 邮件 */
  function openMailPanel(){
    if(window.__openMail) return window.__openMail();
    panel('邮件', `
      <div class="listRow"><b>欢迎来到灵犀公寓</b><span>系统</span><em>已读</em></div>
      <div class="listRow"><b>保卫公寓玩法预告</b><span>系统</span><em>已读</em></div>
      <div class="tipBox">暂时还没有新邮件。充值兑换码可在活动或邮件中获得，在「个人资料」里兑换。</div>`, '系统通知与奖励发放');
  }

  /* 好友 */
  async function openFriendPanel(){
    panel('好友', '<div class="sub" id="frdSub">正在读取…</div>', '好友可以互相串门、偷菜');
    try{
      const d = await api('GET','/friends');
      const fr = d.friends||[], inc = d.incoming||[];
      let html = '';
      if(fr.length) html += fr.map(f=>`<div class="listRow"><b>${f.nickname||f.room||'住户'}</b><span>${f.room||''}</span><em>好友</em></div>`).join('');
      if(inc.length) html += inc.map(f=>`<div class="listRow"><b>${f.nickname||f.room}</b><span>想加你为好友</span>
        <em><button class="gxBtn" data-acc="${f.uid||f.room}" style="width:auto;margin:0;padding:4px 10px;font-size:12px">同意</button></em></div>`).join('');
      if(!html) html = '<div class="sub">还没有好友，去走廊点别人家的门加一个吧。</div>';
      const s = document.getElementById('frdSub');
      s.outerHTML = html;
      $$('#sheetPanel button[data-acc]').forEach(b=>{
        b.onclick = async ()=>{
          try{
            const r = await api('POST','/friends/respond',{uid:b.dataset.acc, accept:true});
            toastOr('已同意'); closeSheet(true); openFriendPanel();
          }catch(e){ toastOr(e.message||'操作失败'); }
        };
      });
    }catch(e){
      const s = document.getElementById('frdSub');
      if(s) s.textContent = '好友读取失败：' + (e.message || '网络问题');
    }
  }

  /* 顶栏按钮 */
  $('#hMe').addEventListener('click', openProfilePanel);
  /* 第 74 版：右侧新增「兑换」入口，直接打开设置面板并定位到兑换码输入框 */
  function openRedeemPanel(){
    $('#setSound').textContent = '音效：' + ((state && state.muted) ? '关' : '开');
    openSheet('#sheetSet');
    setTimeout(function(){
      var i = document.getElementById('setCode');
      if(i){ try{ i.focus(); }catch(_){} try{ i.scrollIntoView({block:'center'}); }catch(_){} }
    }, 150);
  }
  window.__openRedeem = openRedeemPanel;
  $('#hBag').addEventListener('click', openBag);
  $('#hWard').addEventListener('click', ()=>{ if(state.nickname || state.hasChar !== false) openWardScr(); else openWard(); });
  $('#hProp').addEventListener('click', ()=>openProperty());
  $('#hRank').addEventListener('click', ()=>{ if(typeof openRank==='function') openRank(); else openRankPanel(); });
  $('#hMail').addEventListener('click', ()=>{ if(typeof openMail==='function') openMail(); else openMailPanel(); });
  $('#hFriend').addEventListener('click', ()=>{ if(typeof openFriends==='function') openFriends(); else openFriendPanel(); });
  $('#hShop').addEventListener('click', ()=>{ if(window.__openShop) window.__openShop(); });

  document.addEventListener('click', (e)=>{
    const t = e.target.closest && e.target.closest('#roomHome');
    if(!t) return;
    if(visiting){ window.__showHall && window.__showHall(); return; }
    const f = state.user.room ? Math.floor(Number(state.user.room)/100) : 0;
    const di = state.user.room ? (Number(state.user.room) % 100) - 1 : 0;   // 201 → 第 1 扇门
    if(f>=1 && f<=6 && typeof window.__openFloor === 'function') window.__openFloor(f, di);
    else window.__showHall && window.__showHall();
  });

  /* 后院按钮：暂时只是提示 */
  document.addEventListener('click', (e)=>{
    const t = e.target.closest && e.target.closest('#toYard');
    if(t) toastOr('暂未开启，敬请期待');
  });

  /* 包装老 show()：切到房间/阳台等老界面时，把大堂/走廊关掉并收起摇杆 */
  if(typeof window.show === 'function'){
    const _show = window.show;
    window.show = function(){
      const r = _show.apply(this, arguments);
      hall.classList.remove('on');
      floorS.classList.remove('on');
      syncJoy();
      return r;
    };
  }

  /* 老逻辑：入住成功后回大堂 */
  if(typeof window.toast === 'function' && !window.toast.__wrapped){
    const oldToast = window.toast;
    const wrapped = function(msg){
      const r = oldToast.apply(this, arguments);
      if(/入住成功/.test(String(msg||''))){
        setTimeout(()=>{
          const b = document.getElementById('lobbyBack'); if(b) b.remove();
          show('room');
        }, 400);
      }
      return r;
    };
    wrapped.__wrapped = true;
    window.toast = wrapped;
  }

  /* 启动 */
  charAssetsReady.then(()=>{
    $('#hAva').src = avatarUrl();
    if(createS.classList.contains('on')){ renderPreview(); renderCreate(); }
    if(typeof applyMe === 'function') applyMe();
    if(typeof wsRefreshChar === 'function' && document.getElementById('wardScr').classList.contains('on')) wsRefreshChar();
  });
  gate.classList.add('on');
  /* 不在登录门预请求 /me：进游戏时校验，少一次往返，加载更快 */
})();


/* ================= 后院战斗 + 异变闪卡 + 星级合成 + 全场广播（第 58 版） ================= */
(function(){
  const $  = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const YB = window.LINGXI_YARD_ASSETS || {};
  const ICON  = { cabbage: YB.i_cabbage, potato: YB.i_potato, tomato: YB.i_tomato };
  const MICON = { cabbage: YB.i_mjade,   potato: YB.i_mcrystal, tomato: YB.i_mflame };
  const CNAME = { cabbage:'白菜', potato:'土豆', tomato:'番茄' };
  const MNAME = { cabbage:'翡翠白菜', potato:'水晶土豆', tomato:'烈焰番茄' };
  /* 导出给顶层（资料卡 / 属性弹窗）用，必须放在 const 声明之后，否则 TDZ 报错会让整个后院模块失效 */
  window.__lxIcons = MICON;
  window.__lxMutNames = MNAME;
  const SKILLNAME = { cabbage:'阳光普照', potato:'坚固防御', tomato:'烈焰火球' };
  const SPECIAL = { cabbage:'生命回流', potato:'荆棘壁垒', tomato:'末日审判' };
  window.__lxSpecialNames = SPECIAL;

  const API = String((new URLSearchParams(location.search).get('api') || window.LINGXI_API || '')).replace(/\/+$/,'');
  const TOK = () => localStorage.getItem('lingxi_token') || '';
  /* 与主线同一套 RPC：接口名 / 方法 / 令牌都塞进 POST body（网关会丢掉路径和头部） */
  async function api(path, method, body){
    const payload = Object.assign({}, (body && typeof body === 'object') ? body : {}, { r: path, m: method || 'GET' });
    if (TOK()) payload.t = TOK();
    const r = await fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const d = await r.json().catch(()=>({}));
    if (!r.ok || (d && d.ok === false)) throw new Error((d && (d.message || d.msg)) || (d && d.error) || '请求失败');
    return d.data !== undefined ? d.data : d;
  }

  /* ---------------- 战力 ---------------- */
  const bandOf = s => Math.max(1, Math.min(10, Math.floor((+s||0) / 100000) + 1));
  const bandCoef = s => { const b = bandOf(s); return b <= 1 ? 1 : 1 + 0.5 * (b - 1); };  // 10万=1.0，20万=1.5 …
  const STAR_MUL = [0, 1.00, 1.15, 1.30, 1.45, 1.60];
  window.__lxMutStats = stats;
  function stats(score, star){
    const s = +score || 0, st = Math.max(1, Math.min(5, +star || 1));
    const k = bandCoef(s) * STAR_MUL[st];
    return {
      atk: Math.round((10 + s / 100) * k),
      def: Math.round((5  + s / 200) * k),
      hp:  Math.round((50 + s / 20)  * k),
      coef: +bandCoef(s).toFixed(2), starMul: STAR_MUL[st], star: st
    };
  }
  function skillText(crop, star, score){
    const st = Math.max(1, Math.min(5, star || 1));
    if (crop === 'cabbage'){
      const heal = st >= 5 ? 20 : (st >= 3 ? 15 : 10);
      return `每 3 回合恢复全队 ${heal}% 血量`;
    }
    if (crop === 'potato'){
      if (st >= 5) return '每 3 回合全队减伤 50%，持续 3 回合';
      if (st >= 3) return '每 4 回合全队减伤 35%，持续 2 回合';
      return '每 4 回合全队减伤 25%，持续 2 回合';
    }
    if (st >= 5) return '每 3 回合火球 300% 攻击 + 焦土（减疗 50%）';
    if (st >= 3) return '每 4 回合火球 200% 攻击 + 灼烧';
    return '每 5 回合火球 150% 攻击';
  }
  const hasSpecial = m => (+m.score > 700000) && (+m.star >= 5);
  window.__lxHasSpecial = hasSpecial;

  /* ---------------- 数据 ---------------- */
  const Y = {
    on:false, muts:[], team:[null,null], teamHp:[0,0], teamMax:[0,0], down:[0,0],
    shields:[0,0], healDown:[0,0], burn:[], dmg:0, round:0, startAt:0, timer:null,
    zombies:[], meName:'我', meImg:'', rank:[], champ:null, lastT:0, usedUlt:[false,false]
  };
  const RANK_KEY = 'lingxi_dmg_rank_v2';
  const BY_KEY = 'lingxi_yard_used_v1';

  function loadRank(){
    let list = null;
    try{ list = JSON.parse(localStorage.getItem(RANK_KEY) || 'null'); }catch(e){}
    /* 第 75 版：后院输出只算真实玩家，不再用 NPC 占位把榜单补齐 */
    if (!Array.isArray(list)) list = [];
    return list.filter(r => r && !r.npc);
  }
  function saveRank(){
    try{ localStorage.setItem(RANK_KEY, JSON.stringify(Y.rank.slice(0, 12))); }catch(e){}
  }

  async function loadMuts(){
    if (!API || !TOK()) { Y.muts = demoMuts(); return; }
    try{
      const d = await api('/mutations');
      Y.muts = (d.list || []).map(m => ({ id:m.id, crop:m.crop, score:+m.score||0, star:+m.star||1 }));
    }catch(e){ if (!Y.muts.length) Y.muts = demoMuts(); }
  }
  function demoMuts(){
    return [
      { id:'demo1', crop:'tomato',  score: 812000, star: 5 },
      { id:'demo2', crop:'cabbage', score: 365400, star: 3 },
      { id:'demo3', crop:'potato',  score: 128900, star: 2 }
    ];
  }

  /* ---------------- 战斗 ---------------- */
  const ZDEF = 15;
  const dmgTo = (atk, def) => Math.max(1, Math.round(atk * 100 / (100 + (def || 0))));

  const ZHP = 50000;                      // 僵尸血量固定，不随回合变化
  function zombieHp(){ return ZHP; }

  const ZANCHOR = [
    { x: 34, top: 46, s: 1.02 },
    { x: 46, top: 24, s: 0.86 },
    { x: 57, top: 50, s: 1.10 },
    { x: 66, top: 20, s: 0.82 },
    { x: 75, top: 44, s: 1.00 },
    { x: 82, top: 22, s: 0.78 },
    { x: 87, top: 50, s: 1.06 },
    { x: 92, top: 30, s: 0.86 }
  ];
  function spawnZombie(i){
    const a = ZANCHOR[i % ZANCHOR.length];
    const jx = (Math.random() - .5) * 8, jt = (Math.random() - .5) * 8;
    return { id: 'z'+Y.round+'_'+i, hp: zombieHp(), max: zombieHp(),
             top: a.top + jt, scale: a.s * (0.94 + Math.random()*0.12), x: Math.max(0, Math.min(88, a.x + jx)) };
  }

  function ensureZombies(){
    while (Y.zombies.length < ZANCHOR.length){
      Y.zombies.push(spawnZombie(Y.zombies.length));
    }
  }

  function paintZombies(){
    const box = $('#yZombs'); if (!box) return;
    box.innerHTML = Y.zombies.map((z, i) => {
      const pct = Math.max(0, Math.min(100, z.hp / z.max * 100));
      return `<div class="zom" data-z="${i}" style="left:${z.x}%;top:${z.top}%;width:${Math.round(84*z.scale)}px">
        <div class="zhp"><i style="width:${pct}%"></i></div>
        <img src="${YB.zomb || ''}" alt="" style="width:100%;display:block">
      </div>`;
    }).join('');
  }

  function potCenter(slot){
    const pot = document.querySelector(`#yPots .yPot[data-slot="${slot}"]`);
    if (!pot) return null;
    const r = pot.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + 4 };
  }
  function fx(slot, type){
    const c = potCenter(slot); if (!c) return;
    const el = document.createElement('div');
    el.className = 'fx ' + (type === 'atk' ? 'fxAtk' : type === 'def' ? 'fxDef' : 'fxHeal');
    el.style.left = c.x + 'px'; el.style.top = c.y + 'px';
    if (type === 'heal'){
      ['✚','✚','✚'].forEach((t, i) => {
        const i2 = document.createElement('i');
        i2.textContent = t;
        i2.style.left = (i * 22 - 2) + 'px';
        i2.style.top = (i % 2 ? 30 : 62) + 'px';
        i2.style.animationDelay = (i * 0.1) + 's';
        el.appendChild(i2);
      });
    } else if (type === 'def'){
      el.textContent = '🛡';
      el.appendChild(document.createElement('i'));
    } else {
      el.textContent = '💥';
    }
    document.getElementById('yard').appendChild(el);
    setTimeout(() => el.remove(), 1000);
  }
  function flyText(x, y, txt, color){
    const el = document.createElement('div');
    el.className = 'fly'; el.textContent = txt;
    el.style.left = x + 'px'; el.style.top = y + 'px';
    if (color) el.style.color = color;
    $('#yard').appendChild(el);
    setTimeout(()=>el.remove(), 900);
  }

  function hitZombie(idx, dmg, from){
    const z = Y.zombies[idx]; if (!z) return;
    z.hp -= dmg;
    Y.dmg += dmg;
    const el = $(`#yZombs .zom[data-z="${idx}"]`);
    if (el){
      el.classList.add('hit'); setTimeout(()=>el.classList.remove('hit'), 240);
      const r = el.getBoundingClientRect();
      flyText(r.left + r.width/2, r.top + 10, '-' + fmt(dmg), '#FFE45E');
    }
    if (z.hp <= 0){
      Y.zombies[idx] = spawnZombie(idx);
    }
    paintZombies();
  }

  function zombieAttack(){
    if (Y.round % 3 !== 1) return;               // 每 3 回合僵尸发力一次
    const alive = [0,1].filter(i => Y.team[i] && Y.teamHp[i] > 0);
    if (!alive.length) return;
    const minuteCoef = Math.min(0.5, Math.floor((Date.now() - Y.startAt) / 60000) * 0.05);
    const rate = 0.30 + minuteCoef;
    const hits = 1 + (Y.round % 3 === 0 ? 1 : 0);
    for (let k = 0; k < hits; k++){
      const slot = alive[Math.floor(Math.random() * alive.length)];
      let dmg = Math.round(Y.teamMax[slot] * rate);
      if (Y.shields[slot] > 0) dmg = Math.round(dmg * (1 - Y.shields[slot]));
      Y.teamHp[slot] = Math.max(0, Y.teamHp[slot] - dmg);
      paintTeamHp();
      const pot = $(`#yPots .yPot[data-slot="${slot}"]`);
      if (pot){
        const r = pot.getBoundingClientRect();
        flyText(r.left + r.width/2, r.top - 4, '-' + fmt(dmg), '#FF9A9A');
      }
      if (Y.teamHp[slot] <= 0){
        const m = Y.team[slot];
        if (m){
          Y.down[slot] = 6;                       // 重伤退场，6 回合后归队
          Y.grave = Y.grave || {}; Y.grave[m.id] = 6;
          toastMsg(`${MNAME[m.crop]} 重伤退场，6 回合后归队`);
          paintPots();
        }
      }
    }
  }

  function teamHeal(pct, slot){
    let total = 0;
    for (let i = 0; i < 2; i++){
      if (!Y.team[i] || Y.teamHp[i] <= 0) continue;
      const before = Y.teamHp[i];
      Y.teamHp[i] = Math.min(Y.teamMax[i], Y.teamHp[i] + Math.round(Y.teamMax[i] * pct / 100));
      total += Y.teamHp[i] - before;
    }
    paintTeamHp();
    return total;
  }

  function tickRound(){
    if (!Y.on) return;
    Y.round++;
    /* 榜一形象 / 花盆作物要跟着线上数据走：大约每 8 秒静默刷一次今日榜 */
    Y.rankTick = (Y.rankTick || 0) + 1;
    if (Y.rankTick % 8 === 0 && rankDay === 'today' && !Y.syncing){
      Y.syncing = true;
      syncRank('today').finally(()=>{ Y.syncing = false; });
    }
    $('#yRound').textContent = Y.round;

    // 护盾 / 减疗 计时
    for (let i = 0; i < 2; i++){
      if (Y.shields[i] > 0) Y.shields[i] = Math.max(0, Y.shields[i]);   // 速率由盾表另存
    }
    Y.grave = Y.grave || {};
    Object.keys(Y.grave).forEach(function(id){ if (Y.grave[id] > 0) Y.grave[id]--; if (Y.grave[id] <= 0) delete Y.grave[id]; });
    Y.shieldTurns = Y.shieldTurns || [0,0];
    for (let i = 0; i < 2; i++){
      if (Y.shieldTurns[i] > 0){
        Y.shieldTurns[i]--;
        /* 第 82 版：盾的回合数归零必须同时把减伤清掉，否则减伤会永久挂着 */
        if (Y.shieldTurns[i] <= 0) Y.shields[i] = 0;
      }
    }
    for (let i = 0; i < 2; i++){
      if (Y.team[i] && Y.teamHp[i] <= 0 && Y.down[i] > 0){
        Y.down[i]--;
        if (Y.down[i] === 0){
          /* 第 79 版：归队直接满血，不再只回一半 */
          Y.teamHp[i] = Y.teamMax[i];
          if (Y.grave && Y.team[i]) delete Y.grave[Y.team[i].id];
          toastMsg(`${MNAME[Y.team[i].crop]} 满血归队`);
          paintPots();
        }
      }
    }

    // 上阵作物行动
    let healSeen = 0;
    for (let i = 0; i < 2; i++){
      const m = Y.team[i];
      if (!m || Y.teamHp[i] <= 0) continue;
      const st = stats(m.score, m.star);
      const st5 = m.star >= 5, spec = hasSpecial(m);
      let skillCast = false;

      if (m.crop === 'cabbage'){
        if (Y.round % 3 === 0){
          skillCast = true;
          let pct = st5 ? 20 : (m.star >= 3 ? 15 : 10);
          if (!st5 && healSeen > 0) pct = pct / 2;      // 同名递减
          if (!st5) healSeen++;
          const healed = teamHeal(pct, i);
          for (let j = 0; j < 2; j++) if (Y.team[j] && Y.teamHp[j] > 0) fx(j, 'heal');
          if (spec && healed > 0){                       // 生命回流：溢出转攻击
            Y.overflowAtk = (Y.overflowAtk || 0) + Math.round(healed * 0.5);
          }
          const pot = $(`#yPots .yPot[data-slot="${i}"]`);
          if (pot){ const r = pot.getBoundingClientRect(); flyText(r.left + r.width/2, r.top, '全队 +' + pct + '%', '#9BF2A6'); }
        }
      } else if (m.crop === 'potato'){
        const every = st5 ? 3 : 4;
        if (Y.round % every === 0){
          skillCast = true;
          const cut = st5 ? 0.50 : (m.star >= 3 ? 0.35 : 0.25);
          const dur = st5 ? 3 : 2;
          for (let j = 0; j < 2; j++){ if (Y.team[j] && Y.teamHp[j] > 0){ Y.shields[j] = cut; Y.shieldTurns[j] = dur; fx(j, 'def'); } }
          const pot = $(`#yPots .yPot[data-slot="${i}"]`);
          if (pot){ const r = pot.getBoundingClientRect(); flyText(r.left + r.width/2, r.top, '减伤 ' + Math.round(cut*100) + '%', '#9FD6FF'); }
        }
      } else if (m.crop === 'tomato'){
        const every = st5 ? 3 : (m.star >= 3 ? 4 : 5);
        if (Y.round % every === 0){
          const mul = st5 ? 3.0 : (m.star >= 3 ? 2.0 : 1.5);
          const base = st.atk * mul;
          fx(i, 'atk');
          for (let z = 0; z < Y.zombies.length; z++) hitZombie(z, dmgTo(base, ZDEF), i);
          const pot = $(`#yPots .yPot[data-slot="${i}"]`);
          if (pot){ const r = pot.getBoundingClientRect(); flyText(r.left + r.width/2, r.top, '🔥 火球', '#FFB45E'); }
        } else {
          attackOne(i, st);
        }
      } else {
        attackOne(i, st);
      }

      /* 第 82 版：白菜 / 土豆在非技能回合也要攻击。
         技能回合按技能效果结算（治疗、减伤不带攻击），非技能回合才补一次普攻。 */
      if ((m.crop === 'cabbage' || m.crop === 'potato') && !skillCast){
        attackOne(i, st);
      }
    }

    zombieAttack();
    paintRank();
    if (Y.round % 5 === 0){ saveRank(); reportOut(); }
  }

  function attackOne(slot, st){
    if (!Y.zombies.length) return;
    const idx = Math.floor(Math.random() * Y.zombies.length);
    const bonus = Y.overflowAtk || 0;
    fx(slot, 'atk');
    hitZombie(idx, dmgTo(st.atk + bonus, ZDEF), slot);
  }

  /* ---------------- 界面绘制 ---------------- */
  const fmt = n => {
    n = Math.round(+n || 0);
    if (n >= 100000000) return (n/100000000).toFixed(2) + '亿';
    if (n >= 10000) return (n/10000).toFixed(1) + '万';
    return String(n);
  };

  function paintPots(){
    const box = $('#yPots'); if (!box) return;
    box.innerHTML = [0,1].map(i => {
      const m = Y.team[i];
      /* 上场的都是异变作物，图标必须用异变体（不是普通作物） */
      const icon = m ? (MICON[m.crop] || ICON[m.crop] || '') : '';
      const hpPct = m ? Math.max(0, Math.round(Y.teamHp[i] / Math.max(1, Y.teamMax[i]) * 100)) : 0;
      const dead = m && Y.teamHp[i] <= 0;
      return `<div class="yPot" data-slot="${i}">
        <img src="${i === 0 ? (YB.potA||'') : (YB.potB||'')}" alt="">
        ${m ? `<img class="plant${dead?' dead':''}" src="${icon}" alt="">` : `<div class="empty">放作物</div>`}
        ${m ? `<div class="hp"><i style="width:${hpPct}%"></i></div>` : ''}
        ${dead ? `<div class="revive">${Y.down[i]} 回合归队</div>` : ''}
      </div>`;
    }).join('');
  }

  function paintTeamHp(){
    $$('#yPots .yPot').forEach(p => {
      const i = +p.dataset.slot;
      const bar = p.querySelector('.hp i');
      if (bar) bar.style.width = Math.max(0, Math.round(Y.teamHp[i] / Math.max(1, Y.teamMax[i]) * 100)) + '%';
    });
  }

  function rankRow(r, no, extra){
    return `<div class="row${no===1?' top':''}${extra||''}">
      <div class="no">${no}</div>
      <div class="nm">${r.me ? '我' : r.name}</div>
      <div class="dm">${fmt(r.dmg)}</div>
    </div>`;
  }

  function paintRank(){
    const meRow0 = Y.rank.find(x => x.me);
    if (meRow0 && rankDay === 'today'){
      meRow0.dmg = Y.dmg;
      meRow0.avatar = state.avatar || meRow0.avatar || null;
      meRow0.crops = [0,1].map(i => (Y.team[i] ? { crop: Y.team[i].crop, star: Y.team[i].star, score: Y.team[i].score } : null));
      meRow0.crop = (Y.team[0] && Y.team[0].crop) || meRow0.crop || 'tomato';
    }
    const list = Y.rank.slice().sort((a,b) => b.dmg - a.dmg);
    const top = list.slice(0, 5);
    const meIdx = list.findIndex(r => r.me);
    let rows = top.map((r, i) => rankRow(r, i + 1, '')).join('');
    /* 自己没进前五时单独补一行，名次真实，数字跟着战斗实时跳 */
    if (meIdx >= 5) rows += rankRow(list[meIdx], meIdx + 1, ' below');
    $('#yRankList').innerHTML = rows || '<div class="yRankEmpty" style="padding:14px 10px;font-size:12px;opacity:.75;line-height:1.6">还没有人打出伤害，来打第一场，榜上就是你</div>';
    $('#yDmg').textContent = fmt(Y.dmg);
    /* 榜一只认真实玩家：NPC 占位只用来把列表补满，不能抢榜一的位子 */
    const realRows = list.filter(r => !r.npc);
    Y.champ = realRows[0] || list[0] || null;
    paintChamp();
  }

  /* 线上榜：今日（12:00–22:00 伤害总和）/ 昨日 */
  let rankDay = 'today';
  async function syncRank(day){
    rankDay = (day === 'yesterday' ? 'yesterday' : 'today');
    if (!API || !TOK()) return;
    try{
      const d = await api('/yard/rank' + (rankDay === 'yesterday' ? '?day=yesterday' : ''), 'GET');
      syncRank._open = !!(d && d.open);
      syncRank._date = (d && d.date) || '';
      const rg = document.getElementById('yRankRange');
      if (rg) rg.textContent = rankDay === 'yesterday' ? ((d && d.date) || '昨日') : (d && d.open ? '12:00–22:00' : '12:00–22:00 暂停计入');
      const mine = { name:'我', dmg:0, me:true, crop:'tomato' };
      const rows = (d && d.list ? d.list : []).map(r => ({
        name: r.name || '住户', dmg: +r.dmg || 0, me: !!r.me,
        avatar: r.avatar || null, crops: Array.isArray(r.crops) ? r.crops : null, vip: +r.vip || 0
      }));
      const i = rows.findIndex(r => r.me);
      if (i >= 0){ rows[i].name = '我'; } else rows.push(mine);
      /* 第 75 版：不再用 NPC（青禾/阿糯/小满/拾光）占位，榜单就是真实玩家输出 */
      if (rankDay === 'today'){
        /* 今天已有累计伤害时，把它并进本场数值，避免一进后院我的输出被清成 0 */
        const srv = +((d && d.myDmg) || 0);
        if (srv > 0 && Y.dmg < srv){ Y.dmg = srv; lastSent = srv; }
        const m0 = rows.find(r => r.me); if (m0) m0.dmg = Y.dmg;
      }
      Y.rank = rows;
      paintRank();
    }catch(e){}
  }

  let lastReport = 0, lastSent = 0;
  function reportOut(force){
    if (!API || !TOK() || !Y.dmg) return;
    const delta = Y.dmg - lastSent;
    if (delta <= 0) return;
    const now = Date.now();
    if (!force && now - lastReport < 4000) return;
    lastReport = now; lastSent = Y.dmg;
    api('/yard/report', 'POST', { delta }).catch(() => { lastSent -= delta; });
  }

  /* 第 67 版：光粒子（替代彩虹光轮）。用固定种子生成，重绘时位置不跳 */
  function particleHtml(n, seed){
    let r = seed * 9176 + 13, out = '';
    const rnd = ()=>{ r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; };
    const COLORS = ['#FFE9A8', '#FFD27A', '#CFE9FF', '#FFD9EC'];
    for (let i = 0; i < n; i++){
      const x = (4 + rnd() * 92).toFixed(1);           // 横向位置 %
      const y = (22 + rnd() * 78).toFixed(1);          // 起点（覆盖整个人物/花盆，往上飘）
      const s = (3.2 + rnd() * 3.4).toFixed(1);        // 粒子大小
      const t = (3.4 + rnd() * 3).toFixed(2);          // 单颗周期
      const d = (rnd() * 3.8).toFixed(2);              // 错相
      const dx = ((rnd() * 2 - 1) * 18).toFixed(0);    // 横向漂移
      const c = COLORS[(rnd() * COLORS.length) | 0];
      out += `<i style="--x:${x}%;--y:${y}%;--s:${s}px;--t:${t}s;--d:${d}s;--dx:${dx}px;--c:${c}"></i>`;
    }
    return `<span class="pFx">${out}</span>`;
  }

  function paintChamp(){
    const c = Y.champ || null;
    const box = $('#yChamp'); if (!box) return;
    /* 榜一是别人时用他自己的形象（换装后下一次刷新即变）；没有真人上榜时用自己的形象占位并写“还没有人” */
    const hero = !c ? (YB.hero || '')
      : (c.me ? (YB.hero || '')
      : (c.avatar ? cardHeroSrc(c.avatar) : (window.__yardNpcHero || YB.hero || '')));
    /* 两个花盆的作物也按榜一真实上场的异变作物显示 */
    const cr = Array.isArray(c.crops) ? c.crops : null;
    const c1 = (cr && cr[0] && cr[0].crop) || (c && c.crop) || 'tomato';
    const c2 = (cr && cr[1] && cr[1].crop) || (c && c.crop2) || (c && c.crop) || 'cabbage';
    /* 第 67 版：不再每次整块重建。粒子元素重建会让动画从头开始（还带延迟 → 一直看不见），
       所以结构只建一次，之后只替换图片和文字 */
    if (!box.querySelector('.grp')){
      box.innerHTML = `
        <div class="grp">
          <div class="hCard"><img class="hero" src="${hero}" alt="">${particleHtml(18,1)}</div>
          <div class="cpot"><img src="${YB.potA||''}" alt=""><img class="plant" src="${MICON[c1]||''}" alt="">${particleHtml(12,2)}</div>
          <div class="cpot"><img src="${YB.potB||''}" alt=""><img class="plant" src="${MICON[c2]||''}" alt="">${particleHtml(12,3)}</div>
        </div>
        <div class="plate"></div>`;
    }
    const setSrc = (img, src)=>{ if (img && src && img.getAttribute('src') !== src) img.src = src; };
    setSrc(box.querySelector('.hCard img.hero'), hero);
    const pots = box.querySelectorAll('.cpot');
    if (pots[0]){ setSrc(pots[0].querySelector('img'), YB.potA || ''); setSrc(pots[0].querySelector('img.plant'), MICON[c1] || ''); }
    if (pots[1]){ setSrc(pots[1].querySelector('img'), YB.potB || ''); setSrc(pots[1].querySelector('img.plant'), MICON[c2] || ''); }
    const plate = box.querySelector('.plate');
    if (plate){
      const txt = c ? `<b>👑 榜一</b>· ${c.me ? '我' : c.name} · ${fmt(c.dmg)}`
                    : '<b>👑 榜一</b>· 还没有人上榜，来打第一场';
      if (plate.innerHTML !== txt) plate.innerHTML = txt;
    }
  }

  /* ---------------- 选作物 ---------------- */
  function openPick(slot){
    /* 已经站在两个盆里的作物不再出现在可选列表（避免同一个 id 重复放置） */
    const inPots = [...new Set([0,1].map(i => (Y.team[i] && Y.team[i].id) || '').filter(Boolean))];
    const list = Y.muts.filter(m => !inPots.includes(m.id)).sort((a,b) => b.score - a.score);
    const other = Y.team[1 - slot];
    const html = `
      <h3>给第 ${slot+1} 个花盆放异变作物</h3>
      ${list.length ? list.map(m => {
        const st = stats(m.score, m.star);
        const used = other && other.id === m.id;
        return `<div class="li" data-id="${m.id}">
          <img src="${MICON[m.crop]||''}" alt="">
          <div class="info">
            <div class="nm">${MNAME[m.crop]} ${'★'.repeat(m.star||1)}</div>
            <div class="sub">评分 ${fmt(m.score)} · 攻 ${fmt(st.atk)} / 防 ${fmt(st.def)} / 血 ${fmt(st.hp)}${used?' · 另一个盆在用':''}</div>
          </div>
          <button data-act="put" data-id="${m.id}" ${used?'disabled':''}>放上</button>
        </div>`;
      }).join('') : `<div class="li">还没有异变作物，去阳台种菜碰碰运气吧</div>`}
      ${Y.team[slot] ? `<div class="li"><div class="info"><div class="nm">拿下这个盆里的作物</div></div><button data-act="clear">拿走</button></div>` : ''}
      <button class="close" data-act="close">关闭</button>`;
    const pick = $('#yPick');
    pick.querySelector('.box').innerHTML = html;
    pick.classList.add('on');
    pick.onclick = (e) => {
      if (e.target === pick){ pick.classList.remove('on'); return; }
      const b = e.target.closest('[data-act]');
      if (!b) return;
      const act = b.dataset.act;
      if (act === 'close'){ pick.classList.remove('on'); return; }
      if (act === 'clear'){
        /* 第 79 版：拿下来的如果是重伤作物，记下还差几回合，重新放回去不会立刻满血复活 */
        Y.grave = Y.grave || {};
        if (Y.team[slot] && Y.teamHp[slot] <= 0) Y.grave[Y.team[slot].id] = Math.max(1, Y.down[slot] || 6);
        Y.team[slot] = null; Y.teamHp[slot] = 0; Y.teamMax[slot] = 0; Y.down[slot] = 0;
        pick.classList.remove('on'); paintPots(); saveTeam(); return;
      }
      if (act === 'put'){
        const m = Y.muts.find(x => x.id === b.dataset.id);
        if (!m) return;
        const st = stats(m.score, m.star);
        Y.team[slot] = m; Y.teamMax[slot] = st.hp;
        Y.grave = Y.grave || {};
        if (Y.grave[m.id]){
          /* 还在重伤冷却里：放回花盆也保持倒地，等冷却结束再满血归队 */
          Y.teamHp[slot] = 0; Y.down[slot] = Math.max(1, Y.grave[m.id]);
          toastMsg(`${MNAME[m.crop]} 还在重伤，${Y.down[slot]} 回合后满血归队`);
        }else{
          Y.teamHp[slot] = st.hp; Y.down[slot] = 0;
          toastMsg(`${MNAME[m.crop]} 上场！攻 ${fmt(st.atk)} · 血 ${fmt(st.hp)}`);
        }
        pick.classList.remove('on'); paintPots(); saveTeam();
      }
    };
  }

  function toastMsg(t){
    const el = document.createElement('div');
    el.className = 'fly'; el.textContent = t;
    el.style.left = '50%'; el.style.top = '46%'; el.style.transform = 'translateX(-50%)';
    el.style.fontSize = '12px'; el.style.color = '#FFE9B0';
    $('#yard').appendChild(el);
    setTimeout(()=>el.remove(), 1000);
  }

  /* ---------------- 进入 / 退出 ---------------- */
  async function openYard(){
    if (Y.on) return;
    Y.on = true; Y.round = 0; Y.dmg = 0; Y.startAt = Date.now();
    Y.team = [null, null]; Y.teamHp = [0,0]; Y.teamMax = [0,0]; Y.down = [0,0];
    Y.shields = [0,0]; Y.shieldTurns = [0,0]; Y.overflowAtk = 0; Y.zombies = [];
    Y.grave = {};
    $('#yBg').src = YB.yard || '';
    const LA = window.LINGXI_ASSETS || {};
    let heroUrl = '';
    try{
      const av = (window.__lxState && window.__lxState()) || (window.state && state && state.user && state.user.avatar) || null;
      if (window.__lxChar && window.__lxChar.isReady() && av) heroUrl = window.__lxChar.bodyDataURL(av, 0, 300, 495);
    }catch(e){}
    YB.hero = heroUrl || LA.yun || LA.avatar || '';
    Y.meImg = (document.getElementById('hAva') || {}).src || '';
    const heroEl = document.getElementById('yHero'); if (heroEl) heroEl.src = YB.hero;
    try{ Y.meName = (document.querySelector('#hMeNm') || {}).textContent || '我'; }catch(e){}
    const nmTag = document.getElementById('ySelfNm'); if (nmTag) nmTag.textContent = Y.meName;
    /* 第 67 版：进后院时收掉走廊/大堂层，别让"门口的自己"透出来 */
    try{
      const _fe = document.getElementById('floor'); if(_fe) _fe.classList.remove('on');
      const _he = document.getElementById('hall'); if(_he) _he.classList.remove('on');
      const _jy = document.getElementById('joy'); if(_jy) _jy.style.display = 'none';
    }catch(e){}
    $('#yard').classList.add('on');
    if (window.__syncSelfLayers) window.__syncSelfLayers();
    if (window.__paintTierBadge) { try{ window.__paintTierBadge(); }catch(e){} }
    paintPots(); ensureZombies(); paintZombies();
    Y.rank = loadRank();
    if (!Y.rank.find(x => x.me)) Y.rank.push({ name:'我', dmg:0, me:true, crop:'tomato' });
    const meRow = Y.rank.find(x => x.me); meRow.dmg = 0;
    paintRank();
    lastSent = 0; lastReport = 0;
    await loadMuts();
    await restoreTeam();
    await syncRank('today');
    paintRank();
    document.querySelectorAll('.yRank .yRankTabs button').forEach(btn => {
      btn.classList.toggle('on', btn.dataset.day === rankDay);
      btn.onclick = async () => {
        document.querySelectorAll('.yRank .yRankTabs button').forEach(b2 => b2.classList.toggle('on', b2 === btn));
        await syncRank(btn.dataset.day);
      };
    });
    clearInterval(Y.timer);
    Y.timer = setInterval(tickRound, 1100);
    tickRound();
  }
  /* 上场作物持久化：进后院自动恢复，换盆时写回服务端 */
  async function restoreTeam(){
    if (!API || !TOK()) return;
    try{
      const d = await api('/yard/team', 'GET');
      const raw = ((d && d.team) || []).slice(0, 2);
      for (let i = 0; i < 2; i++){
        const t = raw[i];
        const id = t && (typeof t === 'string' ? t : t.id);
        if (!id) continue;
        const m = Y.muts.find(x => x.id === id);
        if (!m) continue;
        const st = stats(m.score, m.star);
        Y.team[i] = m; Y.teamMax[i] = st.hp; Y.teamHp[i] = st.hp;
      }
      paintPots();
    }catch(e){}
  }
  function saveTeam(){
    if (!API || !TOK()) return;
    const ids = [Y.team[0] ? Y.team[0].id : null, Y.team[1] ? Y.team[1].id : null];
    api('/yard/team', 'POST', { ids }).catch(()=>{});
  }

  function closeYard(){
    reportOut(true);
    Y.on = false; clearInterval(Y.timer); Y.timer = null;
    saveRank();
    $('#yard').classList.remove('on');
    $('#yPick').classList.remove('on');
    /* 第 67 版兜底：从走廊直接进后院时，退出后院不能落到空白页 */
    const anyScr = ['screenLobby','screenRoom','screenBalcony','screenBoard']
      .some(id=>{ const el=document.getElementById(id); return el && el.classList.contains('on'); });
    if(!anyScr){ show(state.user.room ? 'room' : 'lobby'); }
  }

  $('#yBack').addEventListener('click', closeYard);
  $('#yPots').addEventListener('click', (e) => {
    const pot = e.target.closest('.yPot'); if (!pot) return;
    openPick(+pot.dataset.slot);
  });

  /* 进入后院：拦截旧的提示 */
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('#toYard');
    if (t){ e.preventDefault(); e.stopPropagation(); openYard(); }
  }, true);
  window.__openYard = openYard;
  window.__closeYard = closeYard;

  /* ---------------- 60 万全场广播 ---------------- */
  /* 第 79 版：同一条广播只弹一次。每条广播用 id（没有 id 就用 时间+正文）记账，
     记在本机 localStorage 里，刷新、重进公寓、重复轮询都不会再放一遍。 */
  const BC_SEEN_KEY = 'lingxi_bc_seen_v2';
  let bcLast = 0, bcTimer = null;
  let bcSeen = new Set();
  try{ bcSeen = new Set(JSON.parse(localStorage.getItem(BC_SEEN_KEY) || '[]')); }catch(e){ bcSeen = new Set(); }
  function bcKey(x){
    if (!x) return '';
    return String(x.id || x._id || ((+x.at || 0) + '|' + (x.text || '')));
  }
  function saveBcSeen(){
    try{ localStorage.setItem(BC_SEEN_KEY, JSON.stringify(Array.from(bcSeen).slice(-300))); }catch(e){}
  }
  function showBc(item){
    const wrap = document.getElementById('bcWrap'); if (!wrap) return;
    const key = bcKey(item);
    if (!key || bcSeen.has(key)) return;
    bcSeen.add(key); saveBcSeen();
    const el = document.createElement('div');
    el.className = 'bc';
    el.dataset.bcKey = key;
    el.innerHTML = `<b>✨ 全场广播</b> · ${item.text}`;
    wrap.appendChild(el);
    setTimeout(()=>{ el.style.opacity = '0'; el.style.transition = 'opacity .5s'; setTimeout(()=>el.remove(), 600); }, 8000);
  }
  /* 第 84 版：偷菜拿到高分异变时，直接用接口返回值立即播一条，不等 15 秒轮询 */
  window.__showBroadcast = function(item){ try{ showBc(item); }catch(e){} };
  async function pollBroadcast(){
    if (!API || !TOK()) return;
    try{
      const d = await api('/broadcast/list' + (bcLast ? ('?since=' + bcLast) : ''));
      const list = d.list || [];
      if (list.length){
        bcLast = Math.max(...list.map(x => +x.at || 0), bcLast);
        /* 只放没见过的最多 2 条；已有的直接记账，避免下次换 since 又回来 */
        let fresh = 0;
        list.slice().sort((a,b)=>(+a.at||0)-(+b.at||0)).forEach(function(item){
          const key = bcKey(item);
          if (!key) return;
          if (bcSeen.has(key)) return;
          if (fresh >= 2){ bcSeen.add(key); return; }
          fresh++;
          showBc(item);
        });
        saveBcSeen();
      }
    }catch(e){}
  }
  if (API && TOK()){
    setTimeout(pollBroadcast, 3000);
    bcTimer = setInterval(pollBroadcast, 15000);
  }

  /* ---------------- 背包异变闪卡增强 ---------------- */
  /* 第 79 版修正：这里原来在「异变列表为空」时会立刻再请求一次，成功后还是空，
     于是无限循环打 /mutations（新号没有异变时最明显），把进楼请求和手机都拖死。
     现在闪卡已在 openBag 里直接渲染，不再需要 2.5 秒补丁轮询，也不在这里自动拉数据。 */
  function renderMutCards(){
    if (!Y.muts.length) return;
    const byId = {};
    Y.muts.forEach(m => byId[m.id] = m);
    const list = Y.muts.slice().sort((a,b) => b.score - a.score);
    $$('.bCell.mut').forEach((cell, i) => {
      const m = list[i];
      if (!m || cell.classList.contains('cardMut')) return;
      const st = stats(m.score, m.star);
      const spec = hasSpecial(m);
      cell.classList.add('cardMut');
      cell.innerHTML = `<div class="mcWrap">
        <div class="mcTop">
          <img class="mcIcon" src="${MICON[m.crop]||''}" alt="">
          <div class="mcNm">${MNAME[m.crop]}<br><span class="mcStar">${'★'.repeat(m.star||1)}</span></div>
        </div>
        <div class="mcSc">${fmt(m.score)}</div>
        <div class="mcAttrs">
          <span>⚔${fmt(st.atk)}</span><span>🛡${fmt(st.def)}</span><span>❤${fmt(st.hp)}</span>
        </div>
        <div class="mcSkill">✦ ${escapeHtml(skillSummary(m.crop, m.star, spec))}</div>
      </div>`;
    });
  }
  window.__lxSpecialText = specialText;
  function specialText(crop){
    if (crop === 'cabbage') return '治疗溢出转全队攻击 2 回合';
    if (crop === 'potato') return '减伤期反伤 + 15% 嘲讽';
    return '每场 1 次 500% 真伤';
  }
  /* 第 79 版：取消 DOM 监听 + 2.5 秒定时补丁。闪卡由 openBag 一次性渲染，
     不再需要后台轮询，也避免空列表时反复请求接口。 */

  /* ---------------- 星级合成面板 ---------------- */
  const fuseEl = document.getElementById('fusePanel');
  let fsel = [];
  let fuseCat = 'all';
  const FUSE_CATS = [
    { k:'all', n:'全部' }, { k:'cabbage', n:'🥬 白菜' },
    { k:'potato', n:'🥔 土豆' }, { k:'tomato', n:'🍅 番茄' }
  ];
  async function openFuse(){
    fsel = [];
    fuseCat = 'all';
    fuseEl.classList.add('on');
    paintFuse('正在读取背包里最新的异变作物…');
    try{ await loadMuts(); }catch(e){}
    paintFuse();
    renderMutCards();
  }
  function closeFuse(){ fuseEl.classList.remove('on'); }
  /* 读服务端返回的 fuseFail（键 = crop_star），没有就按 0 次连败 */
  function fuseFailsOf(m){
    if(!m) return 0;
    const key = m.crop + '_' + (m.star || 1);
    const map = (ME && ME.user && ME.user.fuseFail) || {};
    return Math.max(0, Number(map[key]) || 0);
  }
  function paintFuse(log){
    const usableAll = Y.muts.filter(m => m.score >= 100000 && m.star < 5);
    /* 第 82 版：先按作物大类筛选；选中第一颗后，只留下同种、同星级、同评分区间、可合成的材料 */
    let usable = usableAll;
    if(fuseCat !== 'all') usable = usable.filter(m => m.crop === fuseCat);
    const first = fsel.length ? Y.muts.find(m => m.id === fsel[0]) : null;
    if(first){
      usable = usable.filter(m => m.crop === first.crop && m.star === first.star
        && bandOf(m.score) === bandOf(first.score));
    }
    const chosen = fsel.map(id => Y.muts.find(m => m.id === id)).filter(Boolean);
    /* 第 84 版：服务端按「作物 + 星级」分别记连败，前端不能再读一个全局计数，
       否则界面显示 40% 而实际只有 30%，合成结果和提示会对不上 */
    const failCount = fuseFailsOf(chosen[0] || Y.muts.find(m => m.score >= 100000 && m.star < 5));
    const rate = Math.min(100, 30 + failCount * 10);
    const html = `
      <h3>✨ 异变星级合成</h3>
      <div class="hint2">规则：2 颗<b>同种、同星级、同评分区间（每 10 万分一段）</b>的异变作物 → 1 颗高一星。<br>
      成功概率 ${rate}%（连败 +10%，第 8 次起必成）；失败时保留评分高的那颗，评分低的那颗自动卖出，价格 = 评分 ÷ 500。</div>
      <div class="fuseCats">${FUSE_CATS.map(c=>`<button data-cat="${c.k}" class="${fuseCat===c.k?'on':''}">${c.n}</button>`).join('')}</div>
      ${log ? `<div class="log">${log}</div>` : ''}
      <div class="slotrow">
        <div class="slot ${chosen[0]?'filled':''}" data-slot="0">${chosen[0] ? `<img src="${MICON[chosen[0].crop]||''}"><div class="a">${MNAME[chosen[0].crop]} ${'★'.repeat(chosen[0].star)}</div><div class="b">${fmt(chosen[0].score)}</div><i class="slotX">✕</i>` : '选材料 1'}</div>
        <div class="slot ${chosen[1]?'filled':''}" data-slot="1">${chosen[1] ? `<img src="${MICON[chosen[1].crop]||''}"><div class="a">${MNAME[chosen[1].crop]} ${'★'.repeat(chosen[1].star)}</div><div class="b">${fmt(chosen[1].score)}</div><i class="slotX">✕</i>` : '选材料 2'}</div>
      </div>
      <div class="ratebox">当前成功率：${chosen.length===2 ? rate + '%' : '—'}</div>
      <div class="mini">
        ${usable.length ? usable.map(m => `<div class="m${fsel.includes(m.id)?' on':''}" data-id="${m.id}">
          <img src="${MICON[m.crop]||''}"><div class="a">${'★'.repeat(m.star)}</div><div class="b">${fmt(m.score)}</div></div>`).join('')
          : `<div class="b" style="font-size:10px;color:#94724A;line-height:1.6;padding:6px 2px">${first ? '没有符合同种、同星级、同评分区间的材料了' : '这一类还没有可合成的异变作物（需 10 万分以上、未满 5 星）'}</div>`}
      </div>
      <div class="acts">
        <button class="go" ${chosen.length===2?'':'disabled'} data-act="go">开始合成</button>
        <button class="cl" data-act="close">关闭</button>
      </div>`;
    fuseEl.querySelector('.fp').innerHTML = html;
    fuseEl.querySelector('.fp').onclick = async (e) => {
      /* 第 82 版：点面板空白处 / 遮罩也能关闭 */
      if (e.target === fuseEl || e.target.classList.contains('fp')) return closeFuse();
      const ct = e.target.closest('[data-cat]');
      if (ct){
        fuseCat = ct.dataset.cat;
        const base = fsel.length ? Y.muts.find(m => m.id === fsel[0]) : null;
        if (base && fuseCat !== 'all' && base.crop !== fuseCat) fsel = [];
        paintFuse(); return;
      }
      /* 点上面已经选中的材料 1 / 材料 2，直接取消这个位置 */
      const sl = e.target.closest('.slot.filled');
      if (sl){
        const i = +sl.dataset.slot;
        fsel = fsel.filter((_, k) => k !== i);
        paintFuse(); return;
      }
      const mEl = e.target.closest('.mini .m');
      if (mEl){
        const id = mEl.dataset.id;
        if (fsel.includes(id)) fsel = fsel.filter(x => x !== id);
        else if (fsel.length < 2) fsel.push(id);
        else fsel = [fsel[1], id];
        paintFuse(); return;
      }
      const b = e.target.closest('[data-act]');
      if (!b) return;
      if (b.dataset.act === 'close') return closeFuse();
      if (b.dataset.act === 'go') return doFuse();
    };
  }
  async function doFuse(){
    if (fsel.length !== 2) return;
    const [a, b] = fsel.map(id => Y.muts.find(m => m.id === id));
    if (!a || !b) return;
    if (a.crop !== b.crop) return paintFuse('只能用同种作物合成');
    if (a.star !== b.star) return paintFuse('两颗星级要一样');
    if (bandOf(a.score) !== bandOf(b.score)) return paintFuse('两颗要在同一个评分区间（每 10 万一段）');
    if (a.star >= 5) return paintFuse('已经是五星了');
    if (Math.max(a.score, b.score) < 100000) return paintFuse('评分 10 万以上才能合成');

    if (!API || !TOK() || a.id.indexOf('demo') === 0){
      // 离线演示：本地掷骰
      const fails = +(localStorage.getItem('lingxi_fuse_fail') || 0);
      const rate = Math.min(100, 30 + fails * 10);
      const ok = Math.random() * 100 < rate;
      if (ok){
        localStorage.setItem('lingxi_fuse_fail', '0');
        const nid = 'local_' + Date.now();
        Y.muts = Y.muts.filter(m => m.id !== a.id && m.id !== b.id);
        Y.muts.push({ id:nid, crop:a.crop, score:Math.max(a.score,b.score), star:a.star + 1 });
        paintFuse(`合成成功！获得 ${'★'.repeat(a.star+1)} ${MNAME[a.crop]}`);
        fsel = [];
      } else {
        localStorage.setItem('lingxi_fuse_fail', String(fails + 1));
        /* 失败：保留分高的，评分低的那颗自动卖掉，价格 = 评分 / 500（保留两位小数） */
        const keepA = a.score >= b.score;
        const loseM = keepA ? b : a;
        const sold = Math.round(((+loseM.score || 0) / 500) * 100) / 100;
        Y.muts = Y.muts.filter(m => m.id !== loseM.id);
        paintFuse(`合成失败，保留评分高的那颗；评分低的那颗已自动售出 +${sold} 灵犀币`);
        fsel = [];
      }
      return;
    }
    try{
      const d = await api('/mutations/fuse', 'POST', { a: a.id, b: b.id, keep: a.score >= b.score ? a.id : b.id });
      await loadMuts();
      try{ const me = await api('GET', '/me'); if(me) applyState(me, !!visiting); }catch(_){}
      if (d.ok){
        paintFuse(`合成成功！${MNAME[a.crop]} 升到 ${'★'.repeat(d.star)}`);
      } else {
        paintFuse(`合成失败，评分低的那颗已自动售出 +${d.gain} 灵犀币（下次成功率 ${d.nextRate}%）`);
      }
      fsel = [];
    }catch(err){ paintFuse(err.message || '合成失败'); }
  }
  window.__openFuse = openFuse;

  /* 背包底栏的「星级合成」已经由 openBag 自己渲染，这里只定时刷新一下闪卡样式 */
  setInterval(()=>{ renderMutCards(); }, 2500);

  window.__yardStats = stats;
  window.__yardMuts = () => Y.muts;
})();



/* ================= 控制台（第 59 版） ================= */
(function(){
  const $ = s => document.querySelector(s);
  const PARAM = new URLSearchParams(location.search);
  const API = String(PARAM.get('api') || window.LINGXI_API || '').replace(/\/+$/, '');
  const KEY = () => localStorage.getItem('lx_admin_key') || '';

  async function adm(path, body, method){
    const m = method || 'POST';
    const payload = Object.assign({ r: path, m, k: KEY() }, body || {});
    const r = await fetch(API, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-admin-key': KEY() },
      body: JSON.stringify(payload)
    });
    let j = null;
    try{ j = await r.json(); }catch(e){ throw new Error('返回不是 JSON（HTTP ' + r.status + '）'); }
    if (!j || j.ok === false) throw new Error((j && j.message) || '请求失败');
    return j.data;
  }

  const el = id => document.getElementById(id);
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = (v, d) => (Number.isFinite(+v) ? +v : (d || 0));

  let tab = 'player';
  let curUser = null;
  let lastCodes = [];

  function openAdm(){
    el('adp').classList.add('on');
    render();
  }
  function closeAdm(){ el('adp').classList.remove('on'); }

  function askKey(){
    if (!KEY()){
      const k = prompt('输入维护密钥（LINGXI_ADMIN_KEY）', '');
      if (k == null) return;
      localStorage.setItem('lx_admin_key', k.trim());
    }
    openAdm();
  }
  function changeKey(){
    const k = prompt('修改维护密钥', KEY() || '');
    if (k == null) return;
    localStorage.setItem('lx_admin_key', k.trim());
    render();
  }

  function head(title, sub){
    return `<div class="adHead"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
  }

  /* ---------------- 玩家 ---------------- */
  function bodyPlayer(){
    if (curUser) return detailPlayer(curUser);
    return `${head('玩家管理', '搜索昵称 / 用户名 / UID')}
      <div class="adRow"><input id="adQ" placeholder="输入关键词搜索玩家"><button data-a="search">搜索</button></div>
      <div id="adUsers" class="adList"><div class="adTip">输入关键词后点搜索</div></div>`;
  }

  function detailPlayer(u){
    const c = (o, k) => (o && o[k]) || 0;
    return `<div class="adHead"><button class="adBack" data-a="back">← 返回</button><b>${esc(u.nickname)}</b><span>${esc(u.uid)}</span></div>
      <div class="adCard">
        <div class="adRow"><label>昵称</label><input id="adNick" value="${esc(u.nickname)}"></div>
        <div class="adRow"><label>灵犀币</label><input id="adCoins" type="number" value="${num(u.coins)}"></div>
        <div class="adRow"><label>VIP 成长值</label><input id="adGrowth" type="number" value="${num(u.growth)}">
          <span class="adTip" style="margin:0;padding:0 4px">${u.vip ? ('当前 ' + (u.vip.name || '无 VIP') + ' · 下一档 ' + (u.vip.next || '-')) : '当前 无 VIP'}</span></div>
        <div class="adRow"><label>自动浇水</label><input id="adToolW" type="number" value="${(u.tools && u.tools.autoWater) || 0}">
          <span class="adTip" style="margin:0;padding:0 4px">${(u.tools && u.tools.autoWater) ? '已拥有 ×' + u.tools.autoWater + ' · 作物永远水润' : '未拥有'}</span></div>
        <div class="adRow"><label>白菜</label><input id="adBagC" type="number" value="${c(u.bag,'cabbage')}"><label>种子</label><input id="adSeedC" type="number" value="${c(u.seeds,'cabbage')}"></div>
        <div class="adRow"><label>土豆</label><input id="adBagP" type="number" value="${c(u.bag,'potato')}"><label>种子</label><input id="adSeedP" type="number" value="${c(u.seeds,'potato')}"></div>
        <div class="adRow"><label>番茄</label><input id="adBagT" type="number" value="${c(u.bag,'tomato')}"><label>种子</label><input id="adSeedT" type="number" value="${c(u.seeds,'tomato')}"></div>
        <div class="adActs">
          <button data-a="saveUser">保存修改</button>
          <button data-a="kickUser" class="warn">踢下线</button>
          <button data-a="mailUser" class="ghost">发邮件给他</button>
        </div>
        <div class="adActs">
          <button data-a="delUser" class="danger">🗑 删除这个账号及全部数据</button>
        </div>
        <div class="adTip">房间：${u.room ? (esc(u.room.no) + '「' + esc(u.room.name || '') + '」') : '未入住'} · 异变 ${u.mutations.length} 颗</div>
      </div>
      <div class="adCard">
        <div class="adSub">身份与帮派（决定阳台第一排金纹盆能否解锁）</div>
        ${u.room ? `
        <div class="adRow"><label>灵犀身份</label>
          <select id="adLingxi"><option value="0" ${u.lingxi ? '' : 'selected'}>未开通</option><option value="1" ${u.lingxi ? 'selected' : ''}>已开通（灵犀专属）</option></select>
        </div>
        <div class="adRow"><label>帮派名</label><input id="adGangName" value="${esc(u.gangName || '')}" placeholder="留空 = 未认证帮派" maxlength="12"></div>
        <div class="adActs"><button data-a="saveIdentity">保存身份与帮派</button></div>
        <div class="adTip">灵犀身份会解锁第 4 只「灵犀专属」盆，并连带解锁第 2、3 只帮派盆；帮派名非空即视为帮派认证通过。第 1 只盆固定 2000 灵犀币买断，与身份无关。</div>
        <div class="adSub" style="margin-top:10px">第一排四只金纹盆</div>
        <div id="adPotRows">${[0,1,2,3].map(i=>{
          const p = (Array.isArray(u.pots) ? u.pots : []).find(x => +x.i === i) || { i, lock: 'open', paid: false };
          const LBL = { coin:'灵犀币 2000', gang:'帮派认证', lingxi:'灵犀专属', open:'直接开放' };
          return `<div class="adRow" data-pot="${i}">
            <label>第${i+1}只</label>
            <select class="potLock">${Object.keys(LBL).map(k=>`<option value="${k}" ${k===p.lock?'selected':''}>${LBL[k]}</option>`).join('')}</select>
            <label style="width:auto">已买断</label>
            <input class="potPaid" type="checkbox" ${p.paid?'checked':''} style="width:auto">
          </div>`;
        }).join('')}</div>
        <div class="adActs"><button class="ghost" data-a="savePots">保存花盆锁</button></div>
        <div class="adTip">「已买断」只对「灵犀币 2000」这只盆生效：勾上＝已付费解锁，取消＝重新锁上（不会退币）。</div>
        ` : '<div class="adTip err">这个玩家还没入住，先让他选房间入住，才能设置身份、帮派和花盆。</div>'}
      </div>
      <div class="adCard">
        <div class="adSub">发放异变作物</div>
        <div class="adRow">
          <select id="adMutCrop"><option value="cabbage">白菜</option><option value="potato">土豆</option><option value="tomato" selected>番茄</option></select>
          <input id="adMutScore" type="number" placeholder="评分（留空按区间随机）">
        </div>
        <div class="adRow">
          <input id="adMutMin" type="number" placeholder="最低分 1">
          <input id="adMutMax" type="number" placeholder="最高分 999999">
          <select id="adMutStar"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select>
          <button data-a="grantMut">发放</button>
        </div>
      </div>
      <div class="adCard">
        <div class="adSub">发放道具</div>
        <div class="adRow">
          <label>自动浇水</label><input id="adGiveWater" type="number" value="1" min="1">
          <button data-a="grantWater">发放</button>
        </div>
        <div class="adTip">拥有后该玩家所有作物永久保持 100% 水分，不会出现缺水按钮，也不用再手动浇水。</div>
        <div class="adRow" style="margin-top:6px">
          <label>皮肤</label><select id="adGiveSkin">${window.__skinOptionsHtml()}</select>
          <button data-a="grantSkin">发放</button>
        </div>
        <div class="adTip">当前拥有的稀有时装：${(u.skins || []).length ? u.skins.map(k => window.__skinName(k)).join('、') : '无（只有 D 级新手款）'}</div>
      </div>
      <div class="adCard"><div class="adSub">他拥有的异变（${u.mutations.length}）</div>
        <div class="adList">${u.mutations.slice(0, 40).map(m => `<div class="adItem"><b>${esc(m.crop)}</b><span>${num(m.score)} · ${'★'.repeat(m.star || 1)}</span></div>`).join('') || '<div class="adTip">还没有</div>'}</div>
      </div>`;
  }

  /* ---------------- 房间 ---------------- */
  function bodyRoom(){
    return `${head('房间管理', '清空作物 / 改房间名')}
      <div class="adRow"><input id="adFloor" type="number" placeholder="楼层（留空=全部）"><button data-a="rooms">刷新</button></div>
      <div id="adRooms" class="adList"><div class="adTip">点刷新加载</div></div>`;
  }

  /* ---------------- 异变概率 ---------------- */
  async function bodyMut(){
    let cfg;
    try{ cfg = await adm('/admin/config', {}, 'GET'); }catch(e){ return head('异变概率') + `<div class="adTip err">${esc(e.message)}</div>`; }
    const mc = cfg.mutChance || {};
    const bands = cfg.mutationBands || [];
    return `${head('异变概率', '出异变概率 + 评分区间权重')}
      <div class="adCard">
        <div class="adSub">每种作物出异变概率（%）</div>
        <div class="adRow"><label>白菜</label><input id="mcC" type="number" value="${num(mc.cabbage, 35)}"></div>
        <div class="adRow"><label>土豆</label><input id="mcP" type="number" value="${num(mc.potato, 35)}"></div>
        <div class="adRow"><label>番茄</label><input id="mcT" type="number" value="${num(mc.tomato, 35)}"></div>
      </div>
      <div class="adCard">
        <div class="adSub">评分区间与权重（权重是相对值）</div>
        <div id="adBands">${bands.map((b, i) => `
          <div class="adRow band" data-i="${i}">
            <input class="bMin" type="number" value="${num(b.min)}"><span>~</span>
            <input class="bMax" type="number" value="${num(b.max)}">
            <input class="bW" type="number" step="0.1" value="${num(b.weight)}">
            <button class="ghost" data-a="delBand">删</button>
          </div>`).join('')}</div>
        <div class="adActs"><button class="ghost" data-a="addBand">+ 加一行</button></div>
      </div>
      <div class="adActs"><button data-a="saveMut">保存概率配置</button></div>`;
  }

  /* ---------------- 兑换码 ---------------- */
  function bodyCode(){
    return `${head('兑换码', '随机 / 自定义 · 私人 / 公用 · 可批量')}
      <div class="adCard">
        <div class="adRow">
          <select id="cdKind"><option value="public">公用码（可多人用）</option><option value="private">私人码（一人一次）</option></select>
          <select id="cdMode"><option value="rand">随机生成</option><option value="custom">自定义</option></select>
        </div>
        <div class="adRow"><label>数量</label><input id="cdCount" type="number" value="1" min="1" max="200">
          <label>面额</label><input id="cdCoins" type="number" value="100" min="0"></div>
        <div class="adRow"><label>VIP 成长值</label><input id="cdVip" type="number" value="0" min="0" title="用了这张码能加多少 VIP 成长值（1–10=VIP1，11–30=VIP2，31–60=VIP3，61–100=VIP4，101–150=VIP5）"></div>
        <div class="adRow" id="cdCustomRow" style="display:none">
          <textarea id="cdCustom" placeholder="一行一个码，例如&#10;VIP666&#10;VIP888"></textarea>
        </div>
        <div class="adRow"><label>公用可用次数</label><input id="cdUses" type="number" value="1" min="1"></div>
        <div class="adSub">附加奖励（可选）</div>
        <div class="adRow"><label>白菜</label><input id="cdBagC" type="number" value="0"><label>种子</label><input id="cdSeedC" type="number" value="0"></div>
        <div class="adRow"><label>土豆</label><input id="cdBagP" type="number" value="0"><label>种子</label><input id="cdSeedP" type="number" value="0"></div>
        <div class="adRow"><label>番茄</label><input id="cdBagT" type="number" value="0"><label>种子</label><input id="cdSeedT" type="number" value="0"></div>
        <div class="adRow"><label>异变</label>
          <select id="cdMutCrop"><option value="">不发异变</option><option value="cabbage">白菜</option><option value="potato">土豆</option><option value="tomato">番茄</option></select>
          <input id="cdMutScore" type="number" placeholder="指定评分">
          <input id="cdMutCount" type="number" value="1" title="数量"></div>
        <div class="adRow"><label>自动浇水</label><input id="cdToolW" type="number" value="0" min="0" title="第 66 版：兑换后获得几个自动浇水道具（1 个即永久生效）"></div>
        <div class="adRow"><label>皮肤</label><select id="cdSkin">${window.__skinOptionsHtml()}</select></div>
        <div class="adActs"><button data-a="genCode">生成兑换码</button></div>
        <div id="cdOut" class="adOut"></div>
      </div>
      <div class="adCard">
        <div class="adSub">已有兑换码（可以随时停用 / 启用）</div>
        <div class="adRow"><input id="cdQ" placeholder="搜索码 / 备注 / 单号"><button class="ghost" data-a="codes">刷新列表</button></div>
        <div class="adRow" style="gap:6px;flex-wrap:wrap">
          <button class="ghost" data-a="codeFilter" data-f="all">全部</button>
          <button class="ghost" data-a="codeFilter" data-f="valid">只看有效</button>
          <button class="ghost" data-a="codeFilter" data-f="off">只看已停用</button>
          <button class="ghost" data-a="codeFilter" data-f="used">只看已用完</button>
        </div>
        <div id="cdStat" class="adTip"></div>
        <div id="adCodes" class="adList"><div class="adTip">加载中…</div></div>
      </div>`;
  }

  /* ---------------- 邮件 ---------------- */
  function bodyMail(){
    return `${head('系统邮件', '全体或指定玩家 · 可带附件')}
      <div class="adCard">
        <div class="adRow"><select id="mlTo"><option value="all">全体玩家</option><option value="one">指定玩家</option></select>
          <input id="mlUid" placeholder="UID / 昵称 / 房间号，逗号分隔多个" style="display:none"></div>
        <div class="adRow"><input id="mlTitle" placeholder="标题（默认：系统邮件）"></div>
        <div class="adRow"><textarea id="mlBody" placeholder="正文内容"></textarea></div>
        <div class="adSub">附件</div>
        <div class="adRow"><label>灵犀币</label><input id="mlCoins" type="number" value="0"></div>
        <div class="adRow"><label>白菜</label><input id="mlBagC" type="number" value="0"><label>种子</label><input id="mlSeedC" type="number" value="0"></div>
        <div class="adRow"><label>土豆</label><input id="mlBagP" type="number" value="0"><label>种子</label><input id="mlSeedP" type="number" value="0"></div>
        <div class="adRow"><label>番茄</label><input id="mlBagT" type="number" value="0"><label>种子</label><input id="mlSeedT" type="number" value="0"></div>
        <div class="adRow"><label>异变</label>
          <select id="mlMutCrop"><option value="">不发异变</option><option value="cabbage">白菜</option><option value="potato">土豆</option><option value="tomato">番茄</option></select>
          <input id="mlMutScore" type="number" placeholder="指定评分">
          <input id="mlMutCount" type="number" value="1"></div>
        <div class="adRow"><label>自动浇水</label><input id="mlToolW" type="number" value="0" min="0" title="第 66 版：邮件附件里附几个自动浇水道具"></div>
        <div class="adRow"><label>皮肤</label><select id="mlSkin">${window.__skinOptionsHtml()}</select></div>
        <div class="adActs"><button data-a="sendMail">发送邮件</button><button class="ghost" data-a="loadGlobal">全服邮件记录</button></div>
        <div id="mlOut" class="adOut"></div>
        <div class="adSub">全服邮件（global_mail）· 撤回后未领取的玩家立刻看不到、也领不到</div>
        <div id="adGlobalMails" class="adList"><div class="adTip">点「全服邮件记录」加载</div></div>
      </div>`;
  }

  /* ---------------- 系统 ---------------- */
  async function bodySys(){
    let cfg = {}, online = [];
    try{ cfg = await adm('/admin/config', {}, 'GET'); }catch(e){}
    try{ online = (await adm('/admin/online', {}, 'GET')).list || []; }catch(e){}
    const mt = cfg.maintenance || { on: false, msg: '正在更新维护中' };
    const an = cfg.announce || { text: '' };
    return `${head('系统', '公告 / 在线 / 踢人 / 维护')}
      <div class="adCard">
        <div class="adSub">📢 游戏公告（玩家点「公告」能看到）</div>
        <div class="adRow"><textarea id="anText" rows="5" placeholder="留空 = 显示「暂无公告」">${esc(an.text || '')}</textarea></div>
        <div class="adActs"><button data-a="saveAnnounce">保存公告</button><button data-a="clearAnnounce" class="ghost">清空公告</button></div>
        <div id="anOut" class="adOut"></div>
      </div>
      <div class="adCard">
        <div class="adRow"><span class="adState ${mt.on ? 'on' : ''}">${mt.on ? '维护中' : '正常开放'}</span></div>
        <div class="adRow"><input id="mtMsg" value="${esc(mt.msg)}"></div>
        <div class="adActs">
          <button data-a="mtOn" class="warn">开启维护（关闭入口）</button>
          <button data-a="mtOff" class="ghost">恢复正常</button>
        </div>
        <div class="adTip">开启后：未登录的人点「进入公寓」会看到维护提示；已在里面的人可以一键全踢。</div>
      </div>
      <div class="adCard">
        <div class="adSub">⚠️ 危险操作</div>
        <div class="adActs" style="gap:8px;flex-wrap:wrap">
          <input id="delKey" placeholder="输入 DELETE ALL 解锁按钮" style="flex:1 1 170px;min-width:140px;padding:8px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.35);color:#F3E6D3;font-size:12px">
          <button data-a="delAllUsers" class="danger">🗑 清空服务器玩家数据</button>
        </div>
        <div class="adTip">会删除：所有账号与角色、花盆与作物、异变记录、展示栏、后院输出、邮件、好友关系、来访、聊天、流水、公告，以及<b>房间本身</b>（有人再入住会自动重建）。兑换码和系统配置不受影响。此操作不可恢复。</div>
        <div id="delOut" class="adOut"></div>
      </div>
      <div class="adCard">
        <div class="adSub">在线玩家（${online.length}）</div>
        <div class="adActs"><button class="ghost" data-a="online">刷新</button><button class="warn" data-a="kickAll">一键全踢</button></div>
        <div class="adList">${online.map(o => `<div class="adItem"><b>${esc(o.nickname)}</b><span>${esc(o.zone)} ${esc(o.roomNo || '')}</span>
          <button class="ghost" data-a="kickOne" data-uid="${esc(o.uid)}">踢</button></div>`).join('') || '<div class="adTip">当前没有在线玩家</div>'}</div>
      </div>`;
  }

  /* ---------------- 兑换码列表 ---------------- */
  let cdFilter = 'all';
  function codeState(c, now){
    if(c.disabled) return 'off';
    if(c.expireAt && now > c.expireAt) return 'exp';
    if((c.uses || 0) >= (c.maxUses || 1)) return 'used';
    return 'valid';
  }
  const CODE_STATE = {
    valid: { t: '有效', c: '#0A7A3F', bg: '#E6F7EC' },
    off:   { t: '已停用', c: '#B03A2E', bg: '#FDECEA' },
    used:  { t: '已用完', c: '#8A6D3B', bg: '#FFF6E5' },
    exp:   { t: '已过期', c: '#6B6B6B', bg: '#EEEEEE' }
  };
  function fmtTs(ts){
    if(!ts) return '';
    const d = new Date(ts * 1000), p = n => (n < 10 ? '0' + n : '' + n);
    return (d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  async function loadCodes(){
    const box = el('adCodes'); if(!box) return;
    box.innerHTML = '<div class="adTip">加载中…</div>';
    try{
      const q = (el('cdQ').value || '').trim();
      const d = await adm('/admin/codes' + (q ? ('?q=' + encodeURIComponent(q)) : ''), {}, 'GET');
      const now = Math.floor(Date.now() / 1000);
      const all = (d.codes || []).map(c => Object.assign({}, c, { st: codeState(c, now) }));
      const cnt = { valid: 0, off: 0, used: 0, exp: 0 };
      all.forEach(c => { cnt[c.st]++; });
      let shown = all;
      if(cdFilter === 'valid') shown = all.filter(c => c.st === 'valid');
      else if(cdFilter === 'off') shown = all.filter(c => c.st === 'off');
      else if(cdFilter === 'used') shown = all.filter(c => c.st === 'used' || c.st === 'exp');
      const stat = el('cdStat');
      if(stat) stat.innerHTML = `共 ${all.length} 张 · 有效 ${cnt.valid} · 已停用 ${cnt.off} · 已用完 ${cnt.used + cnt.exp}`;
      box.innerHTML = shown.map(c => {
        const st = CODE_STATE[c.st];
        const meta = `${c.kind === 'private' ? '私人码' : '公用码'} · ${c.coins || 0} 币` +
          (c.vip ? ` · 成长值 ${c.vip}` : '') + ` · 已用 ${c.uses || 0}/${c.maxUses || 1}` +
          (c.reward ? ' · 含道具' : '') + (c.expireAt ? ' · 到期 ' + fmtTs(c.expireAt) : '');
        const extra = [c.note ? '备注：' + c.note : '', c.orderNo ? '单号：' + c.orderNo : '', '创建 ' + fmtTs(c.createdAt)].filter(Boolean).join(' · ');
        return `<div class="adItem" style="display:block">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <b style="letter-spacing:.5px">${esc(c.code)}</b>
            <span style="flex:0 0 auto;font-size:11px;font-weight:700;color:${st.c};background:${st.bg};border-radius:6px;padding:1px 6px;white-space:nowrap">${st.t}</span>
          </div>
          <div style="font-size:11px;opacity:.8;margin-top:3px">${esc(meta)}</div>
          <div style="font-size:11px;opacity:.6;margin:2px 0 5px">${esc(extra)}</div>
          <div style="display:flex;gap:6px">
            <button class="ghost" data-a="toggleCode" data-code="${esc(c.code)}" data-off="${c.disabled ? 0 : 1}">${c.disabled ? '启用这张码' : '停用这张码'}</button>
            <button class="ghost" data-a="copyCode" data-code="${esc(c.code)}">复制</button>
          </div>
        </div>`;
      }).join('') || '<div class="adTip">这个筛选下没有兑换码</div>';
    }catch(e){
      box.innerHTML = `<div class="adTip err">${esc(e.message || '读取失败')}</div>`;
    }
  }

  /* ---------------- 渲染 ---------------- */
  async function render(){
    const body = el('adBody');
    if (tab === 'player') body.innerHTML = bodyPlayer();
    else if (tab === 'room') body.innerHTML = bodyRoom();
    else if (tab === 'mut'){ body.innerHTML = '<div class="adTip">加载中…</div>'; body.innerHTML = await bodyMut(); }
    else if (tab === 'code'){ body.innerHTML = bodyCode(); loadCodes(); }
    else if (tab === 'mail') body.innerHTML = bodyMail();
    else if (tab === 'sys'){ body.innerHTML = '<div class="adTip">加载中…</div>'; body.innerHTML = await bodySys(); }
    Array.from(document.querySelectorAll('#adp .adTabs button')).forEach(b => b.classList.toggle('on', b.dataset.t === tab));
  }

  /* ---------------- 交互 ---------------- */
  el('adp').addEventListener('click', async (ev) => {
    const tb = ev.target.closest('.adTabs button');
    if (tb){ tab = tb.dataset.t; curUser = null; render(); return; }
    if (ev.target.id === 'adpClose'){ closeAdm(); return; }
    if (ev.target.id === 'adpKeyBtn'){ changeKey(); return; }
    const b = ev.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a;
    const out = (id, msg, ok) => { const e = el(id); if (e) e.innerHTML = `<div class="adTip ${ok ? 'ok' : 'err'}">${esc(msg)}</div>`; };

    if (a === 'search'){
      const q = el('adQ').value.trim();
      out('adUsers', '搜索中…', true);
      try{
        const d = await adm('/admin/users', {}, 'GET').catch(() => adm('/admin/users?q=' + encodeURIComponent(q), {}, 'GET'));
        const list = (d.users || []).filter(u => !q || (u.nickname || '').includes(q) || (u.username || '').includes(q) || u.uid.includes(q));
        el('adUsers').innerHTML = list.map(u => `<div class="adItem" data-a="openUser" data-uid="${esc(u.uid)}">
          <b>${esc(u.nickname)}</b><span>${num(u.coins)} 币 · ${u.room ? esc(u.room) : '未入住'}${u.gangName ? ' · 🏯' + esc(u.gangName) : ''}${u.lingxi ? ' · ✨灵犀' : ''}</span></div>`).join('') || '<div class="adTip">没搜到</div>';
      }catch(e){ out('adUsers', e.message, false); }
      return;
    }
    if (a === 'openUser'){
      try{ curUser = await adm('/admin/user?uid=' + encodeURIComponent(b.dataset.uid), {}, 'GET'); render(); }
      catch(e){ alert(e.message); }
      return;
    }
    if (a === 'back'){ curUser = null; render(); return; }

    if (a === 'saveUser'){
      try{
        const patch = {
          nickname: el('adNick').value.trim(),
          coins: num(el('adCoins').value),
          growth: num(el('adGrowth').value),
          tools: { autoWater: num(el('adToolW').value) },
          bag: { cabbage: num(el('adBagC').value), potato: num(el('adBagP').value), tomato: num(el('adBagT').value) },
          seeds: { cabbage: num(el('adSeedC').value), potato: num(el('adSeedP').value), tomato: num(el('adSeedT').value) }
        };
        curUser = await adm('/admin/user/set', { uid: curUser.uid, patch });
        render(); alert('已保存');
      }catch(e){ alert(e.message); }
      return;
    }
    if (a === 'saveIdentity'){
      if (!curUser) return;
      if (!curUser.room) return alert('这个玩家还没入住，先让他选房间');
      const gangName = (el('adGangName') ? el('adGangName').value : '').trim();
      const lingxi = !!(el('adLingxi') && el('adLingxi').value === '1');
      try{
        curUser = await adm('/admin/user/set', { uid: curUser.uid, patch: { gangName, lingxi } });
        render();
        alert('已保存：' + (lingxi ? '灵犀身份已开通' : '灵犀身份未开通') + ' · 帮派 ' + (gangName || '未认证'));
      }catch(e){ alert(e.message); }
      return;
    }
    if (a === 'savePots'){
      if (!curUser) return;
      if (!curUser.room) return alert('这个玩家还没入住，没有花盆可设置');
      const rows = Array.from(document.querySelectorAll('#adPotRows [data-pot]'));
      const pots = rows.map(r => ({
        i: +r.dataset.pot,
        lock: r.querySelector('.potLock').value,
        paid: !!(r.querySelector('.potPaid') && r.querySelector('.potPaid').checked)
      }));
      try{
        await adm('/admin/user/set', { uid: curUser.uid, patch: { pots } });
        curUser = await adm('/admin/user?uid=' + encodeURIComponent(curUser.uid), {}, 'GET');
        render(); alert('花盆锁已保存，玩家重新进阳台就生效');
      }catch(e){ alert(e.message); }
      return;
    }
    if (a === 'kickUser'){
      if (!confirm('确定把 TA 踢下线？')) return;
      try{ await adm('/admin/kick', { uid: curUser.uid }); alert('已踢下线'); }
      catch(e){ alert(e.message); }
      return;
    }
    if (a === 'delUser'){
      if (!curUser) return;
      if (prompt('删除「' + curUser.nickname + '」的账号和全部数据？输入 DELETE 确认') !== 'DELETE') return;
      try{
        await adm('/admin/user/del', { uid: curUser.uid });
        curUser = null; alert('已删除');
        tab = 'player'; render();
      }catch(e){ alert(e.message); }
      return;
    }
    if (a === 'saveAnnounce'){
      const txt = el('anText').value.slice(0, 600);
      try{ await adm('/admin/announce', { text: txt }); el('anOut').innerHTML = '<span class="ok">公告已保存，玩家下次打开「公告」就能看到</span>'; }
      catch(e){ el('anOut').innerHTML = '<span class="err">' + esc(e.message) + '</span>'; }
      return;
    }
    if (a === 'clearAnnounce'){
      try{ await adm('/admin/announce', { text: '' }); el('anText').value = ''; el('anOut').innerHTML = '<span class="ok">公告已清空</span>'; }
      catch(e){ el('anOut').innerHTML = '<span class="err">' + esc(e.message) + '</span>'; }
      return;
    }
    if (a === 'delAllUsers'){
      /* 第 75 版：手机上没有好用的 prompt，改成面板里输入确认词 */
      const key = (el('delKey') && el('delKey').value || '').trim();
      if (key !== 'DELETE ALL'){
        el('delOut').innerHTML = '<span class="err">先把上方输入框填成 DELETE ALL（全大写）再点清空</span>';
        if (el('delKey')) el('delKey').focus();
        return;
      }
      b.disabled = true;
      try{
        const r = await adm('/admin/users/del-all', {});
        const d = r.detail || {};
        const NAMES = { users:'账号', rooms:'房间', plots:'花盆', mutations:'异变', boards:'展示栏', yarddaily:'后院输出',
                        mails:'邮件', relations:'好友', visits:'来访', msgs:'聊天', ledger:'流水', broadcasts:'公告' };
        const rows = Object.keys(d).map(k => (NAMES[k] || k) + ' ' + d[k]).join(' · ');
        try{ localStorage.removeItem('lingxi_token'); localStorage.removeItem('lingxi_nick'); }catch(e){}
        el('delOut').innerHTML = '<div class="ok">已清空 ' + (r.removed || 0) + ' 条记录</div>' +
          '<div style="font-size:11px;opacity:.75;margin-top:4px;line-height:1.6">' + esc(rows) + '</div>' +
          '<div class="adTip">账号已全部删除（包括当前这个），点下面的按钮回登录门，用新账号重新注册进楼。</div>' +
          '<button id="delReload" class="ghost" style="margin-top:8px">回到登录门</button>';
        const rb = document.getElementById('delReload');
        if (rb) rb.onclick = () => location.reload();
      }catch(e){ b.disabled = false; el('delOut').innerHTML = '<span class="err">' + esc(e.message) + '</span>'; }
      return;
    }
    if (a === 'mailUser'){
      tab = 'mail'; render();
      setTimeout(() => { el('mlTo').value = 'one'; el('mlTo').dispatchEvent(new Event('change')); el('mlUid').value = curUser.uid; }, 60);
      return;
    }
    if (a === 'grantMut'){
      const score = num(el('adMutScore').value);
      const body = { uid: curUser.uid, mut: {
        crop: el('adMutCrop').value, count: 1,
        score: score > 0 ? score : 0,
        scoreMin: num(el('adMutMin').value, 1), scoreMax: num(el('adMutMax').value, 999999),
        star: num(el('adMutStar').value, 1)
      } };
      try{ await adm('/admin/grant', body); curUser = await adm('/admin/user?uid=' + encodeURIComponent(curUser.uid), {}, 'GET'); render(); alert('已发放'); }
      catch(e){ alert(e.message); }
      return;
    }
    if (a === 'grantWater'){
      const n = Math.max(1, num(el('adGiveWater').value, 1));
      try{
        await adm('/admin/grant', { uid: curUser.uid, tools: { autoWater: n } });
        curUser = await adm('/admin/user?uid=' + encodeURIComponent(curUser.uid), {}, 'GET');
        render(); alert('已发放自动浇水 ×' + n);
      }catch(e){ alert(e.message); }
      return;
    }
    if (a === 'grantSkin'){
      const k = el('adGiveSkin') ? el('adGiveSkin').value : '';
      if (!k) return alert('先在左边的下拉框里选一套皮肤');
      try{
        await adm('/admin/grant', { uid: curUser.uid, skins: [k] });
        curUser = await adm('/admin/user?uid=' + encodeURIComponent(curUser.uid), {}, 'GET');
        render(); alert('已发放皮肤');
      }catch(e){ alert(e.message); }
      return;
    }
    if (a === 'rooms'){
      el('adRooms').innerHTML = '<div class="adTip">加载中…</div>';
      try{
        const f = el('adFloor').value;
        const d = await adm('/admin/rooms' + (f ? ('?floor=' + f) : ''), {}, 'GET');
        el('adRooms').innerHTML = (d.rooms || []).map(r => `<div class="adItem">
          <b>${esc(r.no)}</b><span>${esc(r.name || '')} · ${r.members.length}人 · 作物 ${r.plants}</span>
          <button class="ghost" data-a="clearRoom" data-room="${esc(r.no)}">清空</button></div>`).join('') || '<div class="adTip">没有房间</div>';
      }catch(e){ el('adRooms').innerHTML = `<div class="adTip err">${esc(e.message)}</div>`; }
      return;
    }
    if (a === 'clearRoom'){
      if (!confirm('清空 ' + b.dataset.room + ' 的所有作物？')) return;
      try{ await adm('/admin/rooms/clear', { roomNo: b.dataset.room }); el('adRooms').innerHTML = '<div class="adTip ok">已清空，点刷新查看</div>'; }
      catch(e){ alert(e.message); }
      return;
    }
    if (a === 'addBand'){
      const box = el('adBands');
      const d = document.createElement('div');
      d.className = 'adRow band';
      d.innerHTML = `<input class="bMin" type="number" value="1"><span>~</span><input class="bMax" type="number" value="999"><input class="bW" type="number" step="0.1" value="1"><button class="ghost" data-a="delBand">删</button>`;
      box.appendChild(d); return;
    }
    if (a === 'delBand'){ b.closest('.band').remove(); return; }
    if (a === 'saveMut'){
      const bands = Array.from(document.querySelectorAll('#adBands .band')).map(r => ({
        min: num(r.querySelector('.bMin').value, 1),
        max: num(r.querySelector('.bMax').value, 999999),
        weight: num(r.querySelector('.bW').value, 0)
      })).filter(x => x.weight > 0 && x.max >= x.min);
      const mutChance = { cabbage: num(el('mcC').value), potato: num(el('mcP').value), tomato: num(el('mcT').value) };
      try{ await adm('/admin/config', { mutationBands: bands, mutChance }); alert('已保存'); }
      catch(e){ alert(e.message); }
      return;
    }
    if (a === 'genCode'){
      const mode = el('cdMode').value;
      const custom = mode === 'custom'
        ? el('cdCustom').value.split(/\n+/).map(x => x.trim()).filter(Boolean)
        : null;
      const body = {
        count: custom ? custom.length : num(el('cdCount').value, 1),
        coins: num(el('cdCoins').value),
        vip: num(el('cdVip').value),
        kind: el('cdKind').value,
        maxUses: num(el('cdUses').value, 1),
        custom
      };
      const bag = {}, seeds = {};
      const map = [['cdBagC','cabbage'],['cdBagP','potato'],['cdBagT','tomato']];
      map.forEach(([id, k]) => { const v = num(el(id).value); if (v > 0) bag[k] = v; });
      map.forEach(([id, k]) => { const v = num(el('cdSeed' + id.slice(-1)).value); if (v > 0) seeds[k] = v; });
      const mc = el('cdMutCrop').value;
      const reward = {};
      if (Object.keys(bag).length) reward.bag = bag;
      if (Object.keys(seeds).length) reward.seeds = seeds;
      if (mc){ reward.mut = { crop: mc, score: num(el('cdMutScore').value), scoreMin: 1, scoreMax: 999999, star: 1, count: num(el('cdMutCount').value, 1) }; }
      // 第 66 版：兑换码也能发自动浇水道具
      const cw = num(el('cdToolW') ? el('cdToolW').value : 0, 0);
      if (cw > 0) reward.tools = { autoWater: Math.min(99, Math.round(cw)) };
      const cdSkin = el('cdSkin') ? el('cdSkin').value : '';
      if (cdSkin) reward.skins = [cdSkin];
      if (Object.keys(reward).length) body.reward = reward;
      try{
        const d = await adm('/admin/codes/generate', body);
        lastCodes = d.codes || [];
        el('cdOut').innerHTML = `<div class="adTip ok">生成了 ${lastCodes.length} 张</div>
          <div class="adCodes">${lastCodes.map(c => `<span>${esc(c)}</span>`).join('')}</div>`;
      }catch(e){ el('cdOut').innerHTML = `<div class="adTip err">${esc(e.message)}</div>`; }
      return;
    }
    if (a === 'codes'){ loadCodes(); return; }
    if (a === 'codeFilter'){ cdFilter = b.dataset.f || 'all'; loadCodes(); return; }
    if (a === 'toggleCode'){
      b.disabled = true;
      try{
        await adm('/admin/codes/disable', { code: b.dataset.code, disabled: b.dataset.off === '1' });
        await loadCodes();
      }catch(e){ b.disabled = false; alert(e.message || '操作失败'); }
      return;
    }
    if (a === 'copyCode'){
      const code = b.dataset.code || '';
      try{ await navigator.clipboard.writeText(code); b.textContent = '已复制'; }
      catch(e){ prompt('复制这个码：', code); }
      setTimeout(() => { b.textContent = '复制'; }, 1200);
      return;
    }
    if (a === 'loadGlobal'){
      try{
        const d = await adm('/admin/global-mails', {}, 'GET');
        const rows = (d && d.list) || [];
        el('adGlobalMails').innerHTML = rows.length ? rows.map(m =>
          `<div class="adItem"><b>${esc(m.title)}</b>
            <span>${m.status === 'revoked' ? '已撤回' : '生效中'} · 阅读 ${m.readCount || 0} 人 · ${new Date((m.createdAt || 0) * 1000).toLocaleString('zh-CN')}</span>
            ${m.status === 'active' ? `<button class="ghost" data-a="revokeMail" data-id="${esc(m.id)}">撤回</button>` : ''}
          </div>`).join('') : '<div class="adTip">没有全服邮件</div>';
      }catch(e){ el('adGlobalMails').innerHTML = '<div class="adTip err">' + esc(e.message) + '</div>'; }
      return;
    }
    if (a === 'revokeMail'){
      if (!confirm('撤回这封全服邮件？撤回后未领取的玩家将看不到、也领不到（已领取的不回收）')) return;
      b.disabled = true;
      try{
        await adm('/admin/mail/revoke', { id: b.dataset.id, reason: '控制台撤回' });
        alert('已撤回');
        document.querySelector('[data-a="loadGlobal"]')?.click();
      }catch(e){ b.disabled = false; alert(e.message || '撤回失败'); }
      return;
    }
    if (a === 'sendMail'){
      const rawTo = el('mlTo').value === 'one' ? el('mlUid').value.trim() : 'all';
      if (!rawTo) return alert('请填写玩家 UID / 昵称 / 房间号');
      const to = rawTo === 'all' ? 'all' : rawTo.split(/[,，\s]+/).filter(Boolean);
      const bag = {}, seeds = {};
      [['mlBagC','cabbage'],['mlBagP','potato'],['mlBagT','tomato']].forEach(([id, k]) => { const v = num(el(id).value); if (v > 0) bag[k] = v; });
      [['mlSeedC','cabbage'],['mlSeedP','potato'],['mlSeedT','tomato']].forEach(([id, k]) => { const v = num(el(id).value); if (v > 0) seeds[k] = v; });
      const mc = el('mlMutCrop').value;
      const body = {
        to, title: el('mlTitle').value || '系统邮件', body: el('mlBody').value,
        coins: num(el('mlCoins').value),
        bag: Object.keys(bag).length ? bag : null,
        seeds: Object.keys(seeds).length ? seeds : null,
        mut: mc ? { crop: mc, score: num(el('mlMutScore').value), count: num(el('mlMutCount').value, 1) } : null,
        // 第 66 版：邮件附件可带自动浇水道具
        tools: num(el('mlToolW') ? el('mlToolW').value : 0, 0) > 0
          ? { autoWater: Math.min(99, Math.round(num(el('mlToolW').value, 0))) } : null,
        skins: (el('mlSkin') && el('mlSkin').value) ? [el('mlSkin').value] : null
      };
      try{
        const d = await adm('/admin/mail', body);
        el('mlOut').innerHTML = d && d.mode === 'global'
          ? '<div class="adTip ok">全服邮件已写入 global_mail 一条记录（不遍历玩家表），玩家拉取时自动合并</div>'
          : `<div class="adTip ok">个人邮件已写入 player_mail（${(d && d.count) || 1} 位收件人，在线红点即时提示）</div>`;
      }
      catch(e){ el('mlOut').innerHTML = `<div class="adTip err">${esc(e.message)}</div>`; }
      return;
    }
    if (a === 'mtOn' || a === 'mtOff'){
      if (a === 'mtOn' && !confirm('开启维护？玩家将无法进入公寓')) return;
      try{ await adm('/admin/maintenance', { on: a === 'mtOn', msg: el('mtMsg') ? el('mtMsg').value : '正在更新维护中' }); render(); }
      catch(e){ alert(e.message); }
      return;
    }
    if (a === 'online'){ render(); return; }
    if (a === 'kickOne'){
      if (!confirm('踢出该玩家？')) return;
      try{ await adm('/admin/kick', { uid: b.dataset.uid }); render(); }catch(e){ alert(e.message); }
      return;
    }
    if (a === 'kickAll'){
      if (!confirm('踢出所有在线玩家？')) return;
      try{ await adm('/admin/kick-all', {}); render(); }catch(e){ alert(e.message); }
      return;
    }
  });

  el('adp').addEventListener('change', (ev) => {
    if (ev.target.id === 'cdMode') el('cdCustomRow').style.display = ev.target.value === 'custom' ? 'flex' : 'none';
    if (ev.target.id === 'mlTo') el('mlUid').style.display = ev.target.value === 'one' ? 'block' : 'none';
  });

  /* 入口：连点头像 3 次，或 URL 带 ?admin=1 */
  let taps = [], lastTap = 0;
  document.addEventListener('click', (e) => {
    const av = e.target.closest && e.target.closest('#hAva, #adEntry');
    if (!av) return;
    const now = Date.now();
    taps = taps.filter(t => now - t < 1200);
    taps.push(now);
    if (taps.length >= 3){ taps = []; askKey(); }
  }, true);

  document.addEventListener('dblclick', (e) => {
    if (e.target.closest && e.target.closest('#hAva, #adEntry')){ askKey(); }
  }, true);
  if (PARAM.get('admin') === '1'){
    let tries = 0;
    const waitIn = setInterval(() => {
      tries++;
      const av = document.querySelector('#hAva');
      const g = document.getElementById('gate');
      const logged = !g || !g.classList.contains('on');
      if ((av && logged) || tries > 40){ clearInterval(waitIn); askKey(); }
    }, 500);
  }
  window.__openAdmin = askKey;
})();



/* ================= 玩家收件箱（第 59 版） ================= */
(function(){
  const PARAM = new URLSearchParams(location.search);
  const API = PARAM.get('api') || '';
  const tok = () => { try{ return localStorage.getItem('lingxi_token') || ''; }catch(e){ return ''; } };

  async function call(path, body, method){
    const payload = Object.assign({ r: path, m: method || 'POST', t: tok() }, body || {});
    const r = await fetch(API, { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify(payload) });
    const j = await r.json();
    if (!j || j.ok !== true) throw new Error((j && j.message) || '请求失败');
    return j.data;
  }
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  let list = [];

  function attachText(a){
    if (!a) return '';
    const out = [];
    if (a.coins) out.push(`🪙 ${fmtCoin(a.coins)} 灵犀币`);
    const nm = { cabbage:'白菜', potato:'土豆', tomato:'番茄' };
    if (a.bag) Object.keys(a.bag).forEach(k => { if (a.bag[k]) out.push(`🥬 ${nm[k] || k} ×${a.bag[k]}`); });
    if (a.seeds) Object.keys(a.seeds).forEach(k => { if (a.seeds[k]) out.push(`🌱 ${nm[k] || k}种子 ×${a.seeds[k]}`); });
    if (a.mut) out.push(`💎 ${nm[a.mut.crop] || a.mut.crop}异变 ×${a.mut.count || 1}`);
    if (a.tools && a.tools.autoWater) out.push(`🌊 自动浇水 ×${a.tools.autoWater}`);
    return out.join(' · ');
  }

  function paint(){
    const box = document.getElementById('mbList');
    if (!box) return;
    if (!list.length){ box.innerHTML = '<div class="mbTip">还没有邮件</div>'; return; }
    box.innerHTML = list.map(m => {
      const hasAt = !!(m.attach && (m.attach.coins || m.attach.bag || m.attach.seeds || m.attach.mut
        || (m.attach.tools && m.attach.tools.autoWater)));
      const got = m.claimed;
      const at = attachText(m.attach);
      /* 第 82 版：全服邮件（拉模式）/ 个人邮件（推模式）分别带来源标签 */
      const tag = `<span class="mbTag ${m.kind === 'global' ? 'g' : 'p'}">${m.kind === 'global' ? '全服' : '个人'}</span>`;
      return `<div class="mbCard">
        <div class="mbTop"><b>${tag}${esc(m.title || '系统邮件')}</b><span>${mailTime(m.createdAt)}</span></div>
        <div class="mbBody">${esc(m.body || '')}</div>
        ${hasAt ? `<div class="mbAtt">${esc(at)}</div>` : ''}
        ${hasAt ? (got ? '<div class="mbGot">已领取</div>' : `<button class="mbGet" data-id="${esc(m.id)}" data-kind="${esc(m.kind || 'personal')}">领取附件</button>`) : ''}
      </div>`;
    }).join('');
    /* 第 82 版：红点按「未读」算，合住申请这类没有附件的通知也会亮 */
    const n = list.filter(m => !m.read).length;
    const b = document.getElementById('mailCount');
    if (b){ b.textContent = n > 99 ? '99+' : String(n); b.classList.toggle('zero', n === 0); }
    /* 第 82 版：新 HUD 的邮件按钮用 i[data-unread] 画红点 */
    const hi = document.querySelector('.ghIco[data-h="mail"] i');
    if (hi){ if (n > 0) hi.dataset.unread = n > 99 ? '99+' : String(n); else hi.removeAttribute('data-unread'); }
  }

  async function refresh(){
    if (!tok()) return;
    try{
      const d = await call('/mail/list?fresh=1', {}, 'GET');
      const cut = Date.now() - 15*86400*1000;
      list = (d.list || []).filter(m=>{
        let n = Number(m.createdAt) || 0; if (n && n < 1e12) n *= 1000;
        return !n || n >= cut;
      });
      paint();
    }catch(e){}
  }

  /* createdAt 是「秒」，直接 new Date 会被当成毫秒而显示成 1970 年的错时间 */
  function mailTime(t){
    let n = Number(t) || 0;
    if (n && n < 1e12) n *= 1000;
    if (!n) n = Date.now();
    try{ return new Date(n).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}); }
    catch(e){ return ''; }
  }
  async function open(){
    const box = document.getElementById('mailBox');
    box.classList.add('on');
    paint();
    await refresh();
    /* 打开收件箱就把当前列表标为已读，红点立即消失 */
    try{
      const ids = list.map(m=>m.id).filter(Boolean);
      if(ids.length) await call('/mail/read', { ids }, 'POST');
      list.forEach(m=>{ m.read = true; });
      paint();
    }catch(e){}
  }
  function close(){ document.getElementById('mailBox').classList.remove('on'); }

  document.addEventListener('click', async (ev) => {
    const btn = ev.target.closest && ev.target.closest('#mailBtn');
    if (btn){ open(); return; }
    if (ev.target.id === 'mbClose'){ close(); return; }
    const g = ev.target.closest && ev.target.closest('.mbGet');
    if (g){
      g.disabled = true; g.textContent = '领取中…';
      try{
        const r = await call('/mail/claim', { id: g.dataset.id, kind: g.dataset.kind || 'personal' });
        await refresh();
        // 领取后金币/背包要立刻在顶栏和背包里可见
        try{
          if (r && typeof r.coins === 'number'){ state.coins = r.coins; renderCoins(true); }
          if (r && r.tools && r.tools.autoWater > 0){
            state.tools = state.tools || {};
            state.tools.autoWater = (state.tools.autoWater | 0) + r.tools.autoWater;
            try{ toast('自动浇水 ×' + r.tools.autoWater + ' 已到账，作物永远水润 🌊'); }catch(_){}
          }
          if (typeof window.__lxRefreshMe === 'function') await window.__lxRefreshMe();
        }catch(_){}
      }
      catch(e){ g.disabled = false; g.textContent = (e && e.message) ? e.message : '领取失败，重试'; }
    }
  });

  window.__openMail = open;
  window.__refreshMail = refresh;
  setTimeout(refresh, 1500);

  /* 第 82 版：新邮件通知（等价 WebSocket 的实时红点）
     服务端在写 player_mail 时同步写 mail_notify；客户端每 10 秒读一次通知表，
     ts 变了就立刻刷新列表并弹一条「收到新邮件」，比 60 秒整表轮询更轻也更及时。 */
  let _mailTs = 0, _mailUnread = -1;
  async function pollNotify(){
    if (!tok() || document.hidden) return;
    try{
      const d = await call('/mail/notify', {}, 'GET');
      const ts = Number(d && d.ts) || 0;
      const un = Number(d && d.unread) || 0;
      const fresh = (ts > _mailTs) || (un > _mailUnread && _mailUnread >= 0);
      _mailTs = ts; _mailUnread = un;
      if (fresh){
        await refresh();
        if (ts > 0) toastOr('📩 收到新邮件' + (d.title ? '：' + d.title : ''));
      }
    }catch(e){}
  }
  setTimeout(pollNotify, 1000);
  setInterval(pollNotify, 10000);
  setInterval(()=>{ if(!document.hidden) refresh(); }, 60000);
})();



/* ===== 第 71 版：全部主脚本执行完毕，收掉启动遮罩 =====
   放在最后一个脚本块之后，确保所有函数（含 #enterBtn 的点击绑定）都已就位。 */
(function(){
  window.__lxReady = true;
  try{ if(window.__lxBootMask) window.__lxBootMask(false); }catch(e){}
  document.documentElement.setAttribute('data-lx-ready', '1');
  /* 版本自检：设置页显示「前端 build84 · 后端 r36」，一眼看出云函数有没有更新 */
  setTimeout(function(){
    var el = document.getElementById('verLineApi');
    if(!el) return;
    var p = (typeof api === 'function') ? api('GET', '/health') : Promise.reject(new Error('no api'));
    p.then(function(d){
      var b = (d && d.build) || '未知';
      var okVer = /r3[1-9]/.test(String(b));
      el.textContent = '前端 build84 · 后端 ' + b + (okVer ? '' : '（云函数还是旧版，请重新部署）');
      el.style.color = okVer ? '' : '#C0392B';
    }).catch(function(e){
      el.textContent = '后端连不上：' + ((e && e.message) || '');
      el.style.color = '#C0392B';
    });
  }, 1500);
  /* 玩家在加载期间点过「进入公寓」→ 自动继续，不用再点一次 */
  try{
    if(window.__pendingEnter){
      window.__pendingEnter = false;
      var b = document.getElementById('enterBtn');
      if(b) setTimeout(function(){ b.click(); }, 60);
    }
  }catch(e){}
})();

/* =========================================================================
   第 78 版：段位系统 + 权利争夺（PVP）
   - 后院左上角段位牌 → 段位中枢（第一名形象 / 我的段位 / 战绩 / 匹配 / 段位榜）
   - 选择最多 2 颗异变作物 → 3 秒倒计时 → 战斗（普攻冲撞 + 技能特效）
   - 伤害：乘法叠加 + 防御减免 + 穿透 + 保底 10% + 暴击 1.5 + 真伤/百分比
   - 能量：双方 50 起、每秒 +5；技能 10 / 30 / 80；释放有 0.5~1 秒后摇
   ========================================================================= */
(function(){
  'use strict';

  var $ = function(id){ return document.getElementById(id); };
  var RANKS = [
    { name:'初心萤草', icon:'🌱', color:'#8FD18A' },
    { name:'百花神农', icon:'🌼', color:'#F0C35A' },
    { name:'月华圣灵', icon:'🌙', color:'#A9B8F2' },
    { name:'仙风灵雨', icon:'🌦️', color:'#7ED3CB' },
    { name:'长生天成', icon:'🌿', color:'#6FC46B' },
    { name:'星垂云台', icon:'⭐', color:'#F6B45E' },
    { name:'万象玄机', icon:'🔮', color:'#C78BF0' },
    { name:'星河万里', icon:'🌌', color:'#7FA8FF' }
  ];
  var SKILLS = {
    cabbage: { name:'生命回流', icon:'🥬', cost:10, cd:7.5, cast:.5, multi:0 },
    potato:  { name:'荆棘壁垒', icon:'🥔', cost:30, cd:10, cast:.8, multi:0 },
    tomato:  { name:'末日审判', icon:'🍅', cost:80, cd:12, cast:1.0, multi:3.0 }
  };
  var RH = { open:false, board:null, record:null, loadedBoard:false };
  var PK = { open:false, list:[], sel:[], match:null, loading:false, team:[], presetMode:false };
  var B = null;   // 战斗实例
  var rafId = 0;

  function fmtScore(n){
    n = Math.max(0, Math.round(+n || 0));
    if (typeof fmt === 'function') { try{ return fmt(n); }catch(e){} }
    return n >= 10000 ? (n / 10000).toFixed(1) + ' 万' : String(n);
  }
  function rankNow(){
    var r = (state.user && state.user.rank) || null;
    if (!r) r = { pts:0, tier:1, icon:'🌱', name:'初心萤草', pct:0, next:100, wins:0, losses:0, hidden:1000, top:false };
    return r;
  }
  window.__paintTierBadge = function(){
    var r = rankNow();
    var i = $('yTierIco'), n = $('yTierName'), p = $('yTierPts');
    if (i) i.textContent = r.icon || '🌱';
    if (n) n.textContent = r.name || '初心萤草';
    if (p) p.textContent = (r.pts || 0) + ' 分';
  };

  /* ---------------- 段位中枢 ---------------- */
  function paintMe(){
    var r = rankNow();
    var ico = $('rhTierIcon'), nm = $('rhTierName'), sub = $('rhTierSub'),
        fill = $('rhBarFill'), txt = $('rhBarTxt');
    if (ico) ico.textContent = r.icon || '🌱';
    if (nm) nm.textContent = r.name || '初心萤草';
    if (sub){
      sub.textContent = r.top
        ? ((r.pts || 0) + ' 分 · 已登顶星河万里')
        : ((r.pts || 0) + ' 分 · 距晋级还差 ' + (r.next || 0) + ' 分');
    }
    if (fill) fill.style.width = (r.top ? 100 : Math.max(0, Math.min(100, r.pct || 0))) + '%';
    if (txt) txt.textContent = r.top ? 'MAX' : ((r.pct || 0) + '/100');
    window.__paintTierBadge();
  }

  function paintChampion(){
    var pic = $('rhChampPic'), nm = $('rhChampName'), tp = $('rhChampTier');
    var c = RH.board && RH.board.champion;
    /* 第 79 版：图片节点只建一次，后续只换 src。
       旧写法每次刷新都 innerHTML 重建 <img>，图片解码那一下整块会白闪。 */
    var img = pic ? pic.querySelector('img.rhChampImg') : null;
    if (!c){
      if (pic){
        if (img) img.remove();
        if (!pic.querySelector('.none')) pic.insertAdjacentHTML('beforeend', '<span class="none">👑</span>');
      }
      if (nm) nm.textContent = '虚位以待';
      if (tp) tp.innerHTML = '<i>—</i><em>等待第一位登顶的人</em>';
      return;
    }
    var src = '';
    try{
      if (c.avatar && window.__lxChar && window.__lxChar.bodyDataURL)
        src = window.__lxChar.bodyDataURL(c.avatar, 0, 300, 495);
      else if (c.avatar && typeof cardHeroSrc === 'function')
        src = cardHeroSrc(c.avatar);
    }catch(e){}
    if (!src) src = (window.LINGXI_ASSETS || {}).avatar || '';
    if (pic){
      var none = pic.querySelector('.none'); if (none) none.remove();
      if (!img){
        img = document.createElement('img');
        img.className = 'rhChampImg'; img.alt = '';
        pic.appendChild(img);
      }
      if (src && img.getAttribute('src') !== src) img.src = src;
    }
    if (nm) nm.textContent = c.nickname || '住户';
    if (tp) tp.innerHTML = '<i>' + (c.icon || '🌱') + '</i><em>' + (c.name || '初心萤草') + ' · ' + (c.pts || 0) + ' 分</em>';
  }

  async function loadBoard(force){
    if (!ONLINE){
      RH.board = { list:[{ no:1, nickname: (state.nickname || '我'), avatar: state.avatar, pts: rankNow().pts, name: rankNow().name, icon: rankNow().icon, wins: rankNow().wins, losses: rankNow().losses, me:true }],
                   champion:null, me:null, total:1 };
      RH.board.champion = RH.board.list[0];
      RH.board.me = RH.board.list[0];
      return RH.board;
    }
    if (RH.board && RH.loadedBoard && !force) return RH.board;
    try{
      var d = await api('GET', '/pvp/rank');
      RH.board = d || null;
      RH.loadedBoard = true;
    }catch(e){
      RH.board = RH.board || { list:[], champion:null, me:null, total:0 };
      toast(e.message || '段位榜加载失败');
    }
    return RH.board;
  }

  function rowBoard(x, idx){
    var me = x.me ? ' style="border-color:rgba(255,222,158,.65);background:linear-gradient(90deg,rgba(242,200,118,.16),rgba(255,236,200,.04))"' : '';
    var top = idx === 0 ? ' top1' : idx === 1 ? ' top2' : idx === 2 ? ' top3' : '';
    return '<div class="rhRow"' + me + '>' +
      '<div class="no' + top + '">' + (x.no || idx + 1) + '</div>' +
      '<div class="who"><b>' + esc(x.nickname || '住户') + (x.me ? '（我）' : '') + '</b>' +
      '<span>' + (x.icon || '🌱') + ' ' + (x.name || '') + ' · ' + (x.wins || 0) + '胜 ' + (x.losses || 0) + '负</span></div>' +
      '<div class="val">' + (x.pts || 0) + ' 分</div></div>';
  }
  function esc(s){
    return String(s == null ? '' : s).replace(/[&<>"]/g, function(c){
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c];
    });
  }

  async function openBoard(){
    $('rhBoard').classList.add('on');
    $('rhBoardList').innerHTML = '<div class="rhEmpty">正在拉取段位榜…</div>';
    var b = await loadBoard(true);
    var list = (b && b.list) || [];
    $('rhBoardSub').textContent = '全服 ' + ((b && b.total) || list.length) + ' 人';
    $('rhBoardList').innerHTML = list.length
      ? list.map(rowBoard).join('')
      : '<div class="rhEmpty">还没有人上榜<br>去打一场，第一名就是你</div>';
    paintChampion();
  }

  function rowRecord(x){
    var win = !!x.win;
    var d = new Date((x.at || 0) * 1000);
    var hh = ('0' + d.getHours()).slice(-2), mm = ('0' + d.getMinutes()).slice(-2);
    return '<div class="rhRow ' + (win ? 'win' : 'lose') + '">' +
      '<div class="no">' + (win ? '胜' : '负') + '</div>' +
      '<div class="who"><b>' + (win ? '击败 ' : '不敌 ') + esc(x.opp || '对手') + '</b>' +
      '<span>' + (mm ? hh + ':' + mm + ' · ' : '') + '输出 ' + fmtScore(x.dmg) + ' · 承伤 ' + fmtScore(x.taken) + '</span></div>' +
      '<div class="val ' + (x.delta >= 0 ? 'up' : 'down') + '">' + (x.delta >= 0 ? '+' : '') + (x.delta || 0) + '</div></div>';
  }

  async function openRecord(){
    $('rhRecord').classList.add('on');
    $('rhRecList').innerHTML = '<div class="rhEmpty">正在读取战绩…</div>';
    var log = [];
    try{
      if (ONLINE){ var d = await api('GET', '/pvp/record'); log = (d && d.log) || []; }
      else { log = JSON.parse(localStorage.getItem('lingxi_pvp_log') || '[]'); }
    }catch(e){ toast(e.message || '战绩加载失败'); }
    RH.record = log;
    $('rhRecSub').textContent = '最近 ' + log.length + ' 场';
    $('rhRecList').innerHTML = log.length
      ? log.map(rowRecord).join('')
      : '<div class="rhEmpty">还没有战绩<br>点「开始匹配」打第一场</div>';
  }

  async function openRankHub(){
    if (RH.open) return;
    RH.open = true;
    document.body.classList.add('rhOpen');
    $('rankHub').classList.add('on');
    paintMe();
    paintChampion();
    loadPreset().catch(function(){});
    loadBoard(false).then(function(){ paintChampion(); });
    if (ONLINE){
      try{
        var d = await api('GET', '/pvp/rank');
        if (d && d.me){
          state.user.rank = d.me;
          paintMe();
        }
      }catch(e){}
    }
  }
  function closeRankHub(){
    RH.open = false;
    document.body.classList.remove('rhOpen');
    $('rankHub').classList.remove('on');
    $('rhRecord').classList.remove('on');
    $('rhBoard').classList.remove('on');
  }

  /* ---------------- 选人 ---------------- */
  function mutList(){
    var out = [];
    try{
      if (window.__yardMuts) out = window.__yardMuts() || [];
    }catch(e){}
    if (!out.length && state.mut && state.mut.length){
      out = state.mut.map(function(m, i){ return { id: m.id || ('local_' + i), crop: m.k || m.crop, score: m.score || 0, star: m.star || 1 }; });
    }
    return out.slice().sort(function(a, b){ return b.score - a.score; });
  }

  async function openPick(presetMode){
    PK.open = true;
    PK.presetMode = !!presetMode;
    PK.sel = PK.presetMode ? PK.team.map(x=>x.id).slice(0,2) : [];
    $('pvpPick').classList.add('on');
    const top = document.querySelector('#pvpPick .ppTop span');
    if(top) top.textContent = PK.presetMode ? '预设出战位' : '最多 2 颗';
    $('ppGo').textContent = PK.presetMode ? '保存出战' : '开始匹配';
    $('ppGrid').innerHTML = '<div class="rhEmpty">正在读取异变作物…</div>';
    if (ONLINE && (!window.__yardMuts || !(window.__yardMuts() || []).length)){
      try{
        var d = await api('GET', '/mutations');
        PK.list = (d.list || []).map(function(m){ return { id:m.id, crop:m.crop, score:+m.score || 0, star:+m.star || 1 }; });
      }catch(e){ PK.list = []; }
    }else{
      PK.list = mutList();
    }
    renderPick();
    $('ppGo').textContent = PK.presetMode ? '保存出战' : '开始匹配';
  }

  function renderPick(){
    var g = $('ppGrid');
    if (!PK.list.length){
      g.innerHTML = '<div class="rhEmpty" style="grid-column:1/3">还没有异变作物<br>先去后院种出异变，再来参加权利争夺</div>';
    }else{
      g.innerHTML = PK.list.map(function(m, i){
        var sel = PK.sel.indexOf(m.id) >= 0;
        var c = CROPS[m.crop] || {};
        var stars = '';
        var st = Math.max(1, Math.min(5, m.star || 1));
        for (var k = 0; k < st; k++) stars += '★';
        return '<button class="pickCard' + (sel ? ' sel' : '') + '" data-i="' + i + '">' +
          '<span class="stars">' + stars + '</span><span class="pick">✓</span>' +
          '<img src="' + (c.mutIcon || c.icon || '') + '" alt="">' +
          '<b>' + (c.mutName || c.name || '异变作物') + '</b>' +
          '<span class="sub">' + fmtScore(m.score) + ' 分</span>' +
          '<span class="sub">攻 ' + stBrief(m).atk + ' / 血 ' + stBrief(m).hp + '</span></button>';
      }).join('');
      Array.prototype.forEach.call(g.querySelectorAll('.pickCard'), function(el){
        el.onclick = function(){ toggleSel(el.getAttribute('data-i')); };
      });
    }
    paintPickBar();
  }
  function stBrief(m){
    var s = Math.max(0, +m.score || 0), st = Math.max(1, Math.min(5, +m.star || 1));
    var b = Math.max(1, Math.min(10, Math.floor(s / 100000) + 1));
    var coef = b <= 1 ? 1 : 1 + 0.5 * (b - 1);
    var mul = [0, 1, 1.15, 1.30, 1.45, 1.60][st];
    return { atk: Math.round((10 + s / 100) * coef * mul), def: Math.round((5 + s / 200) * coef * mul),
             hp: Math.round((50 + s / 20) * coef * mul) };
  }
  function toggleSel(i){
    var m = PK.list[+i];
    if (!m) return;
    var at = PK.sel.indexOf(m.id);
    if (at >= 0) PK.sel.splice(at, 1);
    else if (PK.sel.length >= 2){ toast('最多只能选 2 颗'); return; }
    else PK.sel.push(m.id);
    beep(600 + PK.sel.length * 80, .06, 'sine', .03);
    renderPick();
  }
  function paintPickBar(){
    $('ppSel').textContent = '已选 ' + PK.sel.length + '/2';
    $('ppGo').disabled = PK.sel.length < 1 || PK.loading;
  }

  /* ---------------- 第 82 版：出战位预设 ---------------- */
  function teamFromLocal(){
    try{
      const ids = JSON.parse(localStorage.getItem('lingxi_pvp_team') || '[]');
      const all = mutList();
      return ids.map(id=>all.find(m=>String(m.id)===String(id))).filter(Boolean).slice(0,2)
        .map(m=>({ id:m.id, crop:m.crop, score:+m.score||0, star:+m.star||1 }));
    }catch(e){ return []; }
  }
  async function loadPreset(){
    if(ONLINE){
      try{
        const d = await api('GET','/pvp/team');
        PK.team = (d && d.team) ? d.team : [];
      }catch(e){ PK.team = PK.team || []; }
    }else{
      PK.team = teamFromLocal();
    }
    paintPreset();
    return PK.team;
  }
  function presetSlotHtml(m, i){
    if(!m) return `＋ 点此预设`;
    const c = CROPS[m.crop] || {};
    const st = Math.max(1, Math.min(5, +m.star || 1));
    return `<img src="${c.mutIcon || c.icon || ''}" alt=""><div class="tx"><b>${c.mutName || c.name || '异变作物'} ${'★'.repeat(st)}</b><span>${fmtScore(m.score)} 分</span></div>`;
  }
  function paintPreset(){
    [0,1].forEach(i=>{
      const el = $('rhSlot' + i);
      if(!el) return;
      const m = PK.team[i];
      el.classList.toggle('empty', !m);
      el.innerHTML = presetSlotHtml(m, i);
      el.onclick = ()=>openPick(true);
    });
    const hint = $('rhMatchHint');
    if(hint) hint.textContent = PK.team.length ? ('已预设 ' + PK.team.length + ' 颗 · 点上方可换') : '选 2 颗异变作物';
  }
  async function savePresetAndClose(){
    const ids = PK.sel.slice(0,2);
    if(!ids.length) return toast('先选 1~2 颗异变作物');
    PK.loading = true; paintPickBar();
    $('ppGo').textContent = '保存中…';
    try{
      if(ONLINE){
        const d = await api('POST','/pvp/team',{ ids });
        PK.team = (d && d.team) ? d.team : [];
      }else{
        PK.team = ids.map(id=>PK.list.find(m=>m.id===id)).filter(Boolean).slice(0,2);
        try{ localStorage.setItem('lingxi_pvp_team', JSON.stringify(ids)); }catch(e){}
      }
      PK.loading = false; PK.presetMode = false;
      $('pvpPick').classList.remove('on'); PK.open = false;
      paintPreset();
      toast('出战位已保存，下次开始匹配直接用这套 ⚔️');
    }catch(e){
      PK.loading = false; paintPickBar();
      $('ppGo').textContent = '保存出战';
      toast(e.message || '保存失败');
    }
  }

  /* ---------------- 匹配 → 倒计时 → 战斗 ---------------- */
  function sleep(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
  function mmss(sec){
    sec = Math.max(0, Math.round(sec));
    return ('0' + Math.floor(sec/60)).slice(-2) + ':' + ('0' + (sec%60)).slice(-2);
  }

  async function startMatch(presetIds, fromHub, opts){
    const o = opts || {};
    const ids = (presetIds || PK.sel).slice(0, 2);
    if(!ids.length) return toast('先选 1~2 颗异变作物');
    if(PK.loading) return;
    PK.loading = true;
    const btn = fromHub ? $('rhMatchBtn') : $('ppGo');
    const original = btn.innerHTML;
    let tipEl = null;
    if(o.silent){
      tipEl = document.createElement('div');
      tipEl.id = 'mmTip';
      tipEl.style.cssText = 'position:fixed;left:50%;top:42%;transform:translate(-50%,-50%);z-index:1600;display:flex;flex-direction:column;align-items:center;gap:6px;padding:18px 26px;border-radius:16px;background:rgba(20,12,5,.94);border:1px solid rgba(242,200,118,.5);color:#FFE2A6;font-weight:900;font-size:15px;box-shadow:0 12px 30px rgba(0,0,0,.5)';
      tipEl.innerHTML = '<b>' + (o.tip || '正在匹配中…') + '</b><span style="font-size:11px;color:#C6A679;font-weight:800">预计 00:05 · 实际 00:00</span>';
      document.body.appendChild(tipEl);
    }
    const t0 = performance.now();
    const paintMatching = function(){
      const sec = (performance.now() - t0) / 1000;
      const html = '正在匹配中…<br><small style="display:block;font-size:8px;font-weight:800;opacity:.82;letter-spacing:0;margin-top:2px">预计 00:05 · 实际 ' + mmss(sec) + '</small>';
      if(tipEl){ const sp = tipEl.querySelector('span'); if(sp) sp.textContent = '预计 00:05 · 实际 ' + mmss(sec); }
      else btn.innerHTML = html;
    };
    paintMatching();
    const timer = setInterval(paintMatching, 120);
    if(fromHub) btn.disabled = true; else if(!o.silent) paintPickBar();
    let res = null;
    try{
      /* 第 82 版：至少匹配 3 秒；3 秒内没有真人就由服务端/本地兜底成人机 */
      await sleep(3000);
      if(ONLINE){
        res = await api('POST', '/pvp/match', { ids: ids });
      }else{
        res = localMatch(ids);
      }
      const used = (performance.now() - t0) / 1000;
      clearInterval(timer);
      if(tipEl) tipEl.remove();
      else { btn.innerHTML = original; btn.disabled = false; }
      PK.loading = false;
      if(!fromHub && !o.silent) paintPickBar();
      PK.match = res;
      if(fromHub) closeRankHub();
      $('pvpPick').classList.remove('on');
      PK.open = false;
      toast('匹配成功，实际用时 ' + mmss(used) + (res && res.opp && res.opp.bot ? ' · 对手是人机' : ''));
      openBattleCountdown(res);
    }catch(e){
      clearInterval(timer);
      if(tipEl) tipEl.remove();
      else { btn.innerHTML = original; btn.disabled = false; }
      PK.loading = false;
      if(!fromHub && !o.silent) paintPickBar();
      toast(e.message || '匹配失败，再试一次');
    }
  }

  function localMatch(ids){
    var team = [];
    ids.forEach(function(id){
      var m = PK.list.filter(function(x){ return x.id === id; })[0]
        || PK.team.filter(function(x){ return String(x.id) === String(id); })[0];
      if (m){
        var st = (m.atk != null) ? { atk:m.atk, def:m.def, hp:m.hp } : stBrief(m);
        team.push({ id:m.id, crop:m.crop, score:m.score, star:m.star, atk:st.atk, def:st.def, hp:st.hp });
      }
    });
    var avg = team.reduce(function(s, x){ return s + x.score; }, 0) / Math.max(1, team.length);
    var keys = ['cabbage', 'potato', 'tomato'];
    var opp = [];
    for (var i = 0; i < 1 + Math.round(Math.random()); i++){
      var sc = Math.max(8000, Math.round(avg * (0.8 + Math.random() * 0.45)));
      var st = stBrief({ score: sc, star: 1 + Math.floor(Math.random() * 4) });
      opp.push({ id:'bot' + i, crop: keys[Math.floor(Math.random() * 3)], score: sc, star: 2, atk: st.atk, def: st.def, hp: st.hp });
    }
    return { matchId:'local_' + Date.now(), me:team,
             opp:{ nickname:['夜蔷薇','白衣客','樱语','奶糖'][Math.floor(Math.random() * 4)], avatar:null,
                   rank:{ icon:'🌱', name:'初心萤草' }, team:opp },
             offline:true };
  }

  function openBattleCountdown(res){
    var opp = res.opp || {};
    var oppRank = opp.rank || (res.oppRank || {});
    document.body.classList.add('pvpOpen');
    $('pvpBattle').classList.add('on');
    $('pbResult').classList.remove('on');
    $('pbResult').innerHTML = '';
    $('pbCropsMe').innerHTML = '';
    $('pbCropsFoe').innerHTML = '';
    $('pbSkills').innerHTML = '';
    $('pbFx').innerHTML = '';
    $('pbHeroHpMe').style.width = '100%';
    $('pbHeroHpFoe').style.width = '100%';
    $('pbTime').textContent = '03:00';
    $('pbState').textContent = '倒计时';
    $('pbDmgMe').textContent = '0';
    $('pbDmgFoe').textContent = '0';
    $('pbEnergyMe').querySelector('b').textContent = '50';
    $('pbEnergyFoe').querySelector('b').textContent = '50';
    var heroMe = $('pbHeroMe'), heroFoe = $('pbHeroFoe');
    /* 第 79 版：双方都用同一套全身立绘（300×495），模型大小才一致 */
    var myAv = '';
    try{
      if (state.avatar && window.__lxChar && window.__lxChar.bodyDataURL)
        myAv = window.__lxChar.bodyDataURL(state.avatar, 0, 300, 495);
    }catch(e){}
    if (!myAv && state.avatar && typeof cardHeroSrc === 'function') myAv = cardHeroSrc(state.avatar);
    if (!myAv) myAv = (window.LINGXI_ASSETS || {}).avatar || '';
    heroMe.src = myAv;
    var foeAv = '';
    try{
      if (opp.avatar && window.__lxChar && window.__lxChar.bodyDataURL)
        foeAv = window.__lxChar.bodyDataURL(opp.avatar, 0, 300, 495);
    }catch(e){}
    if (!foeAv){
      /* 机器人 / 没捏过脸的对手：用默认身体渲染一张全身立绘，别拿方形头像凑数 */
      try{
        var dv = { face:1, hair:2, color:'black' };
        if (opp.avatar && typeof opp.avatar === 'object') dv = Object.assign(dv, opp.avatar);
        if (window.__lxChar && window.__lxChar.bodyDataURL) foeAv = window.__lxChar.bodyDataURL(dv, 0, 300, 495);
      }catch(e){}
    }
    if (!foeAv) foeAv = (window.LINGXI_ASSETS || {}).avatar || '';
    heroFoe.src = foeAv;
    /* 第 82 版：双方人物下方显示名字 + 段位 */
    var myR = rankNow();
    var meWho = $('pbWhoMe'), foeWho = $('pbWhoFoe');
    if(meWho) meWho.innerHTML = '<b>' + esc(state.nickname || '我') + '</b><span>' + (myR.icon || '🌱') + ' ' + (myR.name || '初心萤草') + '</span>';
    if(foeWho) foeWho.innerHTML = '<b>' + esc(opp.nickname || '对手') + '</b><span>' + (oppRank.icon || '🌱') + ' ' + (oppRank.name || '初心萤草') + '</span>';
    $('pbHeroHpMe').parentNode.style.display = 'none';
    $('pbHeroHpFoe').parentNode.style.display = 'none';
    preload([myAv, foeAv].concat((res.me || []).map(function(c){ return (CROPS[c.crop] || {}).mutIcon; }))
      .concat((opp.team || res.oppTeam || []).map(function(c){ return (CROPS[c.crop] || {}).mutIcon; })));

    var n = 3;
    var cnt = $('pbCount');
    cnt.classList.add('on');
    function tick(){
      if (n > 0){
        cnt.innerHTML = '<b>' + n + '<small>' + (n === 3 ? '对手：' + esc(opp.nickname || '对手') + ' · ' + (oppRank.icon || '') + (oppRank.name || '') : '') + '</small></b>';
        beep(520 + (3 - n) * 90, .08, 'sine', .05);
        n--;
        setTimeout(tick, 900);
      }else{
        cnt.classList.remove('on');
        cnt.innerHTML = '';
        beginBattle(res);
      }
    }
    tick();
  }

  function preload(urls){
    var seen = {};
    urls.forEach(function(u){
      if (!u || seen[u]) return; seen[u] = 1;
      var im = new Image(); im.src = u;
    });
  }

  async function beginBattle(res){
    var data = null;
    try{
      if (ONLINE && !res.offline){
        data = await api('POST', '/pvp/start', { matchId: res.matchId });
      }
    }catch(e){
      toast(e.message || '战斗数据加载失败');
      return;
    }
    var me = (data && data.me) || res.me;
    var foe = (data && data.opp) || (res.opp && res.opp.team) || null;
    if (!me || !me.length || !foe || !foe.length){
      toast('阵容数据不完整，重新匹配一次');
      closeBattle();
      return;
    }
    $('pvpBattle').classList.remove('over');
    B = {
      matchId: res.matchId, offline: !!res.offline,
      me: mkSide('me', me), foe: mkSide('foe', foe),
      time: 180, over: false, last: 0, acc: 0, t0: performance.now(),
      node: { me:[], foe:[] }, fx: $('pbFx')
    };
    buildSide('me', B.me);
    buildSide('foe', B.foe);
    buildSkills();
    var sumMe = sumScore(me), sumFoe = sumScore(foe);
    B.first = sumMe >= sumFoe ? 'me' : 'foe';
    $('pbState').textContent = (B.first === 'me' ? '我方先手' : '对方先手');
    setTimeout(function(){ var st = $('pbState'); if (st && B && !B.over) st.textContent = '战斗中'; }, 2200);
    $('pbTimer').style.color = '';
    setTimeout(function(){ if (B) B.firstReady = true; }, 700);
    B.last = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function sumScore(t){ return (t || []).reduce(function(s, x){ return s + (+x.score || 0); }, 0); }

  function mkSide(side, team){
    return {
      side: side, team: team.map(function(c){
        return { crop:c.crop, score:c.score, star:c.star, atk:c.atk, def:c.def,
                 hp:c.hp, maxHp:c.hp, alive:true, cd:0, scd:0, casting:0, deadAt:0 };
      }),
      energy: 50, dmg: 0, taken: 0, silence: 0, scorch: 0, taunt: 0, tauntBy: -1,
      shield: 0, invuln: 0, barrier: 0, barrierBy: -1, barrierDef: 0
    };
  }

  function cropImg(k){ var c = CROPS[k] || {}; return c.mutIcon || c.icon || ''; }
  function cropName(k){ var c = CROPS[k] || {}; return c.mutName || c.name || '异变作物'; }

  function buildSide(side, S){
    var box = $(side === 'me' ? 'pbCropsMe' : 'pbCropsFoe');
    box.innerHTML = '';
    S.team.forEach(function(c, i){
      var el = document.createElement('div');
      el.className = 'pbCrop';
      el.setAttribute('data-i', i);
      var st = Math.max(1, Math.min(5, c.star || 1));
      var stars = ''; for (var k = 0; k < st; k++) stars += '★';
      el.innerHTML =
        '<div class="pcTag"><b>' + cropName(c.crop) + '</b><b style="color:#6B3E0E;background:linear-gradient(180deg,#FFD98C,#E0A94E)">' + stars + '</b></div>' +
        '<img src="' + cropImg(c.crop) + '" alt="">' +
        '<div class="pcHp"><i style="width:100%"></i></div>' +
        '<div class="pcShield"></div><div class="pcTaunt">😤</div><div class="pcHit"></div>';
      box.appendChild(el);
      B.node[side].push(el);
    });
  }

  function buildSkills(){
    var bar = $('pbSkills');
    bar.innerHTML = B.me.team.map(function(c, i){
      var sk = SKILLS[c.crop] || SKILLS.cabbage;
      var up = (c.star >= 5 && c.score >= 700000);
      return '<button class="pbSkill" data-i="' + i + '">' +
        '<span class="si">' + sk.icon + '</span><b>' + sk.name + '</b>' +
        '<em>⚡' + sk.cost + '</em>' + (up ? '<span class="sp">✦质变</span>' : '') +
        '<div class="cd"></div></button>';
    }).join('');
    Array.prototype.forEach.call(bar.querySelectorAll('.pbSkill'), function(btn){
      btn.onclick = function(){ manualCast(+btn.getAttribute('data-i')); };
    });
  }

  function elOf(side, i){ return B.node[side][i]; }
  function aliveOf(S){ return S.team.filter(function(c){ return c.alive; }); }

  /* 伤害公式：基础攻击 × 技能倍率 × (1+增伤) × (1-实际减伤) × 暴击；保底 10% */
  function damage(src, tgt, multi, opt){
    opt = opt || {};
    var base = src.atk * (multi || 1);
    var bonus = 1 + (opt.bonus || 0);
    var red = tgt.def / (tgt.def + 120);
    red = Math.min(0.75, red);          /* 减伤封顶 75%，避免高防御＝无敌 */
    red = red * (1 - (opt.pen || 0));
    if (opt.trueDmg != null){
      return { dmg: Math.max(1, opt.trueDmg), crit:false, trueDmg:true };
    }
    var crit = Math.random() < (opt.critRate == null ? 0.1 : opt.critRate);
    var dmg = base * bonus * (1 - red) * (crit ? 1.5 : 1);
    dmg = Math.max(src.atk * 0.1, dmg);
    return { dmg: Math.max(1, dmg), crit: crit };
  }

  function hit(side, idx, amount, opts){
    opts = opts || {};
    var S = side === 'me' ? B.me : B.foe;
    var O = side === 'me' ? B.foe : B.me;
    var t = S.team[idx];
    if (!t || !t.alive) return 0;
    if (S.invuln > 0){
      fxText(elOf(side, idx), '免疫', 'word');
      return 0;
    }
    var dmg = Math.round(amount);
    if (opts.capPct){ dmg = Math.min(dmg, Math.round(t.maxHp * opts.capPct)); }
    t.hp = Math.max(0, t.hp - dmg);
    O.dmg += dmg; S.taken += dmg;
    paintCropHp(side, idx);
    var el = elOf(side, idx);
    if (el){
      el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
      fxText(el, (opts.trueDmg ? '真伤 ' : '') + dmg, opts.crit ? 'crit' : (opts.trueDmg ? 'true' : ''));
    }
    /* 荆棘壁垒：反弹 50% */
    if (S.barrier > 0 && S.barrierBy >= 0 && !opts.noReflect){
      var r = Math.round(dmg * 0.5);
      if (r > 0){
        var atkSide = side === 'me' ? 'foe' : 'me';
        var AS = atkSide === 'me' ? B.me : B.foe;
        var ai = pickAliveIdx(AS);
        if (ai >= 0) setTimeout(function(){ if (B && !B.over) hit(atkSide, ai, r, { trueDmg:true, noReflect:true }); }, 90);
      }
    }
    if (t.hp <= 0 && t.alive){
      t.alive = false; t.deadAt = B.time;
      var e2 = elOf(side, idx); if (e2) e2.classList.add('dead');
      fxText(e2, '倒下', 'word');
      checkEnd();
    }
    return dmg;
  }

  function paintCropHp(side, i){
    var t = (side === 'me' ? B.me : B.foe).team[i];
    var el = elOf(side, i);
    if (!t || !el) return;
    var bar = el.querySelector('.pcHp i');
    if (bar) bar.style.width = Math.max(0, Math.min(100, t.hp / t.maxHp * 100)) + '%';
  }

  function pickAliveIdx(S){
    var a = [];
    S.team.forEach(function(c, i){ if (c.alive) a.push(i); });
    return a.length ? a[Math.floor(Math.random() * a.length)] : -1;
  }

  function pickTargetIdx(atkSide){
    var S = atkSide === 'me' ? B.foe : B.me;   // 目标方
    var alive = [];
    S.team.forEach(function(c, i){ if (c.alive) alive.push(i); });
    if (!alive.length) return -1;
    /* 嘲讽：强制打嘲讽者 */
    if (S.taunt > 0 && S.tauntBy >= 0 && S.team[S.tauntBy] && S.team[S.tauntBy].alive) return S.tauntBy;
    return alive[Math.floor(Math.random() * alive.length)];
  }

  function basicAttack(atkSide){
    var A = atkSide === 'me' ? B.me : B.foe;
    var idx = -1;
    for (var i = 0; i < A.team.length; i++){ if (A.team[i].alive && A.team[i].cd <= 0 && A.team[i].casting <= 0){ idx = i; break; } }
    if (idx < 0) return;
    var src = A.team[idx];
    var ti = pickTargetIdx(atkSide);
    if (ti < 0) return;
    var TS = atkSide === 'me' ? B.foe : B.me;
    var tgt = TS.team[ti];
    var d = damage(src, tgt, 1, {});
    var el = elOf(atkSide, idx);
    if (el){ el.classList.remove('lunge'); void el.offsetWidth; el.classList.add('lunge');
      setTimeout(function(){ if (el) el.classList.remove('lunge'); }, 460); }
    setTimeout(function(){
      if (!B || B.over || !tgt.alive) return;
      hit(atkSide === 'me' ? 'foe' : 'me', ti, d.dmg, { crit:d.crit });
    }, 210);
    src.cd = 1.55 + Math.random() * 0.25;
  }

  function castSide(side, i, manual){
    if (!B || B.over) return false;
    var S = side === 'me' ? B.me : B.foe;
    var c = S.team[i];
    if (!c || !c.alive) return false;
    var sk = SKILLS[c.crop] || SKILLS.cabbage;
    if (S.silence > 0) { if (manual) toast('被沉默，无法释放技能'); return false; }
    if (c.casting > 0 || (c.scd || 0) > 0) return false;
    if (S.energy < sk.cost) { if (manual) toast('能量不足，还差 ' + Math.ceil(sk.cost - S.energy)); return false; }
    S.energy -= sk.cost;
    c.casting = sk.cast;
    c.scd = sk.cd;
    var el = elOf(side, i);
    if (el){ el.classList.remove('cast'); void el.offsetWidth; el.classList.add('cast'); }
    var isUp = (c.star >= 5 && c.score >= 700000);
    if (c.crop === 'cabbage') skillCabbage(side, i, isUp);
    else if (c.crop === 'potato') skillPotato(side, i, isUp);
    else skillTomato(side, i, isUp);
    paintEnergy();
    paintSkillBtns();
    return true;
  }

  /* 翡翠白菜：立刻回 20% 血 + 驱散负面；70 万 5★ → 血 >80% 时额外 3 秒无敌 */
  function skillCabbage(side, i, up){
    var S = side === 'me' ? B.me : B.foe;
    var c = S.team[i];
    var highHp = c.hp / c.maxHp > 0.8;
    S.scorch = 0; S.silence = 0;
    var heal = Math.round(c.maxHp * 0.2);
    c.hp = Math.min(c.maxHp, c.hp + heal);
    paintCropHp(side, i);
    fxText(elOf(side, i), '+' + heal, 'heal');
    fxRing(elOf(side, i), 'fxHeal', '💚');
    if (up && highHp){
      S.invuln = 3;
      fxRing(elOf(side, i), 'fxShield');
      fxText(elOf(side, i), '无敌护盾', 'word');
    }
  }

  /* 水晶土豆：4 秒荆棘壁垒（嘲讽 + 反弹 50%）；70 万 5★ → 消失时 200% 防御真伤 + 沉默 2 秒 */
  function skillPotato(side, i, up){
    var S = side === 'me' ? B.me : B.foe;
    var c = S.team[i];
    S.barrier = 4; S.barrierBy = i; S.barrierDef = c.def; S.taunt = 4; S.tauntBy = i;
    var el = elOf(side, i);
    if (el) el.classList.add('shielded', 'taunt');
    fxRing(el, 'fxShield');
    fxText(el, '荆棘壁垒', 'word');
  }

  /* 烈焰番茄：300% 火球 + 焦土（治疗 -50%，5 秒）；70 万 5★ → 低血斩杀，否则 200% 真伤 + 击退 */
  function skillTomato(side, i, up){
    var foeSide = side === 'me' ? 'foe' : 'me';
    var FS = foeSide === 'me' ? B.me : B.foe;
    var ti = pickTargetIdx(side);
    if (ti < 0) return;
    var t = FS.team[ti];
    var from = elOf(side, i), to = elOf(foeSide, ti);
    fxBall(from, to);
    var src = (side === 'me' ? B.me : B.foe).team[i];
    setTimeout(function(){
      if (!B || B.over || !t.alive) return;
      var d = damage(src, t, 3.0, { pen:0.2, critRate:0.15, bonus: up ? 0.15 : 0 });
      hit(foeSide, ti, d.dmg, { crit:d.crit });
      FS.scorch = 5;
      fxText(to, '焦土', 'word');
      if (up && t.alive){
        if (t.hp / t.maxHp < 0.3){
          hit(foeSide, ti, t.hp, { trueDmg:true, noReflect:true });
          fxText(to, '斩杀！', 'word');
        }else{
          hit(foeSide, ti, src.atk * 2, { trueDmg:true });
          fxText(to, '击退', 'word');
          if (to){ to.style.transition = 'transform .18s'; to.style.transform = 'translateX(14px)';
            setTimeout(function(){ if (to) to.style.transform = ''; }, 220); }
        }
      }
    }, 480);
  }

  function manualCast(i){
    if (!B || B.over) return;
    if (!B.firstReady) return;
    if (!castSide('me', i, true)) return;
    beep(760, .07, 'sine', .05);
  }

  /* ---------------- 战斗循环 ---------------- */
  function loop(ts){
    if (!B || B.over) return;
    var dt = Math.min(0.06, Math.max(0, (ts - B.last) / 1000));
    B.last = ts;
    B.acc += dt;
    if (B.time > 0 && B.firstReady){
      if (B.time <= 180) B.time -= dt;
    }
    /* 能量：每秒 +5 */
    if (B.firstReady){
      B.me.energy = Math.min(100, B.me.energy + 5 * dt);
      B.foe.energy = Math.min(100, B.foe.energy + 5 * dt);
    }
    /* 计时器与状态衰减 */
    if (B.firstReady){
      ['me', 'foe'].forEach(function(side){
        var S = B[side];
        S.team.forEach(function(c){ c.scd = Math.max(0, (c.scd || 0) - dt); });
        S.scorch = Math.max(0, S.scorch - dt);
        S.silence = Math.max(0, S.silence - dt);
        S.invuln = Math.max(0, S.invuln - dt);
        if (S.barrier > 0){
          S.barrier -= dt;
          if (S.barrier <= 0){
            S.barrier = 0; S.taunt = 0; S.tauntBy = -1;
            if (S.barrierBy >= 0){
              var el = elOf(side, S.barrierBy);
              if (el) el.classList.remove('shielded', 'taunt');
              var c = S.team[S.barrierBy];
              if (c && c.star >= 5 && c.score >= 700000){
                var foeSide = side === 'me' ? 'foe' : 'me';
                var FS = foeSide === 'me' ? B.me : B.foe;
                var trueDmg = Math.round(S.barrierDef * 2);
                FS.team.forEach(function(ft, fi){
                  if (ft.alive) hit(foeSide, fi, trueDmg, { trueDmg:true, noReflect:true });
                });
                FS.silence = 2;
                fxText(el, '壁垒碎裂 ' + trueDmg, 'word');
              }
              S.barrierBy = -1;
            }
          }
        }
        S.team.forEach(function(c){
          if (c.cd > 0) c.cd = Math.max(0, c.cd - dt);
          if (c.casting > 0) c.casting = Math.max(0, c.casting - dt);
        });
      });
    }
    /* 普攻节奏 */
    if (B.firstReady && B.time > 0){
      B.me.team.forEach(function(c, i){ if (c.alive && c.casting <= 0 && c.cd <= 0) basicAttack('me'); });
      B.foe.team.forEach(function(c, i){ if (c.alive && c.casting <= 0 && c.cd <= 0) basicAttack('foe'); });
      /* 技能：能量够 + 冷却好 自动放；手动点击可提前 */
      ['me', 'foe'].forEach(function(side){
        var S = B[side];
        S.team.forEach(function(c, i){
          if (!c.alive || c.casting > 0 || c.cd > 0) return;
          var sk = SKILLS[c.crop] || SKILLS.cabbage;
          if (S.energy < sk.cost) return;
          if (S.silence > 0) return;
          if (c.crop === 'cabbage' && c.hp / c.maxHp > 0.72 && S.scorch <= 0) return;
          if (side === 'me'){
            /* 玩家侧：技能留给玩家点，只有残血自救 / 能量顶格才自动放 */
            if (!(c.crop === 'cabbage' && c.hp / c.maxHp < 0.45) && (S.energy < 99 || Math.random() > 0.01)) return;
          }else{
            if (c.crop === 'potato' && B.time > 12 && Math.random() > 0.02) return;
            if (c.crop === 'tomato' && Math.random() > 0.04) return;
          }
          if (side === 'me') castSide('me', i, false);
          else castSide('foe', i, false);
        });
      });
    }
    paintEnergy();
    paintSkillBtns();
    paintClock();
    if (B.time <= 0 && !B.over) endBattle(null, 'time');
    rafId = requestAnimationFrame(loop);
  }

  function paintClock(){
    if (!B) return;
    var t = Math.max(0, Math.ceil(B.time));
    var m = Math.floor(t / 60), s = t % 60;
    $('pbTime').textContent = ('0' + m).slice(-2) + ':' + ('0' + s).slice(-2);
    $('pbDmgMe').textContent = fmtScore(B.me.dmg);
    $('pbDmgFoe').textContent = fmtScore(B.foe.dmg);
    if (t <= 30) $('pbTimer').style.color = '#F08A7A';
  }
  function paintEnergy(){
    if (!B) return;
    var e1 = $('pbEnergyMe'), e2 = $('pbEnergyFoe');
    e1.querySelector('b').textContent = Math.floor(B.me.energy);
    e2.querySelector('b').textContent = Math.floor(B.foe.energy);
    e1.classList.toggle('full', B.me.energy >= 80);
    e2.classList.toggle('full', B.foe.energy >= 80);
  }
  function paintSkillBtns(){
    if (!B) return;
    var btns = $('pbSkills').querySelectorAll('.pbSkill');
    Array.prototype.forEach.call(btns, function(btn, i){
      var c = B.me.team[i];
      if (!c) return;
      var sk = SKILLS[c.crop] || SKILLS.cabbage;
      var ready = c.alive && (c.scd || 0) <= 0 && c.casting <= 0 && B.me.energy >= sk.cost && B.me.silence <= 0;
      btn.classList.toggle('ready', ready);
      btn.classList.toggle('locked', !c.alive || B.me.energy < sk.cost);
      var cd = btn.querySelector('.cd');
      if (cd){
        var pct = (c.scd || 0) > 0 ? Math.min(100, (c.scd || 0) / sk.cd * 100) : (B.me.energy < sk.cost ? Math.min(100, 100 - B.me.energy / sk.cost * 100) : 0);
        cd.style.height = pct + '%';
      }
    });
  }

  function checkEnd(){
    if (!B || B.over) return;
    var meAlive = aliveOf(B.me).length, foeAlive = aliveOf(B.foe).length;
    if (meAlive === 0 || foeAlive === 0){
      if (meAlive === 0 && foeAlive === 0) endBattle(null, 'double');
      else endBattle(foeAlive === 0, 'kill');
    }
  }

  async function endBattle(win, reason){
    if (!B || B.over) return;
    B.over = true;
    if (rafId) cancelAnimationFrame(rafId);
    $('pbState').textContent = '结算中';
    if (win === null) win = B.me.dmg > B.foe.dmg;
    var dur = Math.round(180 - Math.max(0, B.time));
    var payload = { matchId: B.matchId, win: !!win, dmg: Math.round(B.me.dmg), taken: Math.round(B.foe.dmg), dur: dur };
    var delta = 0, rank = state.user.rank || null;
    if (ONLINE && !B.offline){
      try{
        var d = await api('POST', '/pvp/result', payload);
        delta = d.delta || 0;
        rank = d.rank || rank;
        state.user.rank = rank;
      }catch(e){
        toast(e.message || '结算失败，稍后再试');
      }
    }else{
      delta = win ? 20 : -20;
      var base = rankNow();
      var pts = Math.max(0, (base.pts || 0) + delta);
      var ti = Math.min(7, Math.floor(pts / 100));
      rank = { pts:pts, tier:ti + 1, icon:RANKS[ti].icon, name:RANKS[ti].name,
               pct: ti >= 7 ? 100 : pts % 100, next: ti >= 7 ? 0 : 100 - pts % 100,
               wins:(base.wins || 0) + (win ? 1 : 0), losses:(base.losses || 0) + (win ? 0 : 1), top: ti >= 7 };
      state.user.rank = rank;
      try{
        var lg = JSON.parse(localStorage.getItem('lingxi_pvp_log') || '[]');
        lg.unshift({ win: win, delta: delta, pts: pts, opp: '练习对手', at: Math.floor(Date.now() / 1000),
                     dmg: payload.dmg, taken: payload.taken, dur: dur });
        localStorage.setItem('lingxi_pvp_log', JSON.stringify(lg.slice(0, 10)));
      }catch(e){}
    }
    window.__paintTierBadge();
    paintMe();
    showResult(win, delta, rank, reason, dur);
  }

  function showResult(win, delta, rank, reason, dur){
    $('pvpBattle').classList.add('over');
    var box = $('pbResult');
    box.className = 'pbResult on' + (win ? '' : ' lose');
    var reasonText = reason === 'time' ? '3 分钟到，按总输出判定' : reason === 'double' ? '双方作物同时倒下' : '对方作物全部倒下';
    box.innerHTML =
      '<div class="rTitle">' + (win ? '胜 利' : '战 败') + '</div>' +
      '<div class="rDelta">' + (delta >= 0 ? '+' : '') + delta + ' 分</div>' +
      '<div class="rSub">' + (rank ? (rank.icon + ' ' + rank.name + ' · ' + rank.pts + ' 分') : '') + '<br>' +
        reasonText + ' · 用时 ' + dur + ' 秒<br>我方输出 ' + fmtScore(B.me.dmg) + ' / 对方输出 ' + fmtScore(B.foe.dmg) + '<br>对手：' + esc((PK.match && PK.match.opp && PK.match.opp.nickname) || '对手') + '</div>' +
      '<div class="rBtns"><button class="main" id="pbAgain">再来一局</button><button id="pbBackRank">返回段位</button></div>';
    $('pbAgain').onclick = function(){
      const lastIds = ((PK.match && PK.match.me) || []).map(function(x){ return x.id; }).filter(Boolean).slice(0, 2);
      $('pbResult').classList.remove('on');
      document.body.classList.remove('pvpOpen'); $('pvpBattle').classList.remove('on');
      /* 第 84 版：再来一局先回到「权利争夺」段位界面，匹配期间也不露出后院 */
      openRankHub();
      if(!lastIds.length) return openPick();
      /* 沿用上一轮出战的异变作物，不再让玩家重新选一遍 */
      startMatch(lastIds, true, { silent: true, tip: '再来一局 · 沿用上一轮阵容，正在匹配…' });
    };
    $('pbBackRank').onclick = function(){
      $('pbResult').classList.remove('on');
      document.body.classList.remove('pvpOpen'); $('pvpBattle').classList.remove('on');
      openRankHub();
    };
  }

  function closeBattle(){
    if (rafId) cancelAnimationFrame(rafId);
    B = null;
    document.body.classList.remove('pvpOpen'); $('pvpBattle').classList.remove('on');
    $('pbResult').classList.remove('on');
  }

  /* ---------------- 特效 ---------------- */
  function rectInArena(el){
    var a = $('pbArena').getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x:r.left - a.left + r.width / 2, y:r.top - a.top + r.height / 2 };
  }
  function fxText(el, text, cls){
    if (!el || !B) return;
    var p = rectInArena(el);
    var d = document.createElement('div');
    d.className = 'fxDmg ' + (cls === 'crit' ? 'crit' : cls === 'heal' ? 'heal' : cls === 'true' ? 'true' : cls === 'word' ? 'fxWord' : '');
    d.textContent = text;
    d.style.left = (p.x - 18) + 'px';
    d.style.top = (p.y - 22) + 'px';
    $('pbFx').appendChild(d);
    setTimeout(function(){ try{ d.remove(); }catch(e){} }, 900);
  }
  function fxRing(el, cls, txt){
    if (!el || !B) return;
    var p = rectInArena(el);
    var d = document.createElement('div');
    d.className = cls;
    if (txt) d.textContent = txt;
    var s = cls === 'fxShield' ? 64 : 28;
    d.style.left = (p.x - s / 2) + 'px';
    d.style.top = (p.y - s / 2) + 'px';
    if (cls === 'fxShield'){ d.style.width = s + 'px'; d.style.height = s + 'px'; }
    $('pbFx').appendChild(d);
    setTimeout(function(){ try{ d.remove(); }catch(e){} }, 950);
  }
  function fxBall(from, to){
    if (!from || !to || !B) return;
    var f = rectInArena(from), t = rectInArena(to);
    var d = document.createElement('div');
    d.className = 'fxBall';
    d.style.left = (f.x - 17) + 'px';
    d.style.top = (f.y - 17) + 'px';
    d.style.setProperty('--tx', (t.x - f.x) + 'px');
    d.style.setProperty('--ty', (t.y - f.y) + 'px');
    $('pbFx').appendChild(d);
    setTimeout(function(){ try{ d.remove(); }catch(e){} }, 620);
    var s = document.createElement('div');
    s.className = 'fxSlash';
    s.style.left = (t.x - 40) + 'px';
    s.style.top = (t.y - 5) + 'px';
    $('pbFx').appendChild(s);
    setTimeout(function(){ try{ s.remove(); }catch(e){} }, 480);
  }

  /* ---------------- 入口绑定 ---------------- */
  $('rhClose').onclick = closeRankHub;
  $('rhRecordBtn').onclick = openRecord;
  $('rhBoardBtn').onclick = openBoard;
  $('rhMatchBtn').onclick = function(){
    /* 第 82 版：已经预设过出战位就直接用，不用每次都重新选 */
    if(PK.team.length) return startMatch(PK.team.map(function(x){ return x.id; }), true);
    openPick(false);
  };
  Array.prototype.forEach.call(document.querySelectorAll('.rhPanel .rhBack'), function(b){
    b.onclick = function(){ $(b.getAttribute('data-close')).classList.remove('on'); };
  });
  $('ppClose').onclick = function(){
    PK.open = false; PK.sel = []; PK.presetMode = false; $('pvpPick').classList.remove('on');
  };
  $('ppGo').onclick = function(){
    if(PK.presetMode) return savePresetAndClose();
    startMatch(null, false);
  };
  $('yTier').onclick = openRankHub;

  var guardBtn = $('hGuard'), rankHallBtn = $('hRankHall');
  if (guardBtn) guardBtn.onclick = function(){
    if (window.__openYard) window.__openYard();
    else toast('后院正在加载…');
  };
  if (rankHallBtn) rankHallBtn.onclick = function(){
    /* 第 79 版：点「权利争夺」直接进段位中枢，不再先跳后院 */
    try{ window.__openRankHub(); }catch(e){ toast('段位界面正在加载…'); }
  };

  /* 第一版进入时先画一次左上角段位 */
  try{ window.__paintTierBadge(); }catch(e){}
  window.__openRankHub = openRankHub;
  window.__openPvpPick = openPick;
  /* 调试/自检用（不参与玩法）：读战斗状态、强制结算、手动放技能 */
  window.__pvpDebug = {
    state: function(){ return B; },
    end: function(win){ if (B) endBattle(win === undefined ? null : !!win, 'debug'); },
    cast: function(i){ if (B) manualCast(i); },
    energy: function(v){ if (B) B.me.energy = Math.max(0, Math.min(100, +v || 0)); },
    time: function(v){ if (B) B.time = Math.max(1, +v || 1); }
  };
})();

/* =========================================================================
   第 82 版 · 可视化编辑器运行时（editor.html 保存的覆盖配置在这里生效）
   -------------------------------------------------------------------------
   配置结构（localStorage.lx_editor_overrides 或同目录 editor-overrides.json）：
   {
     "assets": { "assets/cabbage-3.png": "data:image/png;base64,..." },   // 替换 ASSET
     "imgs":   { "hall": "data:image/webp;base64,..." },                  // 替换资源包大图
     "boxes":  { "#someId": { "dx":10, "dy":-4, "w":120, "h":40, "fs":14,
                              "op":100, "r":8, "z":3, "hide":true } },     // 布局/尺寸
     "texts":  [ { "sel": "#plantAllBtn", "text": "一键种植" } ],          // 文本
     "css":    ".xxx{...}"                                                // 自定义 CSS
   }
   ========================================================================= */
(function(){
  const KEY = 'lx_editor_overrides';
  let OV = null;
  try{ OV = JSON.parse(localStorage.getItem(KEY) || 'null'); }catch(e){ OV = null; }
  /* 供 editor.html 读取素材清单——即使没有任何覆盖也要暴露 */
  window.__LX_ASSET = ASSET;
  window.__LX_ASSET_KEYS = Object.keys(ASSET);
  window.__LX_IMG_KEYS = Object.keys(window.LINGXI_ASSETS || {});
  if (!OV) return;

  function applyAssets(){
    try{
      const a = OV.assets || {};
      Object.keys(a).forEach(function(k){
        const old = ASSET[k];
        ASSET[k] = a[k];
        if (old){
          document.querySelectorAll('img').forEach(function(im){
            if (im.getAttribute('src') === old) im.src = a[k];
          });
        }
      });
      const g = OV.imgs || {};
      Object.keys(g).forEach(function(k){
        const old = (window.LINGXI_ASSETS || {})[k];
        if (window.LINGXI_ASSETS) window.LINGXI_ASSETS[k] = g[k];
        if (old){
          document.querySelectorAll('img').forEach(function(im){
            if (im.getAttribute('src') === old) im.src = g[k];
          });
        }
      });
    }catch(e){}
  }

  function applyCss(){
    try{
      let st = document.getElementById('lx-editor-css');
      if (!st){ st = document.createElement('style'); st.id = 'lx-editor-css'; (document.head || document.documentElement).appendChild(st); }
      const rules = [];
      const boxes = OV.boxes || {};
      Object.keys(boxes).forEach(function(sel){
        const b = boxes[sel] || {}, r = [];
        if (b.dx || b.dy) r.push('margin-left:' + (b.dx || 0) + 'px !important', 'margin-top:' + (b.dy || 0) + 'px !important');
        if (b.w) r.push('width:' + b.w + 'px !important', 'max-width:none !important');
        if (b.h) r.push('height:' + b.h + 'px !important', 'max-height:none !important');
        if (b.fs) r.push('font-size:' + b.fs + 'px !important');
        if (b.op != null && b.op !== '') r.push('opacity:' + (Number(b.op) / 100) + ' !important');
        if (b.r) r.push('border-radius:' + b.r + 'px !important');
        if (b.z) r.push('z-index:' + b.z + ' !important');
        if (b.hide) r.push('display:none !important');
        if (r.length) rules.push(sel + '{' + r.join(';') + '}');
      });
      st.textContent = rules.join('\n') + '\n' + (OV.css || '');
    }catch(e){}
  }

  function applyTexts(){
    try{
      (OV.texts || []).forEach(function(t){
        if (!t || !t.sel) return;
        document.querySelectorAll(t.sel).forEach(function(el){
          if (el.getAttribute('data-lx-txt') === t.text) return;
          /* 只替换元素里最长的那段文字节点（文字可能在子 span 里，图标不能被冲掉） */
          var nodes = [], w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false), n;
          while ((n = w.nextNode())){
            /* 跳过纯符号/emoji 的节点（按钮图标就是这种，不能被当成文字改掉） */
            if (n.nodeValue && /[\p{L}\p{N}]/u.test(n.nodeValue)) nodes.push(n);
          }
          if (nodes.length){
            var best = nodes[0];
            nodes.forEach(function(x){ if (x.nodeValue.trim().length > best.nodeValue.trim().length) best = x; });
            best.nodeValue = t.text;
          } else if (!el.children.length){
            el.textContent = t.text;
          }
          el.setAttribute('data-lx-txt', t.text);
        });
      });
    }catch(e){}
  }

  function applyAll(){ applyAssets(); applyCss(); applyTexts(); }
  window.__lxApplyEditorOverrides = applyAll;
  applyAll();

  /* 列表/背包会反复重渲染，文字覆盖每 2.5 秒补一次（没配置就不跑） */
  if ((OV.texts || []).length) setInterval(applyTexts, 2500);

  /* 同目录放 editor-overrides.json 时自动读取（方便给玩家发“皮肤包”） */
  try{
    fetch('editor-overrides.json', { cache: 'no-store' }).then(function(r){
      return r && r.ok ? r.json() : null;
    }).then(function(j){
      if (!j) return;
      OV = j;
      try{ localStorage.setItem(KEY, JSON.stringify(j)); }catch(e){}
      applyAll();
    }).catch(function(){});
  }catch(e){}
})();
