// =====================================================================
//  설정값
// =====================================================================
const GAME_TIME = 300;          // 5분
const MAX_LEVEL = 25;
const UNLOCK_LEVELS = [1, 5, 10, 15, 20, 25];   // 스킬 1~6단계가 열리는 레벨
const PLAYER_HP = 10;           // 몬스터에 10번 부딪히면 사망
const PLAYER_SPEED = 190;
const INVULN_TIME = 1.0;        // 한 번 맞고 난 뒤 무적 시간
const MAX_MONSTERS = 280;

// 레벨 L → L+1 에 필요한 경험치 (레벨이 오를수록 늘어남)
const xpNeed = L => Math.round(14 + 9 * L + 0.9 * L * L);
let TOTAL_XP = 0;
for (let L = 1; L < MAX_LEVEL; L++) TOTAL_XP += xpNeed(L);

// =====================================================================
//  캐릭터 / 스킬 데이터  (type: nova=주변 범위, proj=발사체, strike=지정 위치 폭발, orbit=회전 칼날)
//  단계가 높을수록 한 번에 맞추는 몬스터 수(max / count / pierce / r)가 커진다.
// =====================================================================
const CLASSES = {
  warrior: {
    name: '전사', emoji: '🛡️', color: '#e5534b',
    desc: '튼튼한 근접 전사. 주변을 휩쓰는 광역기에 강하다.',
    skills: [
      { name: '강타',      icon: '🗡️', type: 'nova',   cd: 0.6, dmg: 10, r: 85,  max: 2 },
      { name: '회전베기',  icon: '🌀', type: 'nova',   cd: 1.1, dmg: 14, r: 115, max: 5 },
      { name: '도끼 투척', icon: '🪓', type: 'proj',   cd: 1.7, dmg: 15, count: 3, pierce: 3, speed: 380, r: 11, life: 1.2, range: 450 },
      { name: '칼날 오라', icon: '⚔️', type: 'orbit',  cd: 0,   dmg: 7,  count: 5, radius: 95 },
      { name: '대지 강타', icon: '💥', type: 'nova',   cd: 3.2, dmg: 32, r: 175, max: 12 },
      { name: '검기 폭풍', icon: '🌪️', type: 'nova',   cd: 5.5, dmg: 55, r: 330, max: 30 },
    ],
  },
  archer: {
    name: '궁수', emoji: '🏹', color: '#3fb950',
    desc: '멀리서 쏘는 원거리 딜러. 관통과 난사로 무리를 정리한다.',
    skills: [
      { name: '속사',        icon: '🏹', type: 'proj',   cd: 0.65, dmg: 8,  count: 1,  pierce: 1, speed: 560, r: 5, life: 1.0, range: 520 },
      { name: '삼연사',      icon: '🎯', type: 'proj',   cd: 1.2,  dmg: 9,  count: 3,  pierce: 1, speed: 560, r: 5, life: 1.0, range: 520 },
      { name: '관통 화살',   icon: '🔱', type: 'proj',   cd: 1.8,  dmg: 16, count: 2,  pierce: 6, speed: 700, r: 6, life: 1.1, range: 560 },
      { name: '화살비',      icon: '🌧️', type: 'strike', cd: 2.8,  dmg: 22, count: 5,  r: 70,  delay: 0.5, pick: 'random', range: 520 },
      { name: '불화살 난사', icon: '🔥', type: 'proj',   cd: 3.5,  dmg: 18, count: 12, pierce: 4, speed: 480, r: 6, life: 1.2, ring: true },
      { name: '화살 폭풍',   icon: '🌠', type: 'proj',   cd: 5.5,  dmg: 30, count: 28, pierce: 8, speed: 520, r: 6, life: 1.3, ring: true },
    ],
  },
  mage: {
    name: '마법사', emoji: '🧙', color: '#a371f7',
    desc: '강력한 마법으로 넓은 지역을 한 번에 쓸어버린다.',
    skills: [
      { name: '매직 미사일',   icon: '✨', type: 'proj',   cd: 0.7, dmg: 9,  count: 1, pierce: 1, speed: 430, r: 6, life: 1.3, range: 520 },
      { name: '파이어볼',      icon: '🔥', type: 'proj',   cd: 1.5, dmg: 14, count: 1, pierce: 1, speed: 340, r: 9, life: 1.5, range: 520, explode: 70 },
      { name: '체인 라이트닝', icon: '⚡', type: 'strike', cd: 2.0, dmg: 20, count: 4, r: 40,  delay: 0,   pick: 'nearest', range: 520 },
      { name: '얼음 폭풍',     icon: '❄️', type: 'nova',   cd: 3.0, dmg: 28, r: 195, max: 10 },
      { name: '메테오',        icon: '☄️', type: 'strike', cd: 4.0, dmg: 60, count: 4, r: 120, delay: 0.9, pick: 'random', range: 520 },
      { name: '아케인 대폭발', icon: '🔮', type: 'nova',   cd: 6.0, dmg: 90, r: 460, max: 40 },
    ],
  },
};

