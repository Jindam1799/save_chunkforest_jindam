// 4개 월드 × 8스테이지(x-8 보스) 데이터를 만들어 data/game-data.json 에 씁니다.
// 사용법: node tools/build-stages.cjs   (같은 시드 → 같은 맵. 손으로 고친 맵을 지키려면 이 스크립트 대신 JSON을 직접 수정)
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

// 단어는 여기 없음: data/words.js(HSK 3.0, tools/build-words.cjs)에서 판을 시작할 때 js/words.js 가 스테이지마다 3개씩 나눠 줌

/* ── 월드 ── */
const WORLDS = [
  { theme: 'guilin', place: '구이린', names: ['리강 나루터', '코끼리 코 바위', '대나무 뗏목길', '양숴 들판', '달빛 언덕', '노을 강변', '안개 봉우리'],
    mix: ['mush', 'mush', 'gob', 'snail', 'bird', 'puppy', 'rabbit'],
    arch: ['classic', 'classic', 'islands', 'hill', 'slide', 'wrap', 'valley'],
    boss: { kind: 'mush', style: 'ground', name: '거대 혼동버섯', hp: 5, tint: 0xe6b8ff, minions: ['mush', 'snail', 'gob'] } },
  { theme: 'zhangjiajie', place: '장자제', names: ['기둥 숲 입구', '구름 다리', '천자산', '금편 계곡', '하늘 사다리', '천문동 앞', '안개 절벽'],
    mix: ['mush', 'gob', 'snail', 'bird', 'frog', 'monkey', 'puppy', 'bat', 'hedge', 'rabbit'],
    arch: ['columns', 'zigzag', 'islands', 'wrap', 'cave', 'valley', 'slide'],
    boss: { kind: 'bird', style: 'fly', name: '구름 성조새 대왕', hp: 6, tint: 0xb8e6ff, minions: ['bird', 'gob', 'rabbit'] } },
  { theme: 'jiuzhaigou', place: '주자이거우', names: ['다섯 빛깔 호수', '거울 호수', '진주 여울', '노르랑 폭포', '단풍 숲길', '판다 호수', '긴 바다'],
    mix: ['frog', 'frog', 'bird', 'thief', 'snail', 'dragon', 'monkey', 'rabbit', 'hedge', 'lantern'],
    arch: ['valley', 'slide', 'wrap', 'zigzag', 'hill', 'islands', 'classic'],
    boss: { kind: 'snail', style: 'ceil', name: '천장 대왕달팽이', hp: 8, tint: 0xd0ffb0, minions: ['snail', 'frog', 'mush'] } },
  { theme: 'huangshan', place: '황산', names: ['영객송 쉼터', '구름 바다', '광명정', '서해 협곡', '시신봉', '연꽃봉', '일출 정상'],
    mix: ['thief', 'gob', 'frog', 'bird', 'dragon', 'monkey', 'puppy', 'bat', 'hedge', 'lantern', 'rabbit'],
    arch: ['cave', 'columns', 'zigzag', 'wrap', 'valley', 'hill', 'slide'],
    boss: { kind: 'lantern', style: 'warp', name: '도깨비 등불왕', hp: 10, tint: 0xffe08a, minions: ['thief', 'monkey', 'rabbit'] } }
];

/* ── 발판 배치 (5·8·11행) ── */
const LAYOUTS = [
  ['#....==========....#', '#=====........=====#', '#...============...#'],
  ['#=====.....========#', '#..===..======..===#', '#=======....=======#'],
  ['#..======..======..#', '#=======....=======#', '#.....========.....#'],
  ['#=====.===..===.===#', '#.====..====..====.#', '#===....====....===#'],
  ['#=======....=======#', '#....==========....#', '#=====........=====#'],
  ['#...====....====...#', '#==....======....==#', '#....====..====....#'],
  ['#.=============....#', '#....=============.#', '#.=============....#'],
  ['#===.===.===.===.==#', '#.===.===.===.===..#', '#===.===.===.===.==#']
];
const BOSS_LAYOUT = ['#===............===#', '#......======......#', '#====..........====#'];
// 보스마다 다른 무대
const BOSS_ARENA = {
  ground: BOSS_LAYOUT,
  fly: ['#..................#', '#===............===#', '#......======......#'],
  ceil: ['#..................#', '#====..........====#', '#......======......#'],
  warp: ['#..====......====..#', '#=====........=====#', '#......======......#']
};
const CODE = { mush: 'm', gob: 'k', thief: 't', bird: 'b', frog: 'f', snail: 's', dragon: 'd', monkey: 'o', puppy: 'p', rabbit: 'r', bat: 'v', hedge: 'h', lantern: 'l' };
const FLYERS = { bird: 1, lantern: 1 };

function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const E = '#..................#';
const set = (row, c, ch) => row.slice(0, c) + ch + row.slice(c + 1);

