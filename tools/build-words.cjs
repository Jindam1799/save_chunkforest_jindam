// HSK 3.0 짝꿍어휘 → data/words.js (1~5급)
// 사용법: node tools/build-words.cjs <jindam_forest_student_hsk3.0 폴더>
// 기준 단어장: 덩어리 숲 data/hsk1~5.js. 짝꿍어휘를 [단어 | 짝꿍] 두 조각으로 나눌 수 있는 것만 씀 (합쳐서 2~5글자)
const fs = require('fs'), path = require('path');
const src = process.argv[2];
if (!src) { console.error('단어장 폴더를 알려 주세요'); process.exit(1); }
const HAN = /^[\u3400-\u9fff]+$/;
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u0307\u0309-\u036f]/g, '').normalize('NFC').replace(/[^a-zü]/g, '');
// 병음을 음절로 나누기 (띄어쓰기·' 는 경계). 글자 수와 맞지 않으면 실패
const SYL = /^(?:(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(?:iang|iong|uang|ueng|ang|eng|ing|ong|ian|iao|uai|uan|üan|ai|ei|ao|ou|an|en|in|un|ün|ia|ie|iu|ua|uo|ui|üe|ue|er|a|o|e|i|u|ü)(?:r(?![aeiouü]))?)/;
function cut(py, n) {
  const toks = py.replace(/[’']/g, ' ').trim().split(/\s+/);
  // 모든 나누기 중 글자 수가 n인 것 하나 (뒤로 돌아가며 찾기)
  const all = (word) => {
    const w = plain(word), chars = Array.from(word.normalize('NFC')), res = [];
    if (w.length !== chars.length) return null;
    const go = (i, acc) => {
      if (i === w.length) { res.push(acc); return; }
      for (let L = Math.min(6, w.length - i); L > 0; L--) {
        const m = SYL.exec(w.slice(i, i + L));
        if (m && m[0].length === L) go(i + L, acc.concat(chars.slice(i, i + L).join('')));
      }
    };
    go(0, []);
    return res;
  };
  const lists = toks.map(all);
  if (lists.some(l => !l || !l.length)) return null;
  const hits = [];
  const mix = (k, acc) => {
    if (acc.length > n || hits.length > 1) return;
    if (k === lists.length) { if (acc.length === n) hits.push(acc); return; }
    lists[k].forEach(o => mix(k + 1, acc.concat(o)));
  };
  mix(0, []);
  return hits.length ? hits[0] : null;
}
// 원본 3급 단어장의 틀린 병음 바로잡기 (예: 银行 yín xíng → yín háng)
const FIX = JSON.parse(fs.readFileSync(path.join(__dirname, 'pinyin-fix.json'), 'utf8'));
const levels = {}; let total = 0;
for (let lv = 1; lv <= 5; lv++) {
  const w = { window: {} };
  new Function('window', fs.readFileSync(path.join(src, 'data/hsk' + lv + '.js'), 'utf8'))(w.window);
  const D = w.window.HSK_DATA, rows = [], seen = new Set();
  D.forEach((d, i) => {
    const word = d.hanzi;
    if (!HAN.test(word)) return;
    const good = [];
    (d.collocations || []).forEach(c0 => {
      const c = FIX[c0.hanzi] ? Object.assign({}, c0, { pinyin: FIX[c0.hanzi] }) : c0;
      const h = c.hanzi, n = Array.from(h).length;
      if (!HAN.test(h) || n < 2 || n > 5 || h === word || seen.has(h)) return;
      const at = h.startsWith(word) ? word.length : h.endsWith(word) ? n - word.length : -1;
      if (at < 1 || at >= n || at > 3 || n - at > 3) return;
      const py = cut(c.pinyin, n);
      if (!py) return;
      good.push([h, at, c.pinyin, c.meaning, py.slice(0, at).join(''), py.slice(at).join('')]);
    });
    // 짧은 것부터 두 개까지
    good.sort((a, b) => a[0].length - b[0].length).slice(0, 2).forEach(g => { seen.add(g[0]); rows.push([i + 1].concat(g)); });
  });
  levels[lv] = { words: D.length, rows };
  const have = new Set(rows.map(r => r[0])).size;
  total += rows.length;
  console.log(`HSK ${lv}급: 단어 ${D.length}개 중 ${have}개, 짝꿍어휘 ${rows.length}개`);
}
const out = '/* HSK 3.0 짝꿍어휘 (tools/build-words.cjs 로 만듦, 직접 고치지 않기)\n   한 줄 = [단어 번호, 짝꿍어휘, 나누는 자리, 병음, 뜻, 앞 조각 병음, 뒤 조각 병음] */\nwindow.DT = window.DT || {};\nDT.HSK_WORDS = ' + JSON.stringify(levels).replace(/\],\[/g, '],\n[') + ';\n';
fs.writeFileSync(path.join(__dirname, '../data/words.js'), out);
console.log('짝꿍어휘', total, '·', Math.round(out.length / 1024), 'KB');