// 몬스터 종류 (등장 시각 이후부터 나온다)
const MONSTER_TYPES = [
  { key: 'slime',    from: 0,   weight: 1.0,  hp: 4,  speed: 55, r: 12, xp: 3,  color: '#5cb85c' },
  { key: 'bat',      from: 30,  weight: 0.6,  hp: 3,  speed: 95, r: 10, xp: 3,  color: '#9b59b6' },
  { key: 'skeleton', from: 70,  weight: 0.6,  hp: 10, speed: 65, r: 13, xp: 5,  color: '#d0d0d0' },
  { key: 'ogre',     from: 130, weight: 0.25, hp: 35, speed: 45, r: 20, xp: 12, color: '#c0763a' },
];

// =====================================================================
//  전역 상태
// =====================================================================
const $ = id => document.getElementById(id);
const canvas = $('c'), ctx = canvas.getContext('2d');
let W = 0, H = 0;
let dpr = 1;
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);   // 선명한 화면(최대 2배)
  W = innerWidth; H = innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
}
addEventListener('resize', resize); resize();

let G = null;            // 현재 게임 상태
let state = 'menu';      // menu | play | end
let paused = false;
const keys = {};

addEventListener('keydown', e => {
  if (e.key.startsWith('Arrow')) { keys[e.key] = true; e.preventDefault(); }
  if ((e.key === 'p' || e.key === 'P') && state === 'play') togglePause();
});
function togglePause() {
  if (state !== 'play') return;
  paused = !paused;
  toast(paused ? '일시정지' : '', paused ? 99999 : 0);
  $('pauseBtn').textContent = paused ? '▶' : '⏸';
}
$('pauseBtn').onclick = e => { e.currentTarget.blur(); togglePause(); };
document.addEventListener('visibilitychange', () => {      // 앱을 나가면 자동 일시정지
  if (document.hidden && state === 'play' && !paused) togglePause();
});

// ---------- 터치/마우스 가상 조이스틱 (화면 아무 곳이나 누르고 드래그) ----------
const JOY_R = 55;
const joy = { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0, dx: 0, dy: 0 };
function joyReset() { joy.active = false; joy.id = null; joy.dx = joy.dy = 0; }
canvas.addEventListener('pointerdown', e => {
  if (state !== 'play' || paused || joy.active) return;
  joy.active = true; joy.id = e.pointerId;
  joy.ox = joy.x = e.clientX; joy.oy = joy.y = e.clientY; joy.dx = joy.dy = 0;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (!joy.active || e.pointerId !== joy.id) return;
  const vx = e.clientX - joy.ox, vy = e.clientY - joy.oy, d = Math.hypot(vx, vy);
  const k = d > JOY_R ? JOY_R / d : 1;
  joy.x = joy.ox + vx * k; joy.y = joy.oy + vy * k;
  if (d < 8) { joy.dx = joy.dy = 0; } else { joy.dx = vx * k / JOY_R; joy.dy = vy * k / JOY_R; }
});
['pointerup', 'pointercancel'].forEach(t => canvas.addEventListener(t, e => { if (e.pointerId === joy.id) joyReset(); }));
canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keyup', e => { if (e.key.startsWith('Arrow')) keys[e.key] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

// =====================================================================
//  메뉴
// =====================================================================
function buildMenu() {
  const box = $('cards');
  box.innerHTML = '';
  for (const key in CLASSES) {
    const c = CLASSES[key];
    const el = document.createElement('div');
    el.className = 'card';
    el.style.setProperty('--c', c.color);
    el.innerHTML = `<div class="face">${c.emoji}</div><h2>${c.name}</h2><div class="desc">${c.desc}</div><ol>` +
      c.skills.map((s, i) => `<li>${s.icon} ${s.name} <span>(Lv ${UNLOCK_LEVELS[i]})</span></li>`).join('') + `</ol>`;
    el.onclick = () => startGame(key);
    box.appendChild(el);
  }
}
buildMenu();
if (matchMedia('(pointer: coarse)').matches)
  $('menu').querySelector('p').textContent = '캐릭터를 선택하세요 · 화면을 누르고 드래그해서 이동 · 공격은 자동 · 5분을 버티면 승리';
$('again').onclick = () => { $('result').classList.add('hidden'); $('menu').classList.remove('hidden'); state = 'menu'; };