/* ── 다양한 지형: 계단(#) · 경사로(/ \\, 내려갈 때 미끄러짐) · 점프 구간(작은 발판) ── */
const empty = (m, r, c) => r >= 1 && r <= 13 && c >= 1 && c <= 18 && m[r][c] === '.';
function addStairs(m, R) {
  // 바닥에서 시작하는 3단 계단 (블록 2칸 너비씩 한 칸씩 올라감)
  const left = R() < 0.5;
  const c0 = left ? 1 + Math.floor(R() * 2) : 12 + Math.floor(R() * 2);
  for (let k = 0; k < 3; k++) {
    const cs = left ? [c0 + k * 2, c0 + k * 2 + 1] : [c0 + 5 - k * 2, c0 + 4 - k * 2];
    cs.forEach(c => { for (let r = 13 - k; r <= 13; r++) if (c >= 1 && c <= 18 && m[r][c] !== 'P') m[r] = set(m[r], c, '#'); });
  }
}
function addRamp(m, R, lowRow) {
  // lowRow 위(바닥 13행 또는 발판 10행)에서 3칸 위 발판(11행 또는 8행)으로 이어지는 45도 경사로
  const topRow = lowRow - 2, platRow = topRow;
  const row = m[platRow];
  const segs = [];
  for (let c = 1; c < 19; c++) {
    if (row[c] === '=' && row[c - 1] !== '=') segs.push(['start', c]);
    if (row[c] === '=' && row[c + 1] !== '=') segs.push(['end', c]);
  }
  for (const [kind, c] of DTshuffle(segs, R)) {
    const cells = kind === 'start' ? [[lowRow, c - 3, '/'], [lowRow - 1, c - 2, '/'], [lowRow - 2, c - 1, '/']]
                                   : [[lowRow - 2, c + 1, '\\'], [lowRow - 1, c + 2, '\\'], [lowRow, c + 3, '\\']];
    if (cells.every(([r, cc]) => empty(m, r, cc) && (r !== 13 || Math.abs(cc - 10) > 1))) {
      cells.forEach(([r, cc, ch]) => { m[r] = set(m[r], cc, ch); });
      return true;
    }
  }
  return false;
}
function addHops(m, R) {
  // 한 발판 줄을 지우고 높이가 다른 작은 발판들로 바꿈 (점프를 많이 해야 하는 구간)
  const r = R() < 0.5 ? 8 : 5;
  m[r] = '#' + m[r].slice(1, 19).replace(/=/g, '.') + '#';
  let c = 2 + Math.floor(R() * 2);
  let up = R() < 0.5;
  while (c < 18) {
    const rr = up ? r : r + 1;   // 위로 한 칸 올리면 아래 줄에서 4칸이 되어 못 닿음 → 같은 줄/한 칸 아래만
    const w = R() < 0.6 ? 1 : 2;
    for (let k = 0; k < w && c + k < 19; k++) if (m[rr][c + k] === '.') m[rr] = set(m[rr], c + k, '=');
    c += w + 2 + Math.floor(R() * 2);
    up = !up;
  }
}
function DTshuffle(a, R) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

