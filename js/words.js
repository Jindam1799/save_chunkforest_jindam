/* HSK 3.0 짝꿍어휘: 급수 고르기 · 스테이지마다 3개씩 나눠 주기 · 모은 기록
   단어장은 data/words.js (한 줄 = [단어 번호, 짝꿍어휘, 나누는 자리, 병음, 뜻, 앞 병음, 뒤 병음]) */
(function () {
  'use strict';
  const DT = window.DT;
  const KEY = 'dentree_hsk3';
  let rec = null;
  function load() {
    if (rec) return rec;
    try { rec = JSON.parse(DT.store.get(KEY, 'null')); } catch (e) { rec = null; }
    if (!rec || typeof rec !== 'object') rec = {};
    rec.lv = rec.lv >= 1 && rec.lv <= 5 ? rec.lv : 1;
    rec.got = rec.got || {}; rec.again = rec.again || {};
    return rec;
  }
  const save = () => DT.store.set(KEY, JSON.stringify(rec));
  const list = (o, lv) => (o[lv] = Array.isArray(o[lv]) ? o[lv] : []);

  DT.Words = {
    levels: [1, 2, 3, 4, 5],
    get level() { return load().lv; },
    setLevel(lv) { load().lv = lv; save(); },
    total: (lv) => DT.HSK_WORDS[lv].rows.length,
    gotCount: (lv) => list(load().got, lv).length,
    // 짝꿍어휘를 완성함 / 퀴즈에서 틀림 / 퀴즈에서 맞힘
    got(v) { const l = list(load().got, v.lv); if (l.indexOf(v.hanzi) < 0) { l.push(v.hanzi); save(); } },
    miss(v) { const l = list(load().again, v.lv); if (l.indexOf(v.hanzi) < 0) { l.push(v.hanzi); save(); } },
    right(v) { const l = list(load().again, v.lv), i = l.indexOf(v.hanzi); if (i >= 0) { l.splice(i, 1); save(); } },

    // 이번 판의 36스테이지에 3개씩: 틀렸던 것 → 아직 안 모은 단어(번호 순서) → 나머지
    assign(run) {
      const lv = run.level = run.level || this.level, r = load(), rows = DT.HSK_WORDS[lv].rows, D = DT.DATA;
      const need = D.stages.length * 3, again = new Set(list(r.again, lv)), got = new Set(list(r.got, lv));
      const out = [], used = new Set(), words = new Set();
      const add = (x) => { if (out.length < need && !used.has(x[1])) { used.add(x[1]); words.add(x[0]); out.push(x); } };
      rows.forEach(x => again.has(x[1]) && add(x));
      rows.forEach(x => { if (!got.has(x[1]) && !words.has(x[0])) add(x); });
      rows.forEach(x => { if (!got.has(x[1])) add(x); });
      DT.shuffle(rows).forEach(add);
      const REW = ['heal', 'score', 'power'];
      D.vocab = out.map((x, i) => ({
        id: 'w' + i, lv, hanzi: x[1], pinyin: x[3], meaning: x[4], reward: REW[i % 3],
        chars: [{ h: x[1].slice(0, x[2]), p: x[5] }, { h: x[1].slice(x[2]), p: x[6] }]
      }));
      D.stages.forEach((s, i) => { s.chunks = [0, 1, 2].map(k => 'w' + (i * 3 + k)); });
      DT.prepareData(D);
      run.assigned = true;
      if (document.fonts && document.fonts.load) document.fonts.load('700 16px "Noto Sans SC"', Array.from(new Set(out.map(x => x[1]).join(''))).join('')).catch(() => {});
    }
  };

  /* ───────── 급수 고르기 ───────── */
  class LevelScene extends Phaser.Scene {
    constructor() { super('Level'); }
    create() {
      DT.setupCamera(this);
      this.add.image(0, 0, 'bg_guilin').setOrigin(0);
      DT.ambient(this, 'guilin', 1);
      this.add.rectangle(0, 0, DT.W, DT.H, 0xfff8e8, 0.35).setOrigin(0);
      DT.text(this, 160, 24, '어떤 단어를 되찾을까요?', { size: 16, color: '#ffffff', strokeThickness: 4 });
      DT.text(this, 160, 43, 'HSK 3.0 짝꿍어휘', { size: 10, color: '#ffcd75', strokeThickness: 3 });
      this.sel = DT.Words.level - 1;
      this.cards = DT.Words.levels.map((lv, i) => {
        const x = 13 + i * 60, y = 64, g = this.add.graphics();
        const n = DT.text(this, x + 27, y + 26, lv + '급', { size: 20, color: '#ffffff', strokeThickness: 3 });
        const ex = DT.HSK_WORDS[lv].rows[[2, 40, 60, 90, 120][i]][1];
        const e = DT.text(this, x + 27, y + 51, ex, { font: 'zh', size: ex.length > 4 ? 8 : 10, color: '#ffe9b8', stroke: null });
        const got = DT.Words.gotCount(lv), tot = DT.Words.total(lv);
        const c = DT.text(this, x + 27, y + 74, got + ' / ' + tot, { size: 8, color: '#ffffff', stroke: null });
        this.add.zone(x + 27, y + 46, 58, 96).setInteractive({ useHandCursor: true }).on('pointerdown', () => { if (this.sel === i) this.pick(); else { this.sel = i; DT.Audio.sfx('select'); this.refresh(); } });
        return { x, y, g, objs: [n, e, c], got: got / tot };
      });
      this.info = DT.text(this, 160, 176, '', { size: 10, color: '#ffffff', strokeThickness: 3 });
      this.dg = this.add.image(160, 224, 'dg_stand0').setOrigin(0.5, 1).setScale(1.5);
      this.time.addEvent({ delay: 420, loop: true, callback: () => { this.f = !this.f; this.dg.setTexture('dg_stand' + (this.f ? 1 : 0)); } });
      DT.text(this, 160, 232, '← → 고르기    공격(Z) 결정    점프 뒤로', { size: 8, color: '#ffffff', strokeThickness: 2 });
      this.refresh();
      this.done = false;
      DT.Audio.music(true, 'menu');
    }
    refresh() {
      this.cards.forEach((k, i) => {
        const on = i === this.sel, g = k.g, y = k.y;
        g.clear();
        g.fillStyle(0x3a2418, 1); g.fillRect(k.x + 1, y, 52, 92); g.fillRect(k.x, y + 1, 54, 90);
        g.fillStyle(on ? 0xf2c14e : 0xdccbb0, 1); g.fillRect(k.x + 2, y + 1, 50, 90); g.fillRect(k.x + 1, y + 2, 52, 88);
        g.fillStyle(on ? 0xc9362b : 0x0b4da2, 1); g.fillRect(k.x + 3, y + 3, 48, 86);
        g.fillStyle(0xffffff, 0.15); g.fillRect(k.x + 3, y + 3, 48, 4);
        g.fillStyle(0x3a2418, 0.5); g.fillRect(k.x + 7, y + 82, 40, 4);
        g.fillStyle(0xf2c14e, 1); g.fillRect(k.x + 7, y + 82, Math.ceil(40 * k.got), 4);
      });
      const lv = this.sel + 1;
      this.info.setText('HSK ' + lv + '급 짝꿍어휘 ' + DT.Words.total(lv) + '개 가운데 ' + DT.Words.gotCount(lv) + '개를 되찾았어요');
    }
    pick() {
      if (this.done) return;
      this.done = true;
      DT.Words.setLevel(this.sel + 1);
      DT.Audio.sfx('start');
      this.time.delayedCall(200, () => this.scene.start('Select'));
    }
    update() {
      DT.Input.update();
      if (this.done) return;
      const I = DT.Input, s = this.sel;
      if (I.justDown('left')) this.sel = (s + 4) % 5;
      if (I.justDown('right')) this.sel = (s + 1) % 5;
      if (s !== this.sel) { DT.Audio.sfx('select'); this.refresh(); }
      if (I.justDown('fire') || I.justDown('confirm')) this.pick();
      else if (I.justDown('jump') || I.justDown('pause')) { DT.Audio.sfx('select'); this.done = true; this.scene.start('Title'); }
    }
  }
  DT.LevelScene = LevelScene;
})();