// =====================================================================
//  게임 시작
// =====================================================================
function startGame(clsKey) {
  const cls = CLASSES[clsKey];
  G = {
    cls, clsKey,
    t: 0, level: 1, xp: 0, totalXp: 0, kills: 0,
    hp: PLAYER_HP, inv: 0,
    px: 0, py: 0, face: 1,
    monsters: [], projs: [], fx: [], pending: [],
    spawnAcc: 0, orbitAng: 0, nextId: 1,
    cd: cls.skills.map(() => 0),
    god: false,
  };
  paused = false;
  buildHud();
  $('menu').classList.add('hidden');
  $('result').classList.add('hidden');
  $('hud').classList.remove('hidden');
  state = 'play';
  joyReset();
  $('pauseBtn').classList.remove('hidden');
  $('pauseBtn').textContent = '⏸';
  toast(`${cls.name} 출격! 5분을 버텨라`, 2000);
  toast2(`스킬 해금: ${cls.skills[0].icon} ${cls.skills[0].name}`);
}

// =====================================================================
//  HUD
// =====================================================================
let slotEls = [];
function buildHud() {
  const box = $('skills');
  box.innerHTML = '';
  slotEls = G.cls.skills.map((s, i) => {
    const el = document.createElement('div');
    el.className = 'slot';
    el.style.setProperty('--c', G.cls.color);
    el.title = `${s.name} (Lv ${UNLOCK_LEVELS[i]} 해금)`;
    el.innerHTML = `${s.icon}<div class="cd"></div><div class="need">${UNLOCK_LEVELS[i]}</div>`;
    el.onmouseenter = () => $('skillname').textContent = `${i + 1}단계 · ${s.name} (Lv ${UNLOCK_LEVELS[i]})`;
    el.onmouseleave = () => $('skillname').textContent = '';
    box.appendChild(el);
    return el;
  });
  $('clsname').textContent = G.cls.name;
}

function updateHud() {
  $('lvl').textContent = G.level >= MAX_LEVEL ? `Lv ${G.level} (MAX)` : `Lv ${G.level}`;
  $('hpfill').style.width = (G.hp / PLAYER_HP * 100) + '%';
  $('hptxt').textContent = `HP ${G.hp} / ${PLAYER_HP}`;
  if (G.level >= MAX_LEVEL) {
    $('xpfill').style.width = '100%';
    $('xptxt').textContent = 'MAX';
  } else {
    const need = xpNeed(G.level);
    $('xpfill').style.width = Math.min(100, G.xp / need * 100) + '%';
    $('xptxt').textContent = `EXP ${Math.floor(G.xp)} / ${need}`;
  }
  slotEls.forEach((el, i) => {
    const open = G.level >= UNLOCK_LEVELS[i];
    el.classList.toggle('locked', !open);
    const sk = G.cls.skills[i];
    el.querySelector('.cd').style.height = (open && sk.cd > 0) ? Math.max(0, G.cd[i] / sk.cd) * 100 + '%' : '0';
  });
  const rem = Math.max(0, Math.ceil(GAME_TIME - G.t));
  $('timer').textContent = `${Math.floor(rem / 60)}:${String(rem % 60).padStart(2, '0')}`;
  $('kills').textContent = `처치 ${G.kills}`;
}

let toastTimer = 0;
function toast(msg, ms = 1800) {
  const el = $('toast');
  clearTimeout(toastTimer);
  el.innerHTML = msg;
  el.classList.toggle('show', !!msg);
  if (msg && ms < 99999) toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}
function toast2(extra) { $('toast').innerHTML += `<div style="font-size:18px;color:#ffd54f">${extra}</div>`; }

// =====================================================================
//  경험치 / 레벨업
// =====================================================================
function gainXp(v) {
  if (G.level >= MAX_LEVEL) return;
  // 4분(≈240초)에 만렙이 되도록, 진행이 뒤처져 있으면 경험치를 더 준다.
  const expected = TOTAL_XP * Math.min(1, G.t / 225);
  const mult = (!G.noCatch && G.totalXp < expected * 0.8) ? 1.6 : 1;
  v *= mult;
  G.xp += v; G.totalXp += v;
  let up = false;
  while (G.level < MAX_LEVEL && G.xp >= xpNeed(G.level)) {
    G.xp -= xpNeed(G.level);
    G.level++;
    up = true;
    const idx = UNLOCK_LEVELS.indexOf(G.level);
    if (idx >= 0) {
      const s = G.cls.skills[idx];
      toast(`LEVEL UP! Lv ${G.level}`, 2200);
      toast2(`${idx + 1}단계 스킬 해금: ${s.icon} ${s.name}`);
      G.fx.push({ kind: 'ring', x: G.px, y: G.py, r: 160, t: 0, dur: 0.6, color: '#ffd54f', follow: true });
    } else {
      toast(`LEVEL UP! Lv ${G.level}`, 1200);
    }
  }
  if (G.level >= MAX_LEVEL) G.xp = 0;
}