/* ── 맵 모양(아키타입): 같은 3줄 발판 틀에서 벗어나 스테이지마다 확 다른 구조 ── */
const blank = () => ['....................', E, E, E, E, E, E, E, E, E, E, E, E, E, '####################'];
const put = (m, r, c, ch) => { if (r >= 1 && r <= 13 && c >= 1 && c <= 18) m[r] = set(m[r], c, ch); };
const fill = (m, r0, r1, c0, c1, ch) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) put(m, r, c, ch); };
const ARCH = {
  // 가운데 언덕: 양쪽 경사로로 오르내림
  hill(m) {
    fill(m, 11, 13, 7, 12, '#');
    [[13, 4], [12, 5], [11, 6]].forEach(([r, c]) => put(m, r, c, '/'));
    [[11, 13], [12, 14], [13, 15]].forEach(([r, c]) => put(m, r, c, '\\'));
    // 경사로 밑 빈 틈을 흙으로 채움 (틈에 끼거나 벽 속으로 밀려 들어가지 않게)
    [[12, 6], [13, 6], [13, 5], [12, 13], [13, 13], [13, 14]].forEach(([r, c]) => put(m, r, c, '#'));
    m[8] = '#===.....==.....===#'; m[5] = '#..====......====..#';
    put(m, 10, 10, 'P');
  },
  // 양쪽 높은 언덕 + 긴 내리막 두 개 (V자 골짜기)
  valley(m) {
    fill(m, 10, 13, 1, 4, '#'); fill(m, 10, 13, 15, 18, '#');
    [[10, 5], [11, 6], [12, 7], [13, 8]].forEach(([r, c]) => put(m, r, c, '\\'));
    [[13, 11], [12, 12], [11, 13], [10, 14]].forEach(([r, c]) => put(m, r, c, '/'));
    [[11, 5], [12, 5], [13, 5], [12, 6], [13, 6], [13, 7], [11, 14], [12, 14], [13, 14], [12, 13], [13, 13], [13, 12]].forEach(([r, c]) => put(m, r, c, '#'));
    m[7] = '#....==........==..#'.slice(0, 20); m[7] = '#...====....====...#';
    m[4] = '#==....======....==#';
    put(m, 13, 9, 'P');
  },
  // 지그재그 오르막: 경사로-발판-경사로로 대각선 계단
  zigzag(m) {
    [[13, 2], [12, 3], [11, 4]].forEach(([r, c]) => put(m, r, c, '/'));
    fill(m, 11, 11, 5, 8, '=');
    [[10, 9], [9, 10], [8, 11]].forEach(([r, c]) => put(m, r, c, '/'));
    fill(m, 8, 8, 12, 16, '=');
    [[7, 17], [6, 18]].forEach(([r, c]) => put(m, r, c, '/'));
    fill(m, 5, 5, 2, 11, '='); fill(m, 8, 8, 1, 4, '='); fill(m, 11, 11, 13, 17, '=');
    put(m, 13, 10, 'P');
  },
  // 미끄럼틀: 왼쪽 위에서 오른쪽 아래까지 긴 내리막 하나
  slide(m) {
    fill(m, 4, 4, 1, 3, '=');
    for (let k = 0; k < 10; k++) put(m, 4 + k, 4 + k, '\\');
    fill(m, 11, 11, 15, 18, '='); fill(m, 8, 8, 12, 18, '='); fill(m, 5, 5, 11, 15, '=');
    fill(m, 10, 10, 1, 4, '=');
    put(m, 13, 16, 'P');
  },
  // 기둥 숲(장자제처럼): 높이가 다른 돌기둥을 건너뜀
  columns(m) {
    // 단단한 기둥은 2칸씩만 높아짐 (블록 모서리를 넘으려면 발판보다 높이 뛰어야 하므로)
    fill(m, 12, 13, 3, 4, '#'); fill(m, 10, 13, 7, 8, '#'); fill(m, 11, 13, 12, 13, '#'); fill(m, 9, 13, 16, 18, '#');
    fill(m, 7, 7, 5, 11, '='); fill(m, 6, 6, 13, 18, '='); fill(m, 4, 4, 2, 8, '='); fill(m, 11, 11, 9, 10, '=');
    put(m, 13, 10, 'P');
  },
  // 작은 섬 발판이 여기저기
  islands(m, R) {
    [11, 8, 5].forEach((r, i) => {
      let c = 1 + Math.floor(R() * 3) + (i % 2) * 2;
      while (c < 18) {
        const w = 2 + Math.floor(R() * 2);
        const rr = r;   // 높이는 고정(3칸 간격) → 점프만으로 모든 섬에 닿음
        for (let k = 0; k < w && c + k <= 18; k++) put(m, rr, c + k, '=');
        c += w + 2 + Math.floor(R() * 2);
      }
    });
    put(m, 13, 10, 'P');
  },
  // 동굴: 천장과 고드름 바위 (박쥐가 매달려 있기 좋은 곳)
  cave(m, R, layout) {
    m[1] = '####################';
    fill(m, 2, 3, 5, 6, '#'); fill(m, 2, 2, 12, 14, '#'); fill(m, 2, 3, 9, 9, '#');
    m[5] = layout[0]; m[8] = layout[1]; m[11] = layout[2];
    put(m, 13, 10, 'P');
  },
  classic(m, R, layout) { m[5] = layout[0]; m[8] = layout[1]; m[11] = layout[2]; put(m, 13, 10, 'P'); },
  // 천장 보스 무대: 고드름 없이 평평한 천장
  ceilarena(m, R, layout) { ARCH.classic(m, R, layout); m[1] = '####################'; }
};
ARCH.wrap = (m, R, layout) => {
  // 바닥에 구멍! 아래로 떨어지면 화면 맨 위에서 다시 떨어짐
  ARCH.classic(m, R, layout);
  m[14] = '####...######...####';
};

/* ── 보물상자: 구체를 밀어 놓고 밟고 올라가야만 닿는 높은 받침대 위 (안 해도 클리어 가능) ── */
function addTreasure(m, R) {
  const left = R() < 0.5;
  const X = left ? 1 : 17;   // 받침대를 벽에 딱 붙임 (벽과 받침대 사이 한 칸 틈에 몬스터가 갇히지 않게)
  const near = left ? [1, X + 7] : [X - 6, 18], wide = left ? [1, X + 9] : [X - 8, 18];
  const keep = (ch) => ch === 'P';
  for (let r = 2; r <= 13; r++) {
    const [a, b] = r <= 9 ? wide : near;
    for (let c = a; c <= b; c++) if (!keep(m[r][c]) && !(m[1][c] === '#' && r <= 3 && m[r][c] === '#')) put(m, r, c, '.');
  }
  fill(m, 10, 13, X, X + 1, '#');       // 받침대 윗면 = 바닥보다 4칸(64px) 높음: 점프로는 못 닿고 구체를 밟으면 닿음
  put(m, 9, left ? X : X + 1, 'T');
  return { X, cols: [X, X + 1] };
}

