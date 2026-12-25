/* 도트 덩이 (콧수염 씨앗, 호랑이 모자 虎头帽) — 도시 탐정 런 · 덩어리 숲속의 모험이 같은 파일을 씀
   DeongiPX.stand(f) 0~1 팔 내림·올림 (20×22) · DeongiPX.balloon(f) 등불 풍선을 탄 덩이 (26×52) · DeongiPX.url(f) 그림 주소 */
(function () {
  'use strict';
  var PAL = { K: '#3a2418', R: '#dc5a4c', r: '#b23f36', G: '#f2c14e', W: '#fff8e8', w: '#dccbb0', D: '#dca267', L: '#f6cf9a', d: '#b87f48', M: '#5a3425', C: '#f59a8f', T: '#c8505a', E: '#2a1a1f' };
  var TOP = [
    '....KKK......KKK....',
    '...KRRRK....KRRRK...',
    '...KRGRRKKKKRRGRK...',
    '...KRRRKKKKKKRRRK...',
    '..KRRRRRRKKRRRRRRK..',
    '..KRWWRRKKKKRRWWRK..',
    '..KRWERRRGGRRREWRK..',
    '..KRRRRRRRRRRRRRRK..',
    '.KWWWWWWWWWWWWWWWWK.',
    '.KWWwWWWwWWwWWWwWWK.',
    '..KKKKKKKKKKKKKKKK..',
    '..KDLDDDDDDDDDDDdK..',
  ];
  var FACE = [
    '..KDLDEEDDDDEEDDdK..',
    '..KDDDEEDDDDEEDDdK..',
    '..KDCCDDDDDDDDCCdK..',
    '..KMDDMMMDDMMMDDMK..',
    '..KMMMMMMMMMMMMMMK..',
    '..KDMMMDTTTTDMMMdK..',
    '...KDDDDDTTDDDDdK...',
    '....KKDDDDDDddKK....',
    '......KKKKKKKK......',
    '.....KddK..KddK.....',
  ];
  var ARMS = [
    [[1, 15, 'K'], [1, 16, 'd'], [0, 16, 'K'], [0, 17, 'K'], [1, 17, 'K'], [18, 15, 'K'], [18, 16, 'd'], [19, 16, 'K'], [19, 17, 'K'], [18, 17, 'K']],
    [[1, 14, 'K'], [1, 13, 'd'], [0, 13, 'K'], [0, 12, 'K'], [1, 12, 'K'], [18, 14, 'K'], [18, 13, 'd'], [19, 13, 'K'], [19, 12, 'K'], [18, 12, 'K']],
  ];
  function cv(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  var memo = {};
  function stand(f) {
    f = f ? 1 : 0;
    if (memo['s' + f]) return memo['s' + f];
    var c = cv(20, 22);
    var g = c.getContext('2d');
    TOP.concat(FACE).forEach(function (row, y) {
      for (var x = 0; x < row.length; x++)
        if (PAL[row[x]]) {
          g.fillStyle = PAL[row[x]];
          g.fillRect(x, y, 1, 1);
        }
    });
    ARMS[f].forEach(function (a) {
      g.fillStyle = PAL[a[2]];
      g.fillRect(a[0], a[1], 1, 1);
    });
    return (memo['s' + f] = c);
  }
  // 붉은 등불 풍선 + 바구니
  function balloon(f) {
    f = f ? 1 : 0;
    if (memo['b' + f]) return memo['b' + f];
    var c = cv(26, 54);
    var g = c.getContext('2d');
    var R = function (x, y, w, h, col) {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
    var ws = [12, 18, 22, 24, 26, 26, 26, 26, 26, 26, 24, 22, 18, 12];
    ws.forEach(function (w, i) {
      R(13 - w / 2, 3 + i, w, 1, PAL.K);
      if (i && i < ws.length - 1) R(14 - w / 2, 3 + i, w - 2, 1, PAL.R);
    });
    [6, 13, 19].forEach(function (x) {
      R(x, 5, 1, 10, PAL.r);
    });
    R(3, 6, 2, 4, '#f08a7a');
    R(8, 1, 10, 3, PAL.K);
    R(9, 1, 8, 2, PAL.G);
    R(8, 16, 10, 3, PAL.K);
    R(9, 17, 8, 1, PAL.G);
    R(4, 18, 1, 24, PAL.K);
    R(21, 18, 1, 24, PAL.K);
    g.drawImage(stand(f), 3, 20);
    R(2, 39, 22, 11, PAL.K);
    R(3, 40, 20, 9, '#c98a4b');
    for (var y = 40; y < 49; y += 3) for (var x = 3 + ((y / 3) % 2) * 2; x < 23; x += 4) R(x, y, 2, 1, '#9a6230');
    R(2, 39, 22, 2, PAL.K);
    R(3, 39, 20, 1, PAL.G);
    return (memo['b' + f] = c);
  }
  window.DeongiPX = {
    stand: stand,
    balloon: balloon,
    url: function (f) {
      return stand(f).toDataURL();
    },
  };
})();