// =====================================================================
//  몬스터
// =====================================================================
function spawnMonster() {
  const avail = MONSTER_TYPES.filter(m => G.t >= m.from);
  let total = 0; avail.forEach(m => total += m.weight);
  let pick = Math.random() * total, type = avail[0];
  for (const m of avail) { pick -= m.weight; if (pick <= 0) { type = m; break; } }
  const ang = Math.random() * Math.PI * 2;                     // 사방에서
  const dist = Math.hypot(W, H) / 2 + 60;                      // 화면 바깥
  const hpMul = 1 + G.t / 150;
  G.monsters.push({
    id: G.nextId++, type, x: G.px + Math.cos(ang) * dist, y: G.py + Math.sin(ang) * dist,
    hp: type.hp * hpMul, maxHp: type.hp * hpMul,
    speed: type.speed * (1 + G.t / 900) * (0.9 + Math.random() * 0.2),
    r: type.r, flash: 0, dead: false, orbitCd: 0,
  });
}

function hitMonster(m, dmg) {
  if (m.dead) return;
  m.hp -= dmg; m.flash = 0.1;
  if (m.hp <= 0) {
    m.dead = true; G.kills++;
    gainXp(m.type.xp);
  }
}

// 가까운 순으로 정렬된 몬스터 목록 (range 이내)
function nearest(range) {
  const out = [];
  const r2 = range * range;
  for (const m of G.monsters) {
    if (m.dead) continue;
    const dx = m.x - G.px, dy = m.y - G.py, d = dx * dx + dy * dy;
    if (d <= r2) { m._d = d; out.push(m); }
  }
  out.sort((a, b) => a._d - b._d);
  return out;
}

// =====================================================================
//  스킬 사용 (모두 자동 타겟팅)
// =====================================================================
function powerMul() { return 1 + (G.level - 1) * 0.06; }

function castSkill(sk) {
  const dmg = sk.dmg * powerMul();
  switch (sk.type) {
    case 'nova': {
      const list = nearest(sk.r);
      if (!list.length) return false;
      list.slice(0, sk.max).forEach(m => hitMonster(m, dmg));
      if (G.clsKey === 'warrior') {                       // 전사: 적 쪽을 보고 검을 휘두른다
        G.face = list[0].x >= G.px ? 1 : -1;
        G.swing = { t: 0, dur: sk.r >= 170 ? 0.4 : 0.22, spin: sk.r >= 170 };
      }
      if (G.clsKey === 'warrior') {                       // 전사: 원형 파동 대신 검을 휘두른 궤적
        const big = sk.r >= 170;
        if (sk.name === '대지 강타') {                      // 땅을 내려찍어 갈라지는 효과
          const cracks = [], rocks = [];
          for (let i = 0; i < 12; i++) {
            const a = i / 12 * Math.PI * 2 + (Math.random() - 0.5) * 0.35, len = 0.65 + Math.random() * 0.35;
            const pts = [];
            for (let s = 1; s <= 7; s++) pts.push({ d: s / 7 * len, j: (Math.random() - 0.5) * 0.09 });
            cracks.push({ a, pts });
          }
          for (let i = 0; i < 18; i++) rocks.push({ a: Math.random() * Math.PI * 2, d: 0.3 + Math.random() * 0.7, s: 3 + Math.random() * 4 });
          G.fx.push({ kind: 'quake', r: sk.r, t: 0, dur: 0.6, cracks, rocks });
          return true;
        }
        G.fx.push({ kind: 'slash', r: sk.r, t: 0, dur: big ? 0.4 : 0.22, color: G.cls.color, follow: true,
                    ang: Math.atan2(list[0].y - G.py, list[0].x - G.px), spin: big });
      } else {
        G.fx.push({ kind: 'ring', x: G.px, y: G.py, r: sk.r, t: 0, dur: 0.25, color: G.cls.color, follow: true, fill: true });
      }
      return true;
    }
    case 'proj': {
      let angles = [];
      if (sk.ring) {
        if (!nearest(sk.range || 600).length) return false;
        const off = Math.random() * Math.PI * 2;
        for (let i = 0; i < sk.count; i++) angles.push(off + i / sk.count * Math.PI * 2);
      } else {
        const list = nearest(sk.range);
        if (!list.length) return false;
        for (let i = 0; i < sk.count; i++) {
          const m = list[i % list.length];
          let a = Math.atan2(m.y - G.py, m.x - G.px);
          if (i >= list.length) a += (Math.random() - 0.5) * 0.4;
          angles.push(a);
        }
      }
      angles.forEach(a => G.projs.push({
        x: G.px, y: G.py, vx: Math.cos(a) * sk.speed, vy: Math.sin(a) * sk.speed,
        r: sk.r, dmg, pierce: sk.pierce, life: sk.life, hit: new Set(), color: G.cls.color,
        explode: sk.explode || 0, icon: sk.icon,
      }));
      return true;
    }
    case 'strike': {
      const list = nearest(sk.range);
      if (!list.length) return false;
      let targets;
      if (sk.pick === 'random') {
        const pool = list.slice();
        targets = [];
        for (let i = 0; i < sk.count; i++) targets.push(pool[Math.floor(Math.random() * pool.length)]);
      } else {
        targets = list.slice(0, sk.count);
      }
      targets.forEach(m => {
        if (sk.delay > 0) {
          G.pending.push({ x: m.x, y: m.y, r: sk.r, dmg, t: sk.delay, dur: sk.delay, color: G.cls.color });
        } else {
          explodeAt(m.x, m.y, sk.r, dmg, G.cls.color);
          G.fx.push({ kind: 'bolt', x1: G.px, y1: G.py, x2: m.x, y2: m.y, t: 0, dur: 0.18, color: '#ffeb3b' });
        }
      });
      return true;
    }
  }
  return false;
}