/* ── 도달 검사: 점프(최대 3칸)와 낙하만으로 시작점에서 갈 수 있는 발판. 구체를 밟아야만 닿는 곳은 보물상자뿐이어야 함 ── */
function surfacesOf(m) {
  const out = [];
  const free = (q) => q !== undefined && !'#=C/\\G'.includes(q);
  for (let r = 2; r < m.length; r++) for (let c = 1; c < 19; c++) {
    const ch = m[r][c];
    if ('#=CG'.includes(ch) && free(m[r - 1][c])) out.push({ r, c, y: r * 16 });
    if (ch === '/' || ch === '\\') out.push({ r, c, y: r * 16 + 8, slope: true });
  }
  return out;
}
function unreachable(m) {
  const S = surfacesOf(m).map(x => Object.assign(x, { solid: m[x.r][x.c] === '#' }));
  // a→b 사이 기둥·벽이 가로막는지 (높은 쪽 발판 높이에서 몸 높이 두 칸)
  const blocked = (a, b) => {
    const top = Math.min(a.r, b.r) - 1, lo = Math.min(a.c, b.c), hi = Math.max(a.c, b.c);
    for (let c = lo + 1; c < hi; c++) for (const r of [top, top - 1]) if (m[r] && m[r][c] === '#') return true;
    return false;
  };
  let P = { r: 13, c: 10 };
  m.forEach((row, r) => { const c = row.indexOf('P'); if (c >= 0) P = { r, c }; });
  const k = (x) => x.r + ',' + x.c;
  const start = S.filter(x => x.c === P.c && x.r > P.r).sort((a, b) => a.r - b.r)[0];
  if (!start) return [];
  const seen = flood(start);
  unreachable.last = { S, seen, start, flood, k };
  return S.filter(x => !seen.has(k(x)));
  function flood(from) {
  const seen = new Set([k(from)]), q = [from];
  while (q.length) {
    const a = q.shift();
    for (const b of S) {
      if (seen.has(k(b))) continue;
      const dy = a.y - b.y, dc = Math.abs(a.c - b.c);
      // 위로: 일방향 발판은 3칸(48px)까지, 단단한 블록 윗면은 모서리를 넘어야 해서 2칸(32px)까지
      let ok = dy <= 0 ? (dc <= 1 || dc <= 4 + Math.floor(-dy / 24)) : (dy <= (b.solid ? 32 : 48) && dc <= 3);
      if (ok && dc > 1 && blocked(a, b)) ok = false;
      if (a.slope || b.slope) ok = ok || (dc <= 1 && Math.abs(dy) <= 16);
      if (ok) { seen.add(k(b)); q.push(b); }
    }
  }
  return seen;
  }
}
// 들어가면 다시 못 나오는 곳(깊은 구덩이 등): 시작점으로 돌아갈 수 없는 발판 목록
function trapSpots(m) {
  unreachable(m);
  const L = unreachable.last;
  if (!L) return [];
  return L.S.filter(x => L.seen.has(L.k(x)) && !L.flood(x).has(L.k(L.start)));
}
// 못 닿는 발판이 있으면: 3칸 아래에 디딤 발판을 놓고, 안 되면 그 발판을 없앰 (보물 받침대는 그대로 못 닿게 유지)
function fixReach(m, tr) {
  const isPed = (x) => tr && x.r === 10 && tr.cols.includes(x.c);
  const pedReachable = () => tr && !unreachable(m).some(isPed);
  const skip = new Set();
  for (let guard = 0; guard < 60; guard++) {
    const bad = unreachable(m).filter(x => !isPed(x) && !x.slope && !skip.has(x.r + ',' + x.c));
    if (!bad.length) return;
    const b = bad.sort((a, b2) => b2.r - a.r)[0];        // 가장 낮은 것부터
    let placed = false;
    for (const dc of [0, -1, 1, -2, 2]) {
      const r = b.r + 3, c0 = b.c + dc;
      if (r > 12) break;
      const cells = [c0, c0 + 1].filter(c => c >= 1 && c <= 18);
      if (cells.length < 2 || !cells.every(c => m[r][c] === '.' && m[r - 1][c] === '.' && (!m[r + 1] || m[r + 1][c] !== '=')) ) continue;
      if (tr && cells.some(c => Math.abs(c - tr.X) <= 8 && (tr.X === 1 ? c <= 10 : c >= 9))) continue;
      const saved = m[r];
      cells.forEach(c => { m[r] = set(m[r], c, '='); });
      if (pedReachable()) { m[r] = saved; continue; }
      placed = true; break;
    }
    if (!placed) {   // 디딤 발판을 둘 곳이 없으면 그 발판 줄(같은 높이로 이어진 부분)을 지움
      let a = b.c, z = b.c;
      while (a - 1 >= 1 && m[b.r][a - 1] === m[b.r][b.c]) a--;
      while (z + 1 <= 18 && m[b.r][z + 1] === m[b.r][b.c]) z++;
      for (let c = a; c <= z; c++) if (m[b.r][c] === '=' || m[b.r][c] === 'C') m[b.r] = set(m[b.r], c, '.');
      if (m[b.r][b.c] === '#') skip.add(b.r + ',' + b.c);   // 블록은 지우지 않음
    }
  }
}

// 못 나오는 구덩이는 흙으로 메움
function fillTraps(m) {
  for (let g = 0; g < 20; g++) {
    const t = trapSpots(m).filter(x => !x.slope && m[x.r][x.c] !== '=');
    if (!t.length) return;
    const x = t[0];
    for (let r = x.r - 1; r >= 1 && m[r][x.c] === '.'; r--) {
      m[r] = set(m[r], x.c, '#');
      const up = m[r - 1] && m[r - 1][x.c];
      if (up !== '.' || trapSpots(m).every(y => y.c !== x.c)) break;
    }
  }
}

function makeMap(layout, enemies, R, features, arch, treasure) {
  const m = blank();
  (ARCH[arch || 'classic'])(m, R, layout);
  if (arch && arch !== 'classic' && arch !== 'wrap' && arch !== 'cave') features = [];
  if (arch === 'wrap') features = (features || []).filter(f => f !== 'stairs' && f !== 'ramp');   // 바닥 구멍을 막지 않게
  const ORDER = { stairs: 0, hops: 1, ramp: 2, ramp2: 3 };
  (features || []).slice().sort((a, b) => ORDER[a] - ORDER[b]).forEach(f => {
    if (f === 'stairs') addStairs(m, R);
    else if (f === 'ramp') addRamp(m, R, 13);
    else if (f === 'ramp2') addRamp(m, R, 10);
    else if (f === 'hops') addHops(m, R);
  });
  const tr = treasure ? addTreasure(m, R) : null;
  fixReach(m, tr);
  fillTraps(m);
  // 놓을 수 있는 칸: 발판(5·8·11행) 바로 위, 바닥(13행)은 시작 위치에서 먼 곳
  const spots = [];
  for (let r = 3; r <= 13; r++) for (let c = 1; c < 19; c++) {
    if ((m[r][c] === '=' || (m[r][c] === '#' && r < 13)) && m[r - 1][c] === '.' && !(tr && r === 10 && tr.cols.includes(c))) spots.push([r - 1, c]);
  }
  // 박쥐: 발판·천장 바로 아래에 매달림
  const hang = [];
  for (let r = 3; r <= 11; r++) for (let c = 2; c < 18; c++) if ((m[r - 1][c] === '=' || m[r - 1][c] === '#') && m[r][c] === '.' && m[r + 1][c] === '.') hang.push([r, c]);
  for (let c = 1; c < 19; c++) if (Math.abs(c - 10) >= 6 && m[13][c] === '.') spots.push([13, c]);
  // 좁은 구덩이(가로 2칸 이하, 양옆이 블록) · 머리 위가 막힌 한 칸 틈에는 두지 않음 — 들어가면 무조건 다치는 자리
  const solid = (r, c) => m[r] && (m[r][c] === '#');
  const trapped = (r, c) => {
    let a = c, b = c;
    while (a - 1 >= 0 && !solid(r, a - 1)) a--;
    while (b + 1 <= 19 && !solid(r, b + 1)) b++;
    if (b - a + 1 <= 2) return true;
    const up = m[r - 1] && m[r - 1][c];
    return up === '=' || up === '#' || up === 'C';
  };
  for (let i = spots.length - 1; i >= 0; i--) if (trapped(spots[i][0], spots[i][1])) spots.splice(i, 1);
  // 시작 위치 바로 옆에는 몬스터를 두지 않음
  let pr = 13, pc = 10;
  m.forEach((row, r) => { const c = row.indexOf('P'); if (c >= 0) { pr = r; pc = c; } });
  for (let i = spots.length - 1; i >= 0; i--) if (Math.abs(spots[i][0] - pr) <= 2 && Math.abs(spots[i][1] - pc) <= 4) spots.splice(i, 1);
  const air = [];
  [2, 6, 9].forEach(r => { for (let c = 2; c < 18; c++) if (m[r][c] === '.' && m[r + 1][c] === '.') air.push([r, c]); });
  const used = new Set();
  const take = (list) => {
    for (let tries = 0; tries < 200; tries++) {
      const [r, c] = list[Math.floor(R() * list.length)];
      if ([-1, 0, 1].some(d => used.has(r + ',' + (c + d)))) continue;
      used.add(r + ',' + c);
      return [r, c];
    }
    return null;
  };
  enemies.forEach(kind => {
    const p = take(FLYERS[kind] ? air : kind === 'bat' ? (hang.length ? hang : air) : spots);
    if (p) m[p[0]] = set(m[p[0]], p[1], CODE[kind]);
  });
  return m;
}