function explodeAt(x, y, r, dmg, color) {
  for (const m of G.monsters) {
    if (m.dead) continue;
    if (Math.hypot(m.x - x, m.y - y) <= r + m.r) hitMonster(m, dmg);
  }
  G.fx.push({ kind: 'ring', x, y, r, t: 0, dur: 0.3, color, fill: true });
}

// =====================================================================
//  업데이트
// =====================================================================
function update(dt) {
  G.t += dt;

  // --- 플레이어 이동 (방향키) ---
  let mx = 0, my = 0;
  if (keys.ArrowLeft) mx -= 1;
  if (keys.ArrowRight) mx += 1;
  if (keys.ArrowUp) my -= 1;
  if (keys.ArrowDown) my += 1;
  let sm = 1;                                   // 조이스틱은 기울인 만큼 속도 조절
  if (!mx && !my && (joy.dx || joy.dy)) { mx = joy.dx; my = joy.dy; sm = Math.min(1, Math.hypot(mx, my)); }
  if (mx || my) {
    const l = Math.hypot(mx, my);
    G.px += mx / l * PLAYER_SPEED * sm * dt;
    G.py += my / l * PLAYER_SPEED * sm * dt;
    if (mx) G.face = mx;
  }
  if (G.inv > 0) G.inv -= dt;
  if (G.swing && (G.swing.t += dt) >= G.swing.dur) G.swing = null;

  // --- 몬스터 생성: 시간이 갈수록 빨리, 많이 ---
  const rate = 1.6 + 0.065 * G.t;
  G.spawnAcc += rate * dt;
  while (G.spawnAcc >= 1) {
    G.spawnAcc -= 1;
    if (G.monsters.length < MAX_MONSTERS) spawnMonster();
  }

  // --- 몬스터 이동 ---
  for (const m of G.monsters) {
    const dx = G.px - m.x, dy = G.py - m.y, d = Math.hypot(dx, dy) || 1;
    m.x += dx / d * m.speed * dt;
    m.y += dy / d * m.speed * dt;
    if (m.flash > 0) m.flash -= dt;
    if (m.orbitCd > 0) m.orbitCd -= dt;
  }
  separateMonsters();

  // --- 몬스터와 충돌: 체력 1 감소 ---
  if (G.inv <= 0) {
    for (const m of G.monsters) {
      if (m.dead) continue;
      if (Math.hypot(m.x - G.px, m.y - G.py) < m.r + 13) {
        if (!G.god) G.hp--;
        G.inv = INVULN_TIME;
        G.fx.push({ kind: 'ring', x: G.px, y: G.py, r: 40, t: 0, dur: 0.3, color: '#ff5252', follow: true });
        break;
      }
    }
  }

  // --- 스킬 자동 사용 ---
  G.cls.skills.forEach((sk, i) => {
    if (G.level < UNLOCK_LEVELS[i] || sk.type === 'orbit') return;
    G.cd[i] -= dt;
    if (G.cd[i] <= 0) {
      if (castSkill(sk)) G.cd[i] = sk.cd; else G.cd[i] = 0;
    }
  });

  // --- 회전 칼날 ---
  G.orbitAng += dt * 3.2;
  G.cls.skills.forEach((sk, i) => {
    if (sk.type !== 'orbit' || G.level < UNLOCK_LEVELS[i]) return;
    const dmg = sk.dmg * powerMul();
    for (let k = 0; k < sk.count; k++) {
      const a = G.orbitAng + k / sk.count * Math.PI * 2;
      const bx = G.px + Math.cos(a) * sk.radius, by = G.py + Math.sin(a) * sk.radius;
      for (const m of G.monsters) {
        if (m.dead || m.orbitCd > 0) continue;
        if (Math.hypot(m.x - bx, m.y - by) < m.r + 12) { hitMonster(m, dmg); m.orbitCd = 0.35; }
      }
    }
  });

  // --- 발사체 ---
  for (const p of G.projs) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
    for (const m of G.monsters) {
      if (m.dead || p.hit.has(m)) continue;
      if (Math.hypot(m.x - p.x, m.y - p.y) < m.r + p.r) {
        p.hit.add(m);
        hitMonster(m, p.dmg);
        if (p.explode) explodeAt(p.x, p.y, p.explode, p.dmg * 0.6, '#ff9800');
        if (--p.pierce <= 0) { p.life = 0; break; }
      }
    }
  }

  // --- 지연 폭발(화살비, 메테오) ---
  for (const s of G.pending) {
    s.t -= dt;
    if (s.t <= 0) explodeAt(s.x, s.y, s.r, s.dmg, s.color);
  }

  // --- 이펙트 ---
  for (const f of G.fx) f.t += dt;

  // --- 정리 ---
  G.monsters = G.monsters.filter(m => !m.dead);
  G.projs = G.projs.filter(p => p.life > 0);
  G.pending = G.pending.filter(s => s.t > 0);
  G.fx = G.fx.filter(f => f.t < f.dur);

  // --- 승패 ---
  if (G.hp <= 0) endGame(false);
  else if (G.t >= GAME_TIME) endGame(true);
}