/* ── 덩이 점프: 세로로 긴 등반 맵 (아래에서 가시덩굴·독초가 올라옴) ── */
function makeClimbMap(rows, R, mix, count) {
  const m = [];
  m.push('....................');
  m.push(E); m.push(E);
  m.push('#=========G========#');           // 골 발판 + 깃발
  for (let r = 4; r < rows - 2; r++) m.push(E);
  m.push('#.........P........#');
  m.push('####################');
  // 3줄마다 발판 줄: 조각 2~3개, 일부는 무너지는 발판(C) 또는 움직이는 발판(M)
  const platRows = [];
  for (let r = rows - 4; r >= 6; r -= 3) platRows.push(r);
  platRows.forEach((r, i) => {
    let row = E;
    const roll = R();
    if (i > 1 && roll < 0.2) {
      const c = 2 + Math.floor(R() * 14);
      row = set(row, c, 'M');
      // 움직이는 발판 줄에는 양 끝에 작은 쉼터를 둠
      row = set(set(row, 1, '='), 2, '=');
    } else {
      const segs = 2 + Math.floor(R() * 2);
      const zones = segs === 2 ? [[1, 9], [10, 18]] : [[1, 6], [7, 12], [13, 18]];
      zones.forEach(([a, b]) => {
        const w = 3 + Math.floor(R() * Math.min(4, b - a - 1));
        const st = a + Math.floor(R() * Math.max(1, b - a - w + 1));
        const crumble = i > 0 && R() < 0.3;
        for (let c = st; c < Math.min(19, st + w); c++) row = set(row, c, crumble ? 'C' : '=');
      });
    }
    m[r] = row;
  });
  // 경사로: 발판 끝에서 위 줄 발판으로 이어지는 오르막 (가끔)
  platRows.forEach((r, i) => {
    if (i < 2 || R() > 0.25 || r - 3 < 5) return;
    for (let c = 2; c < 16; c++) {
      if (m[r][c] === '=' && m[r][c + 1] === '.' && m[r - 3][c + 4] === '=' &&
          [[r - 1, c + 1], [r - 2, c + 2], [r - 3, c + 3]].every(([rr, cc]) => m[rr][cc] === '.')) {
        m[r - 1] = set(m[r - 1], c + 1, '/'); m[r - 2] = set(m[r - 2], c + 2, '/'); m[r - 3] = set(m[r - 3], c + 3, '/');
        break;
      }
    }
  });
  // 가시 장애물(^): 일부 발판 위에 2칸짜리 가시 (닿으면 아야)
  platRows.forEach((r, i) => {
    if (i < 1 || R() > 0.3) return;
    const cs = [];
    for (let c = 1; c < 18; c++) if (m[r][c] === '=' && m[r][c + 1] === '=' && m[r - 1][c] === '.' && m[r - 1][c + 1] === '.') cs.push(c);
    if (cs.length < 3) return;
    const c = cs[Math.floor(R() * cs.length)];
    m[r - 1] = set(set(m[r - 1], c, '^'), c + 1, '^');
  });
  // 몬스터: 단단한 발판(=) 위에만
  const spots = [];
  platRows.forEach(r => { for (let c = 1; c < 19; c++) if (m[r][c] === '=' && r < rows - 6) spots.push([r - 1, c]); });
  const used = new Set();
  for (let i = 0; i < count && spots.length; i++) {
    const kind = mix[Math.floor(R() * mix.length)];
    if (kind === 'bird') {
      const r = 5 + Math.floor(R() * (rows - 14)), c = 3 + Math.floor(R() * 14);
      if (m[r][c] === '.') m[r] = set(m[r], c, 'b');
      continue;
    }
    for (let t = 0; t < 30; t++) {
      const [r, c] = spots[Math.floor(R() * spots.length)];
      if ([-1, 0, 1].some(d => used.has(r + ',' + (c + d)))) continue;
      used.add(r + ',' + c); m[r] = set(m[r], c, CODE[kind]); break;
    }
  }
  return m;
}

const STORY = [
  // N 이야기 · H 고른 주인공 · D 덩이(주인공이 덩이면 같은 사람) · B 보스
  { // 구이린
    0: [['N', '등불 풍선이 내려앉은 곳은 구이린. “산과 물이 천하제일”이라는 곳이에요.'], ['D', '산봉우리가 죽순처럼 동글동글해! 여기 어딘가에 말의 조각이 떨어졌어.'], ['N', '조각 두 개가 만나면 짝꿍어휘 한 덩어리가 돼요. 다 모아서 숲에 돌려줘요!']],
    1: [['N', '코끼리가 강물에 코를 담근 모양의 바위, 상비산이에요.'], ['D', '코끼리도 “물을 마시다”라는 말을 잃어버려서 목이 마른가 봐. 서두르자!']],
    2: [['N', '리강에서는 대나무 뗏목을 타고 봉우리 사이를 천천히 지나가요.'], ['H', '저 높은 받침대에 보물상자가 있어! 구체를 밟으면 닿을까?']],
    3: [['N', '양숴의 들판에는 논과 마을 사이로 봉우리가 우뚝 서 있어요.'], ['D', '토끼가 깡총깡총! 위로도 아래로도 뛰니까 잘 보자.']],
    4: [['N', '월량산에는 산 한가운데 커다란 반달 모양 구멍이 뚫려 있어요.'], ['H', '달빛 구멍 너머로 조각이 반짝여. 미끄럼틀을 타고 내려가자!']],
    5: [['N', '해 질 녘 리강은 강물까지 주황빛으로 물들어요. 이곳 바닥엔 구멍이 있어요.'], ['D', '떨어져도 괜찮아. 하늘에서 다시 내려오거든! 똥강아지 똥만 조심해.']],
    6: [['N', '아침이 되자 봉우리 사이로 이상한 보랏빛 안개가 피어올라요.'], ['D', '콧수염이 찌릿찌릿해… 커다란 버섯이 가까이 있어!']],
    J: [['N', '덩이 점프! 아래에서 가시덩굴이 쑥쑥 자라 올라와요.'], ['D', '꼭대기 깃발까지 올라가자. 중간 문에서는 문제를 맞혀야 해!']],
    B: [['B', '크하하! 말이 뒤죽박죽이 되면 아무도 서로를 못 알아듣겠지?'], ['D', '그럼 친구도 못 사귀잖아! 졸개를 구체로 만들어서 뻥 차 주자!']]
  },
  { // 장자제
    0: [['N', '혼동버섯은 “등불왕이 시켰어…” 하고 미안해했어요. 숲의 말이 하나둘 돌아왔고, 덩이의 콧수염도 조금 자랐어요.'], ['D', '등불왕? 말을 왜 모으는 걸까. 다음은 돌기둥 숲 장자제야!']],
    1: [['N', '장자제 협곡 위에는 바닥이 훤히 보이는 유리 다리가 있어요.'], ['H', '아래 보면 안 돼… 앞만 보고 가자! 가시도치가 말려 있을 땐 탄이 튕겨.']],
    2: [['N', '천자산에 오르면 구름 위로 봉우리들이 섬처럼 떠 있어요.'], ['D', '던짐원숭이 복숭아는 둥글게 날아와. 잘 보고 피하자!']],
    3: [['N', '금편계는 맑은 시냇물이 기둥 사이를 따라 흐르는 골짜기예요.'], ['H', '불뿜이다! 입이 반짝이면 앞에 서 있지 말자.']],
    4: [['N', '기둥 사이에 하늘로 이어진 듯한 계단과 동굴이 있어요.'], ['D', '박쥐가 거꾸로 매달려 자고 있어. 밑으로 지나갈 때 살금살금…']],
    5: [['N', '천문산의 천문동은 산에 뻥 뚫린 하늘 문이에요. 999개의 계단이 이어져요.'], ['D', '난 다리가 짧아서 999계단은 힘든데… 그래도 올라가 볼게!']],
    6: [['N', '절벽 사이로 바람이 세차게 불어와요.'], ['D', '내 등불 풍선을 툭 건드리고 간 게 저 커다란 날개였어!']],
    J: [['N', '덩이 점프! 이번엔 아래에서 독초가 올라와요.'], ['H', '돌기둥을 타고 위로, 위로!']],
    B: [['B', '삐요오! 높은 말, 낮은 말, 성조는 모두 내 날개 밑에 있다!'], ['D', '성조가 없으면 말이 다 똑같이 들려! 부리가 땅에 박혔을 때가 기회야!']]
  },
  { // 주자이거우
    0: [['N', '성조새 대왕은 성조를 돌려주며 말했어요. “등불왕은 밤마다 혼자 말 연습을 하더라.”'], ['D', '혼자서…? 왠지 마음이 쓰이네. 물빛이 보석 같은 주자이거우로 가 보자.']],
    1: [['N', '오채지는 보는 곳마다 물빛이 파랑, 초록, 노랑으로 달라져요.'], ['H', '단어도둑이 조각을 훔쳐 가기 전에 얼른 줍자!']],
    2: [['N', '경해는 바람이 없으면 하늘과 산이 거울처럼 비쳐요.'], ['D', '거울 호수에 내 콧수염이 비친다. 오늘도 멋진걸!']],
    3: [['N', '진주탄에서는 물방울이 진주처럼 튀어 올라요.'], ['H', '반짝이는 물방울 사이에 말의 조각이 섞여 있어!']],
    4: [['N', '노르랑 폭포는 넓고 낮게 펼쳐진 계단 모양 폭포예요.'], ['D', '물을 마시니까 새싹이 돋을 것 같아. 난 씨앗이니까!']],
    5: [['N', '가을이 되면 주자이거우 숲은 빨강, 주황, 노랑 단풍으로 물들어요.'], ['H', '단풍 숲 높은 곳에도 보물상자가 있대!']],
    6: [['N', '장해는 주자이거우에서 가장 크고 높은 곳에 있는 호수예요.'], ['D', '동굴 천장에서 끈적끈적한 게 뚝뚝… 위를 조심해!']],
    J: [['N', '덩이 점프! 가시덩굴이 폭포를 타고 올라와요.'], ['D', '움직이는 발판을 잘 보고 뛰자. 하나, 둘, 점프!']],
    B: [['B', '느으릿느으릿… 말은 천천히 해도 되는데… 다들 나만 두고 가더라…'], ['D', '천천히 말해도 끝까지 들어 줄게! 쿵 떨어졌을 때 구체로 맞히자.']]
  },
  { // 황산
    0: [['N', '대왕달팽이가 천천히, 끝까지 이야기해 주었어요. “등불왕은… 황산 꼭대기에… 혼자 있어…”'], ['D', '드디어 마지막 산이야. 등불왕을 만나서 직접 물어보자!']],
    1: [['N', '구름이 발아래 바다처럼 펼쳐지는 황산의 운해예요.'], ['H', '구름 위를 걷는 기분이야!']],
    2: [['N', '광명정은 해돋이와 운해를 한눈에 볼 수 있는 높은 봉우리예요.'], ['D', '저기 봐, 숲 쪽 하늘이 조금 밝아졌어. 말이 돌아가고 있어!']],
    3: [['N', '서해대협곡은 깎아지른 절벽 사이로 좁은 길이 이어지는 협곡이에요.'], ['H', '몬스터가 사방에서 와! 떨어지면 하늘에서 다시 내려오니까 침착하게.']],
    4: [['N', '시신봉의 이름에는 “직접 보고서야 그 아름다움을 믿었다”는 뜻이 담겨 있어요.'], ['D', '말도 그래. 직접 말해 봐야 내 것이 되거든!']],
    5: [['N', '연화봉은 연꽃처럼 생긴 황산에서 가장 높은 봉우리예요.'], ['H', '등불 하나가 우리를 따라오고 있어…!']],
    6: [['N', '일출 정상에 오르자, 등불 하나가 깜빡깜빡 나타났다 사라졌다 해요.'], ['D', '등불왕, 거기 있지? 숨지 말고 나랑 이야기하자!']],
    J: [['N', '덩이 점프! 마지막 등반이에요. 독초가 빠르게 올라와요!'], ['D', '소나무 영객송이 꼭대기에서 손을 흔들어. 다 왔어!']],
    B: [['B', '말을 다 모으면… 누군가 나한테도 말을 걸어 줄 줄 알았다. 돌려주지 않을 테다!'], ['D', '말은 모으는 게 아니라 나누는 거야. 발판에 나타났을 때 구체를 굴리자!']]
  }
];