// 몬스터끼리 너무 겹치지 않도록 살짝 밀어낸다
function separateMonsters() {
  const grid = new Map();
  const ms = G.monsters;
  for (let i = 0; i < ms.length; i++) {
    const m = ms[i];
    const key = Math.floor(m.x / 40) * 100003 + Math.floor(m.y / 40);
    let a = grid.get(key);
    if (!a) grid.set(key, a = []);
    a.push(i);
  }
  for (let i = 0; i < ms.length; i++) {
    const m = ms[i];
    const cx = Math.floor(m.x / 40), cy = Math.floor(m.y / 40);
    for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gy = cy - 1; gy <= cy + 1; gy++) {
      const a = grid.get(gx * 100003 + gy);
      if (!a) continue;
      for (const j of a) {
        if (j <= i) continue;
        const n = ms[j];
        const dx = n.x - m.x, dy = n.y - m.y, d = Math.hypot(dx, dy);
        const min = (m.r + n.r) * 0.8;
        if (d < min && d > 0.001) {
          const push = (min - d) * 0.5 / d;
          m.x -= dx * push; m.y -= dy * push;
          n.x += dx * push; n.y += dy * push;
        }
      }
    }
  }
}

function endGame(win) {
  state = 'end';
  joyReset();
  $('pauseBtn').classList.add('hidden');
  $('hud').classList.add('hidden');
  $('result').classList.remove('hidden');
  $('resTitle').textContent = win ? '🎉 생존 성공!' : '💀 쓰러졌습니다';
  $('resTitle').style.color = win ? '#ffd54f' : '#ff6b6b';
  const sec = Math.min(GAME_TIME, Math.floor(G.t));
  $('resText').textContent = `${G.cls.name} · 최종 레벨 ${G.level} · 처치 ${G.kills}마리 · 생존 ${Math.floor(sec / 60)}분 ${sec % 60}초`;
  toast('', 0);
}