/* ── 난이도 곡선: 몬스터 종류가 하나씩 늘어나고(처음엔 버섯·달팽이만), 1·2월드는 적게, 3·4월드부터 어렵게 ── */
const UNLOCK = [[0, 'mush'], [0, 'snail'], [1, 'gob'], [2, 'bird'], [3, 'rabbit'], [4, 'frog'], [5, 'puppy'], [6, 'monkey'],
  [7, 'bat'], [8, 'hedge'], [10, 'dragon'], [12, 'thief'], [14, 'lantern']];
const EASY = { mush: 3, snail: 3, gob: 2 };
function monsterSet(level, count, R) {
  const pool = UNLOCK.filter(([l]) => l <= level).map(([, k]) => k);
  const fresh = UNLOCK.filter(([l]) => l === level).map(([, k]) => k);   // 이번 스테이지에 처음 나오는 몬스터는 꼭 1~2마리
  const easyBias = level < 14 ? 1 : 0;
  const bag = [];
  pool.forEach(k => { for (let i = 0; i < (easyBias ? (EASY[k] || 1) : 1); i++) bag.push(k); });
  const out = [];
  fresh.forEach(k => { out.push(k); if (count > 4) out.push(k); });
  while (out.length < count) out.push(bag[Math.floor(R() * bag.length)]);
  return out.slice(0, count);
}
const COUNTS = [[3, 4, 5, 6, 6, 7, 8], [7, 7, 8, 8, 9, 9, 10], [10, 11, 11, 12, 12, 13, 13], [12, 13, 13, 14, 14, 15, 15]];

const stages = [];
WORLDS.forEach((w, wi) => {
  for (let n = 0; n < 8; n++) {
    const id = `${wi + 1}-${n + 1}`;
    const R = rng(wi * 100 + n * 7 + 3);
    const chunks = [];
    if (n === 7) {
      const arena = BOSS_ARENA[w.boss.style || 'ground'];
      stages.push({ id, name: `${w.place} · ${w.boss.name}`, theme: w.theme, chunks, map: makeMap(arena, [], R, [], w.boss.style === 'ceil' ? 'ceilarena' : 'classic'),
        boss: w.boss, world: wi + 1, story: STORY[wi].B });
      continue;
    }
    const level = wi * 7 + n;
    const enemies = monsterSet(level, COUNTS[wi][n], R);
    const layout = LAYOUTS[(wi * 3 + n) % LAYOUTS.length];
    // 지형 다양화: 뒤로 갈수록 기능이 늘어남 (1-1·1-2는 평평한 연습 스테이지)
    const POOL = [['stairs'], ['ramp'], ['hops'], ['ramp', 'stairs'], ['ramp2', 'hops'], ['ramp', 'ramp2'], ['stairs', 'hops', 'ramp']];
    const features = level < 2 ? [] : POOL[(level - 2) % POOL.length].concat(level > 14 ? ['ramp'] : []).concat(level > 21 ? ['hops'] : []);
    const arch = w.arch[n];
    const treasure = n === 2 || n === 5;   // 월드마다 두 스테이지에 숨은 보물상자
    stages.push({ id, name: `${w.place} · ${w.names[n]}`, theme: w.theme, chunks, map: makeMap(layout, enemies, R, features, arch, treasure), world: wi + 1, story: STORY[wi][n],
      terrain: features, arch, wrap: arch === 'wrap' || undefined, treasure: treasure || undefined });
    if (n === 3) {
      // x-4 다음: 덩이 점프 등반 미션
      const CR = rng(wi * 999 + 17);
      const rows = 64 + wi * 8;
      stages.push({ id: `${wi + 1}-J`, name: `${w.place} · 덩이 점프!`, theme: w.theme, chunks: [],
        map: makeClimbMap(rows, CR, UNLOCK.filter(([l]) => l <= wi * 7 + 3).map(([, k]) => k).filter(k => k !== 'puppy' && k !== 'bat'), [8, 11, 17, 21][wi]), world: wi + 1,
        // 문제 관문: 12줄마다 (지나가면 퀴즈, 틀리면 가시가 더 빨라짐)
        climb: { time: 80 - wi * 5, hazard: wi % 2 === 0 ? 'thorn' : 'poison', speed: 12 + wi * 2, accel: 0.25 + wi * 0.04,
          gates: Array.from({ length: Math.floor((rows - 16) / 12) }, (_, k) => rows - 10 - k * 12).filter(r => r > 6) },
        story: STORY[wi].J });
    }
  }
});

const vocab = [];
stages.forEach(s => {
  if ((!s.climb && s.map.length !== 15) || s.map.some(r => r.length !== 20)) throw new Error('맵 크기 오류 ' + s.id);
});
const data = { version: 3, vocab, quiz: [], stages };
fs.writeFileSync(path.join(ROOT, 'data/game-data.json'), JSON.stringify(data, null, 1));
console.log(`스테이지 ${stages.length}개 (보스 ${stages.filter(s => s.boss).length})`);
stages.forEach(s => console.log(s.id.padEnd(4), String(s.map.join('').replace(/[^mktbfsdoprvhl]/g, '').length).padStart(2), (s.arch || '').padEnd(8), s.treasure ? 'T' : ' ', s.boss ? 'BOSS ' + s.boss.name : s.name));