// =====================================================================
//  그리기
// =====================================================================
function draw() {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#1f2d1f';
  ctx.fillRect(0, 0, W, H);
  if (!G) return;

  const cx = G.px - W / 2, cy = G.py - H / 2;
  // 바닥 격자
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  const gs = 80;
  for (let x = -(((cx % gs) + gs) % gs); x < W; x += gs) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
  for (let y = -(((cy % gs) + gs) % gs); y < H; y += gs) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
  ctx.stroke();

  ctx.save();
  ctx.translate(-cx, -cy);

  // 지연 폭발 예고 원
  for (const s of G.pending) {
    ctx.strokeStyle = 'rgba(255,80,80,0.9)';
    ctx.fillStyle = `rgba(255,80,80,${0.12 + 0.18 * (1 - s.t / s.dur)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); ctx.stroke();
  }

  // 몬스터
  for (const m of G.monsters) {
    if (m.x < cx - 40 || m.x > cx + W + 40 || m.y < cy - 40 || m.y > cy + H + 40) continue;
    ctx.fillStyle = m.flash > 0 ? '#fff' : m.type.color;
    ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 7); ctx.fill();
    ctx.fillStyle = '#000';
    const ex = m.r * 0.35;
    ctx.beginPath();
    ctx.arc(m.x - ex, m.y - m.r * 0.15, m.r * 0.15, 0, 7);
    ctx.arc(m.x + ex, m.y - m.r * 0.15, m.r * 0.15, 0, 7);
    ctx.fill();
    if (m.maxHp > 20 && m.hp < m.maxHp) {   // 큰 몬스터는 체력바
      ctx.fillStyle = '#000'; ctx.fillRect(m.x - m.r, m.y - m.r - 8, m.r * 2, 4);
      ctx.fillStyle = '#e53935'; ctx.fillRect(m.x - m.r, m.y - m.r - 8, m.r * 2 * Math.max(0, m.hp / m.maxHp), 4);
    }
  }

  // 회전 칼날
  G.cls.skills.forEach((sk, i) => {
    if (sk.type !== 'orbit' || G.level < UNLOCK_LEVELS[i]) return;
    ctx.fillStyle = '#e0e0e0'; ctx.strokeStyle = G.cls.color; ctx.lineWidth = 2;
    for (let k = 0; k < sk.count; k++) {
      const a = G.orbitAng + k / sk.count * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(G.px + Math.cos(a) * sk.radius, G.py + Math.sin(a) * sk.radius, 10, 0, 7);
      ctx.fill(); ctx.stroke();
    }
  });

  // 발사체
  for (const p of G.projs) {
    ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(3, p.r * 0.8); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.8, 0, 7); ctx.fill();
  }

  // 플레이어
  const blink = G.inv > 0 && Math.floor(G.t * 20) % 2 === 0;
  ctx.globalAlpha = blink ? 0.4 : 1;
  drawPerson(G.px, G.py);
  ctx.globalAlpha = 1;

  // 이펙트
  for (const f of G.fx) {
    const k = f.t / f.dur;
    if (f.kind === 'ring') {
      const x = f.follow ? G.px : f.x, y = f.follow ? G.py : f.y;
      ctx.globalAlpha = (1 - k) * 0.8;
      ctx.strokeStyle = f.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, f.r * (0.4 + 0.6 * k), 0, 7);
      if (f.fill) { ctx.fillStyle = f.color; ctx.globalAlpha = (1 - k) * 0.25; ctx.fill(); ctx.globalAlpha = (1 - k) * 0.8; }
      ctx.stroke();
    } else if (f.kind === 'quake') {
      // 땅 강타: 충격으로 어두워진 바닥 + 사방으로 갈라지는 균열 + 튀어 오르는 돌조각
      const grow = Math.min(1, k * 4), x = G.px, y = G.py;
      ctx.globalAlpha = (1 - k) * 0.35; ctx.fillStyle = '#5d4037';
      ctx.beginPath(); ctx.arc(x, y, f.r * (0.5 + 0.5 * grow), 0, 7); ctx.fill();
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const c of f.cracks) {
        const ca = Math.cos(c.a), sa = Math.sin(c.a);
        const pt = p => [x + (ca * p.d - sa * p.j) * f.r * grow, y + (sa * p.d + ca * p.j) * f.r * grow];
        ctx.globalAlpha = Math.min(1, (1 - k) * 1.6);
        ctx.strokeStyle = '#2b1b12'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(x, y);
        c.pts.forEach(p => { const q = pt(p); ctx.lineTo(q[0], q[1]); }); ctx.stroke();
        ctx.strokeStyle = '#ffb74d'; ctx.lineWidth = 1.5;                 // 균열 사이로 비치는 빛
        ctx.beginPath(); ctx.moveTo(x, y);
        c.pts.forEach(p => { const q = pt(p); ctx.lineTo(q[0], q[1]); }); ctx.stroke();
      }
      ctx.fillStyle = '#8d6e63';
      for (const r of f.rocks) {
        const dd = f.r * r.d * grow, h = Math.sin(Math.min(1, k * 1.6) * Math.PI) * 38;
        ctx.globalAlpha = Math.max(0, 1 - k * 1.2);
        ctx.fillRect(x + Math.cos(r.a) * dd - r.s / 2, y + Math.sin(r.a) * dd - h - r.s / 2, r.s, r.s);
      }
    } else if (f.kind === 'slash') {
      // 검을 휘두르는 초승달 모양 궤적: 앞쪽 끝이 빠르게 돌고, 뒤쪽은 서서히 사라진다
      const p = 1 - (1 - k) * (1 - k);
      const span = f.spin ? Math.PI * 2 : 2.4;
      const lead = f.ang - (f.spin ? 0 : span / 2) + p * span;
      const trail = f.spin ? 2.6 : 1.7, N = 14, rad = f.r * 0.85;
      for (let i = 0; i < N; i++) {
        const a1 = lead - trail * (i / N), a0 = lead - trail * ((i + 1) / N);
        const al = (1 - i / N) * (1 - k * 0.7);
        ctx.globalAlpha = al * 0.55; ctx.strokeStyle = f.color; ctx.lineWidth = 16 * (1 - i / N) + 4;
        ctx.beginPath(); ctx.arc(G.px, G.py, rad, a0, a1 + 0.02); ctx.stroke();
        ctx.globalAlpha = al * 0.95; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5 * (1 - i / N) + 1;
        ctx.beginPath(); ctx.arc(G.px, G.py, rad, a0, a1 + 0.02); ctx.stroke();
      }
    } else if (f.kind === 'bolt') {
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = f.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(f.x1, f.y1);
      const mx = (f.x1 + f.x2) / 2 + (Math.random() - 0.5) * 30, my = (f.y1 + f.y2) / 2 + (Math.random() - 0.5) * 30;
      ctx.lineTo(mx, my); ctx.lineTo(f.x2, f.y2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// 간단한 사람 모형 (머리·몸통·팔·다리) + 직업별 장비
function drawPerson(x, y) {
  const moving = G.lx !== undefined && Math.hypot(G.px - G.lx, G.py - G.ly) > 0.1;
  G.lx = G.px; G.ly = G.py;
  const f = G.face || 1;
  const swing = moving ? Math.sin(G.t * 14) * 5 : 0;
  const col = G.cls.color;
  ctx.lineCap = 'round';

  // 그림자
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(x, y + 16, 10, 4, 0, 0, 7); ctx.fill();

  // 다리
  ctx.strokeStyle = '#37474f'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 3, y + 6); ctx.lineTo(x - 3 + swing, y + 16);
  ctx.moveTo(x + 3, y + 6); ctx.lineTo(x + 3 - swing, y + 16);
  ctx.stroke();

  // 뒤쪽 팔
  ctx.strokeStyle = '#f2c9a0'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(x - f * 6, y - 4); ctx.lineTo(x - f * 8 - swing * 0.5, y + 4); ctx.stroke();

  // 몸통
  ctx.fillStyle = col;
  ctx.fillRect(x - 6.5, y - 6, 13, 13);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(x - 6.5, y - 6, 13, 13);

  // 머리
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(x, y - 12, 6.5, 0, 7); ctx.fill();
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(x + f * 2.5, y - 12.5, 1, 0, 7); ctx.fill();

  // 앞쪽 팔 + 직업 장비
  const hx = x + f * 9, hy = y + 2 + swing * 0.3;
  ctx.strokeStyle = '#f2c9a0'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(x + f * 6, y - 4); ctx.lineTo(hx, hy); ctx.stroke();

  if (G.clsKey === 'warrior') {
    ctx.fillStyle = '#9e9e9e';                                   // 투구
    ctx.beginPath(); ctx.arc(x, y - 13, 7, Math.PI, 0); ctx.fill();
    // 검: 평소엔 위로 들고 있다가, 공격하면 휘두른다 (큰 광역기는 한 바퀴 회전)
    const sw = G.swing;
    let a = -1.35, sweep = 0;
    if (sw) {
      const p = sw.t / sw.dur;
      sweep = sw.spin ? Math.PI * 2 : 3.4;
      a = sw.spin ? -1.35 + p * sweep : -2.3 + p * sweep;
      for (let k = 1; k <= 5; k++) {                              // 휘두른 궤적
        const ak = a - k * 0.22;
        ctx.strokeStyle = `rgba(255,255,255,${0.35 - k * 0.06})`; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(hx, hy);
        ctx.lineTo(hx + f * Math.cos(ak) * 28, hy + Math.sin(ak) * 28); ctx.stroke();
      }
    }
    const dx = f * Math.cos(a), dy = Math.sin(a), L = sw ? 28 : 22;
    ctx.strokeStyle = '#e8eaed'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(hx + dx * 4, hy + dy * 4); ctx.lineTo(hx + dx * L, hy + dy * L); ctx.stroke();
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 3;               // 손잡이·날밑
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + dx * 4, hy + dy * 4);
    ctx.moveTo(hx + dx * 4 - dy * 3.5, hy + dy * 4 + dx * 3.5); ctx.lineTo(hx + dx * 4 + dy * 3.5, hy + dy * 4 - dx * 3.5);
    ctx.stroke();
  } else if (G.clsKey === 'archer') {
    ctx.fillStyle = '#2e7d32';                                    // 두건
    ctx.beginPath(); ctx.arc(x, y - 13, 7, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 2.5;             // 활
    ctx.beginPath(); ctx.arc(hx, hy - 2, 11, -Math.PI / 2 + (f < 0 ? Math.PI : 0) - 0.0, Math.PI / 2 + (f < 0 ? Math.PI : 0)); ctx.stroke();
    ctx.strokeStyle = '#eee'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(hx, hy - 13); ctx.lineTo(hx, hy + 9); ctx.stroke();
  } else {
    ctx.fillStyle = '#4527a0';                                    // 뾰족 모자
    ctx.beginPath(); ctx.moveTo(x - 9, y - 16); ctx.lineTo(x + 9, y - 16); ctx.lineTo(x, y - 32); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 2.5;             // 지팡이
    ctx.beginPath(); ctx.moveTo(hx, hy + 8); ctx.lineTo(hx, hy - 16); ctx.stroke();
    ctx.fillStyle = '#ce93d8';
    ctx.beginPath(); ctx.arc(hx, hy - 19, 4, 0, 7); ctx.fill();
  }
}

function drawJoystick() {
  if (!joy.active || state !== 'play') return;
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(joy.ox, joy.oy, JOY_R, 0, 7); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(joy.x, joy.y, 22, 0, 7); ctx.fill();
  ctx.globalAlpha = 1;
}

// =====================================================================
//  메인 루프
// =====================================================================
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state === 'play' && !paused) update(dt);
  draw();
  drawJoystick();
  if (state === 'play') updateHud();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// 점검용(개발 중 확인에만 사용)
window.__dbg = { get G() { return G; }, update, startGame, TOTAL_XP };
