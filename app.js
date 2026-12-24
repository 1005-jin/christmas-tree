'use strict';

(() => {
  const TAU = Math.PI * 2;
  const FOC = 2.6;
  const DIST = 3.1;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  const easeInOutSine = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x, 0, 1));
  const easeOutBack = (x) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const p = clamp(x, 0, 1) - 1;
    return 1 + c3 * p * p * p + c1 * p * p;
  };
  const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  function rgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(hex, a) {
    const c = rgb(hex);
    return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  }

  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d', { alpha: true });

  let W = 0;
  let H = 0;
  let DPR = 1;
  let cx = 0;
  let cy = 0;
  let U = 0;
  let portrait = false;
  let mobile = false;
  let firstLayout = true;
  let time = 0;
  let yaw = 0.35;
  let pitch = 0.085;
  let yawVel = 0;

  const state = {
    theme: 0,
    scene: 0,
    fx: 0,
    track: 0,
    menu: null,
    showCode: true,
    paused: false,
    clean: false,
    topper: 'star',
    topperPrev: null,
    topperMixStart: -10,
    autoTopper: true,
    selected: null,
    hintShown: false,
    to: '',
    msg: ''
  };

  const TL = {
    giftIn: 0.45,
    giftOpen: 2.0,
    giftGone: 2.75,
    rainStart: 2.0,
    rainEnd: 4.9,
    gatherStart: 3.1,
    gatherPeak: 6.1,
    formFlash: 6.35,
    formDone: 7.05,
    ribbonStart: 7.1,
    ribbonEnd: 9.25,
    ornStart: 7.4,
    ornStep: 0.12,
    starAt: 9.2,
    reindeerAt: 9.4,
    titleAt: 9.6,
    toAt: 10.4,
    wishStart: 10.8,
    wishStep: 0.42,
    heartAt: 14.1
  };

  const THEMES = [
    { name: '冰蓝', frost: [[210, 90, 94], [213, 100, 86], [268, 95, 86], [322, 100, 88]], ribbon: '#e6f5ff', ribbonGlow: '#8fd8ff', ring: '#7fdcff', nebula: 0, dot: '#e8f3ff' },
    { name: '天青', frost: [[198, 88, 94], [200, 96, 86], [222, 96, 86], [322, 96, 89]], ribbon: '#e4f6ff', ribbonGlow: '#8ed2ff', ring: '#8ed2ff', nebula: 0, dot: '#a8dcff' },
    { name: '薄荷', frost: [[150, 72, 94], [152, 82, 86], [185, 86, 84], [300, 82, 88]], ribbon: '#e8fff0', ribbonGlow: '#9ff2c2', ring: '#9ff2c2', nebula: 2, dot: '#b3f5ce' },
    { name: '极光', frost: [[165, 82, 94], [170, 92, 84], [200, 96, 84], [280, 92, 88]], ribbon: '#e2fff7', ribbonGlow: '#7ff5d8', ring: '#7ff5d8', nebula: 2, dot: '#a6f7e0' },
    { name: '樱粉', frost: [[330, 82, 95], [325, 96, 88], [300, 92, 88], [345, 100, 86]], ribbon: '#ffe4f3', ribbonGlow: '#ff9fd6', ring: '#ff9fd6', nebula: 3, dot: '#ffb6da' },
    { name: '丁香', frost: [[270, 82, 94], [268, 94, 85], [288, 94, 82], [322, 100, 88]], ribbon: '#f0e6ff', ribbonGlow: '#c79eff', ring: '#c79eff', nebula: 1, dot: '#d9c2ff' },
    { name: '紫夜', frost: [[265, 82, 93], [262, 96, 83], [285, 96, 80], [322, 100, 87]], ribbon: '#eadfff', ribbonGlow: '#b58cff', ring: '#b08cff', nebula: 1, dot: '#c3a4ff' },
    { name: '蜜桃', frost: [[26, 86, 94], [22, 96, 86], [350, 92, 88], [315, 92, 90]], ribbon: '#fff0e6', ribbonGlow: '#ffbd94', ring: '#ffbd94', nebula: 3, dot: '#ffc5a3' },
    { name: '落日', frost: [[42, 92, 94], [40, 96, 84], [355, 86, 86], [300, 92, 90]], ribbon: '#fff6e2', ribbonGlow: '#ffd98a', ring: '#ffd98a', nebula: 3, dot: '#ffd98a' }
  ];

  const SCENES = [
    { name: '星河夜', pal: ['#7c3aed', '#a855f7', '#ec4899', '#4f46e5', '#c084fc'], wash: [116, 66, 224], aurora: false, dense: 1 },
    { name: '紫雾', pal: ['#6d28d9', '#8b5cf6', '#a855f7', '#7e22ce', '#d946ef'], wash: [126, 60, 230], aurora: false, dense: 1.45 },
    { name: '极光', pal: ['#10b981', '#22d3ee', '#34d399', '#3b82f6', '#a7f3d0'], wash: [24, 150, 140], aurora: true, dense: 1.15 },
    { name: '玫瑰星云', pal: ['#db2777', '#f472b6', '#a855f7', '#f43f5e', '#fb7185'], wash: [190, 48, 120], aurora: false, dense: 1.1 }
  ];

  const FX_NAMES = ['梦幻', '明亮', '柔和'];
  const FX_MUL = [1, 1.32, 0.72];

  const TOPPERS = [
    ['heart', '♡ 爱心'],
    ['star', '★ 圣诞星'],
    ['snow', '❄ 雪花'],
    ['moon', '☾ 星月'],
    ['crown', '♛ 星冠']
  ];
  const TOPPER_IDS = TOPPERS.map((t) => t[0]);

  const BTNS = [
    ['replay', '重播'],
    ['pause', '暂停'],
    ['music', '音乐'],
    ['tracks', '曲目'],
    ['code', '代码'],
    ['topper', '顶饰'],
    ['scene', '场景'],
    ['fx', '灯效'],
    ['album', '相册(12)'],
    ['share', '分享'],
    ['clean', '纯净']
  ];

  const DEFAULT_WISH = [
    '把冬夜的星光，',
    '折成一棵幻梦的树。',
    '愿你的心愿慢慢实现，',
    '愿你的日子温暖明亮。',
    '圣诞快乐，往后都快乐。'
  ];

  const ALBUM = [
    ['🦆', '圣诞小鸭', 'linear-gradient(160deg,#fff7d6,#ffe0a3)'],
    ['🎅', '圣诞老人', 'linear-gradient(160deg,#ffe3e3,#ffc1c1)'],
    ['⛄', '雪人朋友', 'linear-gradient(160deg,#e8f6ff,#b9dcff)'],
    ['🦌', '飞驰小鹿', 'linear-gradient(160deg,#fff0e0,#ffd4b0)'],
    ['🎄', '梦幻圣诞树', 'linear-gradient(160deg,#e4fff0,#b2f0cf)'],
    ['🎁', '星光礼物', 'linear-gradient(160deg,#ffe6f6,#ffbfe4)'],
    ['🔔', '铃儿响叮当', 'linear-gradient(160deg,#fff6dd,#ffe19a)'],
    ['⭐', '圣诞星', 'linear-gradient(160deg,#fffbe0,#ffe58a)'],
    ['❄️', '初雪', 'linear-gradient(160deg,#eaf7ff,#c2e6ff)'],
    ['🍪', '姜饼时光', 'linear-gradient(160deg,#ffeedd,#f7cfa8)'],
    ['🕯️', '暖暖烛光', 'linear-gradient(160deg,#fff3e0,#ffd9a8)'],
    ['🧦', '圣诞袜', 'linear-gradient(160deg,#ffe9ef,#ffb9cd)']
  ];

  const CODE = [
    { tokens: [['cm', '# Christmas Eve']], type: [0.15, 0.75], active: 0.15 },
    { tokens: [['var', 'tree'], ['op', ' = '], ['fn', 'Pine'], ['op', '('], ['var', 'color'], ['op', '='], ['op', '['], ['str', '"ice"'], ['op', ','], ['str', '"violet"'], ['op', ','], ['str', '"pink"'], ['op', ']'], ['op', ')']], type: [0.9, 1.75], active: 0.9 },
    { tokens: [], type: null, active: null },
    { tokens: [['var', 'light'], ['op', ' = '], ['fn', 'gift'], ['op', '.'], ['fn', 'open'], ['op', '()']], type: [1.95, 2.4], active: 1.95 },
    { tokens: [['kw', 'await '], ['var', 'light'], ['op', '.'], ['fn', 'spiral'], ['op', '()']], type: [2.55, 3.05], active: 2.55 },
    { tokens: [['var', 'dust'], ['op', ' = '], ['var', 'light'], ['op', '.'], ['fn', 'scatter'], ['op', '()']], type: [3.25, 3.75], active: 3.25 },
    { tokens: [['kw', 'await '], ['var', 'dust'], ['op', '.'], ['fn', 'gather'], ['op', '()']], type: [3.95, 4.5], active: 3.95 },
    { tokens: [], type: null, active: null },
    { tokens: [['var', 'tree'], ['op', '.'], ['fn', 'form_from'], ['op', '('], ['var', 'dust'], ['op', ')']], type: [5.85, 6.4], active: 5.85 },
    { tokens: [], type: null, active: null },
    { tokens: [['kw', 'await '], ['var', 'tree'], ['op', '.'], ['fn', 'wrap'], ['op', '('], ['var', 'ribbon'], ['op', ')']], type: [7.05, 7.75], active: 7.05 },
    { tokens: [['var', 'tree'], ['op', '.'], ['fn', 'top'], ['op', ' = '], ['dyn', '@TOP@'], ['op', '('], ['var', 'dust'], ['op', ')']], type: [8.85, 9.45], active: 8.85 },
    { tokens: [['fn', 'write'], ['op', '('], ['str', '"Merry Christmas"'], ['op', ')']], type: [9.8, 10.55], active: 9.8 }
  ];

  const TRACKS = (() => {
    const N = { G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, Bb5: 932.33, C6: 1046.5, D6: 1174.66 };
    const jingle = [
      [N.E5, 1], [N.E5, 1], [N.E5, 2], [N.E5, 1], [N.E5, 1], [N.E5, 2],
      [N.E5, 1], [N.G5, 1], [N.C5, 1], [N.D5, 1], [N.E5, 4],
      [N.F5, 1], [N.F5, 1], [N.F5, 1], [N.F5, 1], [N.F5, 1], [N.E5, 1], [N.E5, 1], [N.E5, 1],
      [N.E5, 1], [N.D5, 1], [N.D5, 1], [N.E5, 1], [N.D5, 2], [N.G5, 2],
      [N.E5, 1], [N.E5, 1], [N.E5, 2], [N.E5, 1], [N.E5, 1], [N.E5, 2],
      [N.E5, 1], [N.G5, 1], [N.C5, 1], [N.D5, 1], [N.E5, 4],
      [N.F5, 1], [N.F5, 1], [N.F5, 1], [N.F5, 1], [N.F5, 1], [N.E5, 1], [N.E5, 1], [N.E5, 1],
      [N.E5, 1], [N.D5, 1], [N.D5, 1], [N.E5, 1], [N.G5, 1], [N.C5, 3], [N.C5, 2]
    ];
    const silent = [
      [N.G4, 1.5], [N.A4, 0.5], [N.G4, 1], [N.E5, 3],
      [N.G4, 1.5], [N.A4, 0.5], [N.G4, 1], [N.E5, 3],
      [N.D5, 2], [N.D5, 1.5], [N.B4, 0.5], [N.C5, 2], [N.C5, 1.5], [N.G4, 0.5],
      [N.A4, 2], [N.A4, 1.5], [N.C5, 0.5], [N.B4, 2], [N.G4, 1.5], [N.A4, 0.5], [N.G4, 2],
      [N.D5, 2], [N.D5, 1.5], [N.B4, 0.5], [N.C5, 2], [N.C5, 1.5], [N.G4, 0.5],
      [N.A4, 2], [N.A4, 1.5], [N.C5, 0.5], [N.B4, 2], [N.G4, 1.5], [N.A4, 0.5], [N.G4, 2]
    ];
    const wish = [
      [N.C5, 1], [N.C5, 1], [N.D5, 1], [N.C5, 1], [N.F5, 1], [N.E5, 1.5], [N.C5, 0.5],
      [N.C5, 1], [N.C5, 1], [N.D5, 1], [N.C5, 1], [N.G5, 1], [N.F5, 1.5], [N.C5, 0.5],
      [N.C5, 1], [N.C5, 1], [N.C6, 1], [N.A5, 1], [N.F5, 1], [N.E5, 1], [N.D5, 1],
      [N.Bb5, 1], [N.Bb5, 1], [N.A5, 1], [N.F5, 1], [N.G5, 1], [N.F5, 2.5]
    ];
    return [
      { name: '星光序曲', beat: 0.4, notes: jingle, oct: 1 },
      { name: '冬夜心愿', beat: 0.5, notes: silent, oct: 1 },
      { name: '暖冬来信', beat: 0.37, notes: wish, oct: 1 }
    ];
  })();

  function radialSprite(size, stops) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [o, col] of stops) grd.addColorStop(o, col);
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function makeSparkle(centerRgb, edgeRgb, glowRgb) {
    const S = 64;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    g.translate(S / 2, S / 2);
    const R = S * 0.48;
    const r = R * 0.16;
    g.globalCompositeOperation = 'lighter';
    const halo = g.createRadialGradient(0, 0, 0, 0, 0, R);
    halo.addColorStop(0, `rgba(${glowRgb},0.55)`);
    halo.addColorStop(0.45, `rgba(${glowRgb},0.16)`);
    halo.addColorStop(1, `rgba(${glowRgb},0)`);
    g.fillStyle = halo;
    g.beginPath();
    g.arc(0, 0, R, 0, TAU);
    g.fill();
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const rr = i % 2 ? r : R * 0.92;
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const x = Math.cos(a) * rr;
      const y = Math.sin(a) * rr;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    const grd = g.createRadialGradient(0, 0, 0, 0, 0, R);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.22, `rgba(${centerRgb},0.98)`);
    grd.addColorStop(0.62, `rgba(${edgeRgb},0.75)`);
    grd.addColorStop(1, `rgba(${edgeRgb},0)`);
    g.fillStyle = grd;
    g.fill();
    return c;
  }

  function starPath(g, x, y, spikes, outer, inner, rot) {
    g.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const rr = i % 2 === 0 ? outer : inner;
      const a = rot + (i * Math.PI) / spikes;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
  }

  const sparkWhite = makeSparkle('255,255,255', '255,200,245', '255,170,235');
  const sparkPink = makeSparkle('255,235,250', '255,140,220', '255,110,210');
  const sparkViolet = makeSparkle('240,230,255', '180,140,255', '160,110,255');
  const sparkGold = makeSparkle('255,246,220', '255,200,110', '255,190,90');
  const sparkCyan = makeSparkle('235,252,255', '140,225,255', '120,210,255');

  const glowWhite = radialSprite(128, [
    [0, 'rgba(255,255,255,0.95)'],
    [0.25, 'rgba(255,235,250,0.5)'],
    [0.6, 'rgba(210,170,255,0.14)'],
    [1, 'rgba(180,140,255,0)']
  ]);

  const dustSprites = [
    radialSprite(64, [
      [0, 'rgba(255,238,255,0.95)'],
      [0.25, 'hsla(276,95%,82%,0.85)'],
      [0.55, 'hsla(270,90%,68%,0.35)'],
      [1, 'hsla(270,90%,60%,0)']
    ]),
    radialSprite(64, [
      [0, 'rgba(255,240,252,0.95)'],
      [0.25, 'hsla(326,100%,85%,0.85)'],
      [0.55, 'hsla(320,95%,74%,0.35)'],
      [1, 'hsla(320,95%,66%,0)']
    ])
  ];

  const snowSprite = radialSprite(48, [
    [0, 'rgba(255,255,255,1)'],
    [0.32, 'rgba(235,246,255,0.8)'],
    [0.65, 'rgba(205,228,255,0.22)'],
    [1, 'rgba(190,220,255,0)']
  ]);

  const flakeSprite = (() => {
    const S = 64;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    g.translate(S / 2, S / 2);
    const halo = g.createRadialGradient(0, 0, 0, 0, 0, 28);
    halo.addColorStop(0, 'rgba(220,240,255,0.36)');
    halo.addColorStop(1, 'rgba(220,240,255,0)');
    g.fillStyle = halo;
    g.beginPath();
    g.arc(0, 0, 28, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(242,249,255,0.95)';
    g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate((i * Math.PI) / 3);
      g.lineWidth = 1.7;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -24);
      g.stroke();
      g.lineWidth = 1.25;
      for (const d of [10, 16, 21]) {
        const l = 7 - d * 0.16;
        g.beginPath();
        g.moveTo(0, -d);
        g.lineTo(l, -d - l * 0.85);
        g.moveTo(0, -d);
        g.lineTo(-l, -d - l * 0.85);
        g.stroke();
      }
      g.restore();
    }
    return c;
  })();

  function makeStreak(center, edge) {
    const Wd = 28;
    const Ht = 180;
    const c = document.createElement('canvas');
    c.width = Wd;
    c.height = Ht;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, Ht);
    grd.addColorStop(0, `rgba(${edge},0)`);
    grd.addColorStop(0.55, `rgba(${edge},0.32)`);
    grd.addColorStop(0.92, `rgba(${center},0.95)`);
    grd.addColorStop(1, `rgba(${center},0)`);
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(Wd / 2 - 1, 0);
    g.lineTo(Wd / 2 + 1, 0);
    g.lineTo(Wd / 2 + 5, Ht * 0.94);
    g.lineTo(Wd / 2 - 5, Ht * 0.94);
    g.closePath();
    g.fill();
    const rg = g.createRadialGradient(Wd / 2, Ht * 0.93, 0, Wd / 2, Ht * 0.93, 13);
    rg.addColorStop(0, 'rgba(255,255,255,1)');
    rg.addColorStop(0.35, `rgba(${center},0.82)`);
    rg.addColorStop(1, `rgba(${edge},0)`);
    g.fillStyle = rg;
    g.beginPath();
    g.arc(Wd / 2, Ht * 0.93, 13, 0, TAU);
    g.fill();
    return c;
  }

  const streakWhite = makeStreak('255,255,255', '195,165,255');
  const streakViolet = makeStreak('240,225,255', '160,120,255');

  const frostCache = new Map();
  function getFrost(idx) {
    if (!frostCache.has(idx)) {
      frostCache.set(
        idx,
        THEMES[idx].frost.map(([h, s, l]) =>
          radialSprite(64, [
            [0, `hsla(${h},${s}%,97%,1)`],
            [0.22, `hsla(${h},${s}%,${Math.min(93, l + 7)}%,0.95)`],
            [0.5, `hsla(${h},${s}%,${Math.max(55, l - 8)}%,0.34)`],
            [1, `hsla(${h},${s}%,${Math.max(50, l - 14)}%,0)`]
          ])
        )
      );
    }
    return frostCache.get(idx);
  }

  const ribbonGlowCache = new Map();
  function getRibbonGlow(idx) {
    if (!ribbonGlowCache.has(idx)) {
      const hex = THEMES[idx].ribbonGlow;
      ribbonGlowCache.set(
        idx,
        radialSprite(128, [
          [0, 'rgba(255,255,255,0.95)'],
          [0.22, rgba(hex, 0.75)],
          [0.55, rgba(hex, 0.22)],
          [1, rgba(hex, 0)]
        ])
      );
    }
    return ribbonGlowCache.get(idx);
  }

  const ORNAMENT_EMOJI = ['😊', '😄', '😘', '🥰', '😉', '🥳', '😋', '🤗', '😇', '😌', '😍', '🥹', '😆', '😜'];
  const ORNAMENT_PICKER = ['😊', '😄', '😘', '🥰', '😉', '🥳', '😋', '🤗', '😇', '😌', '😍', '🥹', '😆', '😜', '🤩', '🥶', '🎅', '⛄', '🦌', '⭐', '❄️', '🎁', '🔔', '🍭'];
  const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';

  function drawOrbBase(g, S) {
    const R = S * 0.4;
    const grd = g.createRadialGradient(S * 0.4, S * 0.32, R * 0.08, S * 0.5, S * 0.52, R * 1.2);
    grd.addColorStop(0, '#fff7dc');
    grd.addColorStop(0.4, '#ffd77a');
    grd.addColorStop(0.74, '#eaa640');
    grd.addColorStop(1, '#85500f');
    g.beginPath();
    g.arc(S / 2, S / 2, R, 0, TAU);
    g.fillStyle = grd;
    g.fill();
    g.lineWidth = 1.6;
    g.strokeStyle = 'rgba(255,240,204,0.6)';
    g.stroke();
  }

  function drawOrbGloss(g, S) {
    const R = S * 0.4;
    const hl = g.createRadialGradient(S * 0.33, S * 0.26, 0, S * 0.33, S * 0.26, R * 0.5);
    hl.addColorStop(0, 'rgba(255,255,255,0.6)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl;
    g.beginPath();
    g.arc(S * 0.35, S * 0.28, R * 0.44, 0, TAU);
    g.fill();
  }

  function makeOrnamentSprite(emo) {
    const S = 96;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    drawOrbBase(g, S);
    drawOrbGloss(g, S);
    g.font = `${Math.round(S * 0.5)}px ${EMOJI_FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(emo, S / 2, S * 0.54);
    return c;
  }

  function makePhotoOrnamentSprite(img) {
    const S = 96;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    drawOrbBase(g, S);
    const R = S * 0.37;
    g.save();
    g.beginPath();
    g.arc(S / 2, S / 2, R, 0, TAU);
    g.clip();
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const side = Math.min(iw, ih);
    const sx = (iw - side) / 2;
    const sy = (ih - side) / 2;
    g.drawImage(img, sx, sy, side, side, S / 2 - R, S / 2 - R, R * 2, R * 2);
    g.restore();
    g.lineWidth = 2.2;
    g.strokeStyle = 'rgba(255,240,204,0.85)';
    g.beginPath();
    g.arc(S / 2, S / 2, R, 0, TAU);
    g.stroke();
    drawOrbGloss(g, S);
    return c;
  }

  const ornSpriteCache = new Map();
  function getOrnSprite(emoji) {
    if (!ornSpriteCache.has(emoji)) ornSpriteCache.set(emoji, makeOrnamentSprite(emoji));
    return ornSpriteCache.get(emoji);
  }

  function makeNebula(scene) {
    const cw = 1024;
    const ch = 512;
    const c = document.createElement('canvas');
    c.width = cw;
    c.height = ch;
    const g = c.getContext('2d');
    const pal = scene.pal.map(rgb);
    g.globalCompositeOperation = 'lighter';
    const count = Math.round(92 * scene.dense);
    for (let i = 0; i < count; i++) {
      const t = Math.random();
      let bx;
      let by;
      if (scene.aurora) {
        bx = 50 + t * 930 + rand(-60, 60);
        by = 420 - Math.sin(t * Math.PI) * 170 + rand(-60, 60);
      } else {
        bx = 40 + t * 950 + rand(-70, 70);
        by = 470 - t * 370 + rand(-85, 85) + Math.sin(t * 7.5 + i) * 24;
      }
      const r = rand(45, scene.aurora ? 150 : 190);
      const col = pick(pal);
      const grd = g.createRadialGradient(bx, by, 0, bx, by, r);
      grd.addColorStop(0, `rgba(${col[0]},${col[1]},${col[2]},${rand(0.05, 0.14)})`);
      grd.addColorStop(0.45, `rgba(${col[0]},${col[1]},${col[2]},${rand(0.02, 0.06)})`);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grd;
      g.fillRect(bx - r, by - r, r * 2, r * 2);
    }
    for (let i = 0; i < 30; i++) {
      const t = Math.random();
      let x0;
      let y0;
      if (scene.aurora) {
        x0 = 40 + t * 900;
        y0 = 440 - Math.sin(t * Math.PI) * 190 + rand(-40, 40);
      } else {
        x0 = 40 + t * 900;
        y0 = 470 - t * 360 + rand(-75, 75);
      }
      const col = pick(pal);
      const len = rand(60, 190);
      const grd = g.createLinearGradient(x0, y0, x0 + len, y0 - len * rand(0.2, 0.55));
      grd.addColorStop(0, 'rgba(0,0,0,0)');
      grd.addColorStop(0.5, `rgba(${Math.min(255, col[0] + 70)},${Math.min(255, col[1] + 70)},${Math.min(255, col[2] + 70)},${rand(0.08, 0.2)})`);
      grd.addColorStop(1, 'rgba(0,0,0,0)');
      g.strokeStyle = grd;
      g.lineWidth = rand(1, 4);
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo(x0 + len * 0.5, y0 - rand(10, 45), x0 + len, y0 - len * rand(0.25, 0.5));
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 16; i++) {
      const t = Math.random();
      const bx = 70 + t * 880 + rand(-40, 40);
      const by = (scene.aurora ? 430 - Math.sin(t * Math.PI) * 150 : 465 - t * 350) + rand(-35, 35);
      const r = rand(35, 110);
      const grd = g.createRadialGradient(bx, by, 0, bx, by, r);
      grd.addColorStop(0, `rgba(4,2,12,${rand(0.12, 0.3)})`);
      grd.addColorStop(1, 'rgba(4,2,12,0)');
      g.fillStyle = grd;
      g.fillRect(bx - r, by - r, r * 2, r * 2);
    }
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 380; i++) {
      const t = Math.random();
      const bx = 30 + t * 960 + rand(-60, 60);
      const by = (scene.aurora ? 400 - Math.sin(t * Math.PI) * 160 : 465 - t * 360) + rand(-90, 90);
      const a = rand(0.15, 0.75);
      g.fillStyle = `rgba(235,230,255,${a})`;
      g.beginPath();
      g.arc(bx, by, rand(0.5, 1.5), 0, TAU);
      g.fill();
    }
    return c;
  }

  const nebulaSprites = SCENES.map(makeNebula);

  let branches = [];
  let particles = [];
  let swirl = [];
  let ornaments = [];
  let ribbon = [];
  let rain = [];
  let stars = [];
  let snow = [];
  let sparks = [];
  let shoot = [];
  let shootTimer = 3.5;

  const silR = (y) => 0.345 * Math.pow(clamp(1 - y, 0.015, 1), 1.08);

  function buildTree() {
    branches = [];
    particles = [];
    swirl = [];
    ornaments = [];
    ribbon = [];
    const tiers = 12;
    const density = mobile ? 0.64 : 1;
    const particleMul = mobile ? 0.95 : 1;
    const addParticle = (r, a, y, opts) => {
      const tw = Math.random() < 0.5;
      particles.push({
        r,
        a,
        y,
        c: opts.c,
        size: rand(0.018, 0.04) * (opts.sizeMul || 1),
        alpha: rand(0.36, 0.78) * (opts.alphaMul || 1),
        ph: rand(0, TAU),
        spd: rand(0.8, 2.8),
        tw: tw ? rand(0.18, 0.5) : 0,
        ex: rand(0.05, 0.4),
        ey: rand(-0.22, 0.32),
        sw: rand(1.2, 4.2) * (Math.random() < 0.5 ? 1 : -1),
        dl: rand(0, 0.2),
        d: Math.random() < 0.72 ? 0 : 1
      });
    };
    for (let i = 0; i < tiers; i++) {
      const k = (i + 1) / tiers;
      const yTop = 0.94 - i * 0.0715;
      const R = 0.028 + 0.332 * Math.pow(k, 1.18);
      const nB = Math.max(5, Math.round((6 + 20 * Math.pow(k, 1.05)) * density));
      const droop = 0.085 + R * 0.3;
      const offset = i * 1.7 + rand(0, 0.3);
      for (let b = 0; b < nB; b++) {
        const a0 = offset + (b * TAU) / nB + rand(-0.06, 0.06);
        const L = R * rand(0.86, 1.07);
        const lenF = rand(0.92, 1.06);
        const cIdx = Math.random() < 0.68 ? 0 : Math.random() < 0.62 ? 1 : Math.random() < 0.62 ? 2 : 3;
        const pts = [];
        const nPts = 5;
        for (let p = 0; p <= nPts; p++) {
          const s = p / nPts;
          const rr = 0.012 + s * L;
          const yy = yTop - droop * Math.pow(s, 1.45) * lenF + rand(-0.004, 0.004);
          pts.push(rr, a0 + rand(-0.015, 0.015), yy);
        }
        branches.push({ pts, c: cIdx, alpha: rand(0.12, 0.26), main: true });
        const twigCount = k < 0.25 ? 1 : 2;
        for (let w = 0; w < twigCount; w++) {
          const s0 = rand(0.28, 0.62);
          const side = (w === 0 ? 1 : -1) * rand(0.35, 0.62);
          const aT = a0 + side;
          const r0 = 0.012 + s0 * L;
          const y0 = yTop - droop * Math.pow(s0, 1.45) * lenF;
          const L2 = L * rand(0.34, 0.52);
          const tpts = [];
          for (let p = 0; p <= 4; p++) {
            const s = p / 4;
            const rr = r0 + s * L2;
            const yy = y0 - droop * Math.pow(s, 1.4) * (L2 / Math.max(0.05, L)) * 1.6 + rand(-0.004, 0.004);
            tpts.push(rr, aT + rand(-0.02, 0.02), yy);
          }
          branches.push({ pts: tpts, c: cIdx, alpha: rand(0.07, 0.16), main: false });
          const nTw = Math.max(1, Math.round(4 * particleMul));
          for (let j = 0; j < nTw; j++) {
            const s = Math.random();
            const rr = r0 + s * L2 + rand(-0.008, 0.008);
            const yy = y0 - droop * Math.pow(s, 1.4) * (L2 / Math.max(0.05, L)) * 1.6 + rand(-0.012, 0.012);
            addParticle(rr, aT + rand(-0.04, 0.04), yy, { c: cIdx, alphaMul: 0.5 + 0.4 * s });
          }
        }
        const per = Math.max(2, Math.round((8 + 8 * k) * particleMul));
        for (let j = 0; j < per; j++) {
          const s = Math.pow(Math.random(), 0.85);
          const rr = 0.012 + s * L + rand(-0.009, 0.009);
          const yy = yTop - droop * Math.pow(clamp(s, 0, 1), 1.45) * lenF + rand(-0.012, 0.012);
          addParticle(rr, a0 + rand(-0.045, 0.045), yy, { c: cIdx, alphaMul: 0.55 + 0.45 * Math.min(1, s * 2.4) });
        }
      }
    }
    const motes = mobile ? 70 : 120;
    for (let i = 0; i < motes; i++) {
      const y = rand(0.02, 0.95);
      const r = Math.max(0.02, silR(y) * rand(0.78, 1.16));
      addParticle(r, rand(0, TAU), y, { c: Math.random() < 0.6 ? 0 : pick([1, 2, 3]), alphaMul: 0.7, sizeMul: 0.85 });
    }

    const swirlN = mobile ? 60 : 95;
    for (let i = 0; i < swirlN; i++) {
      swirl.push({
        r: rand(0.12, 0.42),
        a: rand(0, TAU),
        y: rand(0.08, 0.95),
        spd: rand(0.5, 1.4) * (Math.random() < 0.5 ? 1 : -1),
        ph: rand(0, TAU),
        size: rand(0.03, 0.065),
        d: Math.random() < 0.65 ? 0 : 1
      });
    }

    const ornCount = mobile ? 11 : 14;
    for (let i = 0; i < ornCount; i++) {
      const y = 0.18 + (i / (ornCount - 1)) * 0.6 + rand(-0.025, 0.025);
      const a = i * 2.39996 + rand(-0.25, 0.25);
      const emo = ORNAMENT_EMOJI[i % ORNAMENT_EMOJI.length];
      ornaments.push({
        r: Math.max(0.03, silR(y) * rand(0.86, 1.0) + 0.018),
        a,
        y,
        emoji: emo,
        spr: getOrnSprite(emo),
        zoom: 1,
        size: rand(0.058, 0.076),
        appear: TL.ornStart + i * TL.ornStep,
        ph: rand(0, TAU)
      });
    }

    const ribN = 240;
    for (let i = 0; i <= ribN; i++) {
      const u = i / ribN;
      const y = 0.02 + u * 0.87;
      ribbon.push({
        r: silR(y) * 0.99 + 0.016,
        a: 1.05 + u * 4.15 * TAU,
        y
      });
    }
  }

  function buildAmbient() {
    stars = [];
    const starCount = mobile ? 90 : 150;
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random() * 0.92,
        r: rand(0.5, 1.7),
        ph: rand(0, TAU),
        spd: rand(0.4, 1.7),
        alpha: rand(0.2, 0.8),
        big: Math.random() < 0.07
      });
    }
    snow = [];
    const scl = clamp(Math.min(W, H) / 480, 0.85, 1.7);
    const hScl = clamp(H / 844, 0.7, 1.6);
    const flakeCount = Math.round(clamp((W * H) / 6800, 55, mobile ? 130 : 190));
    for (let i = 0; i < flakeCount; i++) {
      const depth = Math.random();
      snow.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: (0.8 + depth * 2.2) * scl,
        alpha: 0.22 + depth * 0.52,
        vy: (14 + depth * 42) * hScl,
        vx: -5 - depth * 14,
        drift: rand(4, 18),
        sw: rand(0.4, 1.1),
        tw: rand(0.8, 2.4),
        ph: rand(0, TAU),
        flake: Math.random() < 0.09
      });
    }
    rain = [];
    const rainN = mobile ? 175 : 250;
    for (let i = 0; i < rainN; i++) {
      rain.push({
        x: Math.random(),
        delay: rand(0, 1.35),
        speed: rand(640, 1080),
        len: rand(0.55, 1.15),
        size: rand(0.75, 1.4),
        spr: Math.random() < 0.28 ? streakViolet : streakWhite,
        alpha: rand(0.45, 0.95),
        ph: rand(0, TAU)
      });
    }
  }

  const codePanel = document.getElementById('codePanel');
  const codeLinesEl = document.getElementById('codeLines');
  const reindeerWrap = document.getElementById('reindeerWrap');
  const titleWrap = document.getElementById('titleWrap');
  const toLine = document.getElementById('toLine');
  const wishEl = document.getElementById('wish');
  const dock = document.getElementById('dock');
  const dockRow = document.getElementById('dockRow');
  const chipsEl = document.getElementById('chips');
  const swatchesEl = document.getElementById('swatches');
  const dockButtonsEl = document.getElementById('dockButtons');
  const nextSceneBtn = document.getElementById('nextSceneBtn');
  const cleanExit = document.getElementById('cleanExit');
  const wishSheet = document.getElementById('wishSheet');
  const toInput = document.getElementById('toInput');
  const msgInput = document.getElementById('msgInput');
  const cancelWish = document.getElementById('cancelWish');
  const saveWish = document.getElementById('saveWish');
  const albumModal = document.getElementById('albumModal');
  const albumGrid = document.getElementById('albumGrid');
  const albumFocus = document.getElementById('albumFocus');
  const albumFocusEmo = document.getElementById('albumFocusEmo');
  const albumFocusCap = document.getElementById('albumFocusCap');
  const albumBack = document.getElementById('albumBack');
  const albumClose = document.getElementById('albumClose');
  const toastEl = document.getElementById('toast');
  const itemPanel = document.getElementById('itemPanel');
  const ipPreview = document.getElementById('ipPreview');
  const ipTitle = document.getElementById('ipTitle');
  const ipSub = document.getElementById('ipSub');
  const ipBody = document.getElementById('ipBody');
  const ipClose = document.getElementById('ipClose');

  let codeEls = [];
  let wishEls = [];
  let swatchEls = [];
  const btnEls = {};
  let reindeerBox = { x: 0, y: 0, w: 0, h: 0 };
  const domState = { title: false, reindeer: false, to: false, wishShown: [] };
  const fired = { open: false, star: false };
  let toastTimer = null;
  let ornHits = [];
  let topperHit = { x: 0, y: 0, r: 0 };
  let selAnchor = null;
  let topperZoom = 1;

  let booted = false;

  function DocumentReady() {
    if (booted) return;
    booted = true;
    buildCodeDom();
    buildDock();
    buildAlbum();
    initWishFromUrl();
    renderWish();
    resize();
    buildTree();
    updateButtons();
    window.addEventListener('resize', () => {
      resize();
    });
    window.addEventListener('orientationchange', () => {
      setTimeout(resize, 220);
    });
    document.addEventListener('pointerdown', onFirstGesture, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!albumModal.hidden) closeAlbum();
        else if (!wishSheet.hidden) wishSheet.hidden = true;
        else if (state.selected) deselectItem();
        else if (state.clean) toggleClean();
      }
    });
    nextSceneBtn.addEventListener('click', () => setScene((state.scene + 1) % SCENES.length));
    cleanExit.addEventListener('click', toggleClean);
    ipClose.addEventListener('click', deselectItem);
    toLine.addEventListener('click', openWishSheet);
    wishEl.addEventListener('click', openWishSheet);
    cancelWish.addEventListener('click', () => {
      wishSheet.hidden = true;
    });
    saveWish.addEventListener('click', saveWishHandler);
    albumClose.addEventListener('click', closeAlbum);
    albumBack.addEventListener('click', () => {
      albumFocus.hidden = true;
      albumGrid.hidden = false;
    });
    albumModal.addEventListener('click', (e) => {
      if (e.target === albumModal) closeAlbum();
    });
    bindCanvas();
    attemptAutoplay();
    requestAnimationFrame(frame);
  }

  function buildCodeDom() {
    codeLinesEl.innerHTML = '';
    codeEls = CODE.map(() => {
      const li = document.createElement('li');
      codeLinesEl.appendChild(li);
      return li;
    });
  }

  function buildDock() {
    swatchesEl.innerHTML = '';
    swatchEls = THEMES.map((th, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'swatch';
      b.style.setProperty('--sw', th.dot);
      b.setAttribute('aria-label', th.name + '主题');
      b.title = th.name;
      b.addEventListener('click', () => applyTheme(i));
      swatchesEl.appendChild(b);
      return b;
    });
    dockButtonsEl.innerHTML = '';
    for (const [act, label] of BTNS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dock-btn';
      b.textContent = label;
      b.dataset.act = act;
      b.addEventListener('click', () => onDock(act));
      dockButtonsEl.appendChild(b);
      btnEls[act] = b;
    }
  }

  function buildChips() {
    chipsEl.innerHTML = '';
    chipsEl.classList.toggle('empty', !state.menu);
    if (!state.menu) return;
    let items = [];
    if (state.menu === 'tracks') {
      items = TRACKS.map((tr, i) => ({ label: tr.name, on: i === state.track, act: () => selectTrack(i) }));
    } else if (state.menu === 'topper') {
      items = TOPPERS.map(([id, label]) => ({ label, on: state.topper === id, act: () => setTopper(id) }));
    } else if (state.menu === 'scene') {
      items = SCENES.map((sc, i) => ({ label: sc.name, on: i === state.scene, act: () => setScene(i) }));
    } else if (state.menu === 'fx') {
      items = FX_NAMES.map((nm, i) => ({ label: nm, on: i === state.fx, act: () => setFx(i) }));
    }
    for (const it of items) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (it.on ? ' on' : '');
      b.textContent = it.label;
      b.addEventListener('click', it.act);
      chipsEl.appendChild(b);
    }
  }

  function buildAlbum() {
    albumGrid.innerHTML = '';
    for (const [emo, cap, bg] of ALBUM) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'album-card';
      b.style.setProperty('--bg', bg);
      const e = document.createElement('span');
      e.className = 'emo';
      e.textContent = emo;
      const t = document.createElement('span');
      t.className = 'cap';
      t.textContent = cap;
      b.appendChild(e);
      b.appendChild(t);
      b.addEventListener('click', () => {
        albumGrid.hidden = true;
        albumFocus.hidden = false;
        albumFocusEmo.textContent = emo;
        albumFocusCap.textContent = cap;
      });
      albumGrid.appendChild(b);
    }
  }

  function initWishFromUrl() {
    try {
      const params = new URLSearchParams(location.search);
      if (params.get('to')) state.to = params.get('to').trim().slice(0, 20);
      if (params.get('msg')) state.msg = params.get('msg').trim().slice(0, 170);
    } catch (err) {}
  }

  function renderWish() {
    toLine.textContent = 'TO: ' + (state.to || '特别的你');
    const lines = state.msg
      ? state.msg.split(/\n+/).map((s) => s.trim()).filter(Boolean).slice(0, 5)
      : DEFAULT_WISH;
    wishEl.innerHTML = '';
    wishEls = lines.map((line) => {
      const p = document.createElement('p');
      p.textContent = line;
      wishEl.appendChild(p);
      return p;
    });
    domState.wishShown = lines.map(() => false);
  }

  function openWishSheet() {
    if (!reindeerWrap.classList.contains('show') && time < TL.titleAt) return;
    deselectItem();
    toInput.value = state.to;
    msgInput.value = state.msg;
    wishSheet.hidden = false;
  }

  const TOP_SYMBOL = { heart: '♡', star: '★', snow: '❄', moon: '☾', crown: '♛' };

  function pickTarget(x, y) {
    if (time < TL.starAt || state.clean) return null;
    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < ornHits.length; i++) {
      const h = ornHits[i];
      if (!h) continue;
      const d = Math.hypot(x - h.x, y - h.y);
      if (d <= h.r + 10 && d < bestD) {
        bestD = d;
        best = { type: 'orn', index: i };
      }
    }
    if (best) return best;
    if (topperHit.r > 0) {
      const d = Math.hypot(x - topperHit.x, y - topperHit.y);
      if (d <= topperHit.r + 10) return { type: 'topper' };
    }
    return null;
  }

  function selectOrnament(index, fallbackX, fallbackY) {
    if (!ornaments[index]) return;
    state.selected = { type: 'orn', index };
    const h = ornHits[index];
    selAnchor = { x: h ? h.x : fallbackX, y: h ? h.y : fallbackY, r: h ? h.r : 26 };
    buildOrnPanel(index);
    positionItemPanel();
  }

  function selectTopper(fallbackX, fallbackY) {
    state.selected = { type: 'topper' };
    const tp = topperScreen();
    selAnchor = { x: tp.x || fallbackX, y: tp.y || fallbackY, r: Math.max(34, U * 0.1) };
    buildTopperPanel();
    positionItemPanel();
  }

  function deselectItem() {
    if (!state.selected && itemPanel.hidden) return;
    state.selected = null;
    selAnchor = null;
    itemPanel.hidden = true;
  }

  function setPreviewSprite(spr) {
    ipPreview.innerHTML = '';
    const cv = document.createElement('canvas');
    cv.width = 112;
    cv.height = 112;
    const g = cv.getContext('2d');
    g.drawImage(spr, 0, 0, 112, 112);
    ipPreview.appendChild(cv);
  }

  function buildOrnPanel(index) {
    const o = ornaments[index];
    itemPanel.hidden = false;
    ipTitle.textContent = '彩球';
    ipSub.textContent = '换一个表情，或上传照片';
    setPreviewSprite(o.spr);
    ipBody.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'emoji-grid';
    for (const emo of ORNAMENT_PICKER) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'emoji-btn' + (o.emoji === emo ? ' on' : '');
      b.textContent = emo;
      b.setAttribute('aria-label', '表情 ' + emo);
      b.addEventListener('click', () => {
        if (!state.selected || state.selected.type !== 'orn') return;
        const cur = ornaments[state.selected.index];
        cur.emoji = emo;
        cur.spr = getOrnSprite(emo);
        setPreviewSprite(cur.spr);
        grid.querySelectorAll('.emoji-btn').forEach((el) => el.classList.toggle('on', el.textContent === emo));
        const h = ornHits[state.selected.index];
        if (h) spawnSparks(h.x, h.y, 12, 0.7, [sparkWhite, sparkPink, sparkGold]);
        positionItemPanel();
      });
      grid.appendChild(b);
    }
    ipBody.appendChild(grid);
    const actions = document.createElement('div');
    actions.className = 'ip-actions';
    const upload = document.createElement('label');
    upload.className = 'ip-upload';
    upload.textContent = '上传照片';
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.addEventListener('change', () => {
      const file = input.files && input.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          if (!state.selected || state.selected.type !== 'orn') return;
          const cur = ornaments[state.selected.index];
          cur.emoji = '';
          cur.spr = makePhotoOrnamentSprite(img);
          setPreviewSprite(cur.spr);
          ipBody.querySelectorAll('.emoji-btn').forEach((el) => el.classList.remove('on'));
          const h = ornHits[state.selected.index];
          if (h) spawnSparks(h.x, h.y, 16, 0.8, [sparkWhite, sparkPink, sparkGold]);
          toast('已换成你的照片');
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
    upload.appendChild(input);
    const done = document.createElement('button');
    done.type = 'button';
    done.className = 'pill primary ip-done';
    done.textContent = '完成';
    done.addEventListener('click', deselectItem);
    actions.appendChild(upload);
    actions.appendChild(done);
    ipBody.appendChild(actions);
  }

  function buildTopperPanel() {
    itemPanel.hidden = false;
    ipTitle.textContent = '顶饰';
    ipSub.textContent = '选择树顶的装饰';
    ipPreview.innerHTML = `<span class="ip-top-sym">${TOP_SYMBOL[state.topper] || '★'}</span>`;
    ipBody.innerHTML = '';
    const row = document.createElement('div');
    row.className = 'topper-opts';
    for (const [id, label] of TOPPERS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'topper-opt' + (state.topper === id ? ' on' : '');
      const parts = label.split(' ');
      const sym = document.createElement('span');
      sym.className = 'to-sym';
      sym.textContent = parts[0];
      const nm = document.createElement('span');
      nm.className = 'to-nm';
      nm.textContent = parts.slice(1).join(' ') || id;
      b.appendChild(sym);
      b.appendChild(nm);
      b.addEventListener('click', () => {
        setTopper(id);
        refreshTopperPanel();
        positionItemPanel();
      });
      row.appendChild(b);
    }
    ipBody.appendChild(row);
    const actions = document.createElement('div');
    actions.className = 'ip-actions';
    const done = document.createElement('button');
    done.type = 'button';
    done.className = 'pill primary ip-done';
    done.textContent = '完成';
    done.addEventListener('click', deselectItem);
    actions.appendChild(done);
    ipBody.appendChild(actions);
  }

  function refreshTopperPanel() {
    if (!state.selected || state.selected.type !== 'topper') return;
    ipPreview.innerHTML = `<span class="ip-top-sym">${TOP_SYMBOL[state.topper] || '★'}</span>`;
    ipBody.querySelectorAll('.topper-opt').forEach((el, i) => el.classList.toggle('on', TOPPERS[i][0] === state.topper));
  }

  function positionItemPanel() {
    if (itemPanel.hidden || !selAnchor) return;
    const pw = itemPanel.offsetWidth;
    const ph = itemPanel.offsetHeight;
    if (!pw || !ph) return;
    const dockTop = dockRow.getBoundingClientRect().top;
    const limit = (portrait ? dockTop : H) - 10;
    const gap = state.selected && state.selected.type === 'orn' ? 4.35 : 1.95;
    const left = clamp(selAnchor.x - pw / 2, 8, Math.max(8, W - pw - 8));
    let top = selAnchor.y + selAnchor.r * gap + 12;
    if (top + ph > limit) top = selAnchor.y - selAnchor.r * gap - ph - 12;
    if (top < 8) top = Math.max(8, limit - ph);
    itemPanel.style.left = left + 'px';
    itemPanel.style.top = top + 'px';
  }

  function saveWishHandler() {
    state.to = toInput.value.trim().slice(0, 20);
    state.msg = msgInput.value.trim().slice(0, 170);
    renderWish();
    syncUrl();
    wishSheet.hidden = true;
    resize();
    applyDomTimeline(time);
    toast('专属祝福已生成');
  }

  function shareUrl() {
    const base = location.href.split('#')[0].split('?')[0];
    const q = new URLSearchParams();
    if (state.to) q.set('to', state.to);
    if (state.msg) q.set('msg', state.msg);
    const qs = q.toString();
    return qs ? `${base}?${qs}` : base;
  }

  function syncUrl() {
    try {
      history.replaceState(null, '', shareUrl());
    } catch (err) {}
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (err) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      ta.setSelectionRange(0, text.length);
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (err) {
      return false;
    }
  }

  function toast(text, ms) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms || 2200);
  }

  function applyCodeVisibility() {
    codePanel.classList.toggle('hidden', !state.showCode);
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    portrait = H > W;
    mobile = Math.min(W, H) < 620 || ((window.matchMedia && window.matchMedia('(pointer: coarse)').matches) && Math.min(W, H) < 900);
    document.body.classList.toggle('portrait', portrait);
    document.body.classList.toggle('landscape', !portrait);
    if (firstLayout) {
      state.showCode = !portrait;
      state.menu = portrait ? null : 'tracks';
      firstLayout = false;
      buildChips();
    }
    applyCodeVisibility();
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!portrait) {
      U = H * (H < 560 ? 0.8 : 0.92);
      cx = W * (W >= 1024 ? 0.485 : 0.5);
      cy = H * (H < 560 ? 0.49 : 0.52);
    } else {
      cx = W / 2;
      const tw = titleWrap.getBoundingClientRect();
      const topRes = Math.max(200, tw.bottom + 8);
      const rowRect = dockRow.getBoundingClientRect();
      const bottomRes = H - rowRect.top + 10;
      const avail = Math.max(140, H - topRes - bottomRes);
      U = Math.min(W * 1.02, avail / 1.14);
      cy = topRes + (avail - U * 1.09) / 2 + U * 0.51;
    }
    buildAmbient();
    cacheReindeer();
    if (state.selected) positionItemPanel();
  }

  function cacheReindeer() {
    const r = reindeerWrap.getBoundingClientRect();
    const shown = reindeerWrap.classList.contains('show');
    const left = r.left - (shown ? 0 : 26);
    reindeerBox = {
      x: left + r.width * 0.55,
      y: r.top + r.height * 0.42,
      w: r.width,
      h: r.height
    };
  }

  function applyTheme(i) {
    state.theme = i;
    swatchEls.forEach((el, k) => el.classList.toggle('on', k === i));
  }

  function setScene(i) {
    state.scene = ((i % SCENES.length) + SCENES.length) % SCENES.length;
    buildChips();
  }

  function setFx(i) {
    state.fx = i;
    buildChips();
  }

  function setTopper(id, silent) {
    if (!TOPPER_IDS.includes(id)) return;
    if (state.topper !== id) {
      state.topperPrev = state.topper;
      state.topperMixStart = time;
      state.topper = id;
      if (!silent) {
        const tp = topperScreen();
        burstAt(tp.x, tp.y, 26, 0.9, [sparkWhite, sparkPink, sparkViolet]);
      }
    }
    if (!silent) state.autoTopper = false;
    buildChips();
    if (state.selected && state.selected.type === 'topper') refreshTopperPanel();
  }

  function selectTrack(i) {
    state.track = i;
    Music.setTrack(i);
    if (!Music.active || Music.held) {
      userMuted = false;
      if (Music.start()) {
        state.paused = false;
      }
    }
    buildChips();
    updateButtons();
    toast('♪ ' + TRACKS[i].name);
  }

  let userMuted = false;

  function toggleClean() {
    state.clean = !state.clean;
    if (state.clean) deselectItem();
    document.body.classList.toggle('clean', state.clean);
    cleanExit.hidden = !state.clean;
    updateButtons();
  }

  function replay() {
    time = 0;
    state.paused = false;
    deselectItem();
    state.clean = false;
    document.body.classList.remove('clean');
    cleanExit.hidden = true;
    Music.resume();
    state.topper = 'star';
    state.topperPrev = null;
    state.topperMixStart = -10;
    state.autoTopper = true;
    fired.open = false;
    fired.star = false;
    sparks.length = 0;
    shoot.length = 0;
    shootTimer = 3.5;
    yaw = 0.35;
    pitch = 0.085;
    yawVel = 0;
    domState.title = false;
    domState.reindeer = false;
    domState.to = false;
    domState.wishShown = wishEls.map(() => false);
    titleWrap.classList.remove('show-title');
    toLine.classList.remove('show');
    reindeerWrap.classList.remove('show');
    wishEls.forEach((p) => p.classList.remove('show'));
    codeEls.forEach((li) => {
      li._key = null;
    });
    cacheReindeer();
    buildChips();
    updateButtons();
  }

  function onDock(act) {
    if (act === 'replay') {
      replay();
      return;
    }
    if (act === 'pause') {
      state.paused = !state.paused;
      if (state.paused) Music.suspend();
      else Music.resume();
      updateButtons();
      return;
    }
    if (act === 'music') {
      if (Music.active) {
        userMuted = true;
        Music.stop();
        toast('音乐已关闭');
      } else {
        userMuted = false;
        if (Music.start()) {
          state.paused = false;
          Music.resume();
        } else {
          toast('当前浏览器不支持播放音乐');
        }
      }
      updateButtons();
      return;
    }
    if (act === 'code') {
      state.showCode = !state.showCode;
      applyCodeVisibility();
      updateButtons();
      return;
    }
    if (act === 'album') {
      openAlbum();
      return;
    }
    if (act === 'share') {
      shareWish();
      return;
    }
    if (act === 'clean') {
      toggleClean();
      return;
    }
    state.menu = state.menu === act ? null : act;
    buildChips();
    updateButtons();
  }

  async function shareWish() {
    const url = shareUrl();
    const ok = await copyText(url);
    if (ok) {
      toast('链接已复制，发给 TA 吧');
    } else {
      toast('复制失败，请手动复制链接');
      window.prompt('复制下面的链接分享给朋友：', url);
    }
  }

  function openAlbum() {
    deselectItem();
    albumGrid.hidden = false;
    albumFocus.hidden = true;
    albumModal.hidden = false;
  }

  function closeAlbum() {
    albumModal.hidden = true;
    albumFocus.hidden = true;
    albumGrid.hidden = false;
  }

  function updateButtons() {
    if (!btnEls.pause) return;
    swatchEls.forEach((el, i) => el.classList.toggle('on', i === state.theme));
    btnEls.pause.classList.toggle('on', state.paused);
    btnEls.music.classList.toggle('on', Music.active);
    btnEls.code.classList.toggle('on', state.showCode);
    btnEls.tracks.classList.toggle('on', state.menu === 'tracks');
    btnEls.topper.classList.toggle('on', state.menu === 'topper');
    btnEls.scene.classList.toggle('on', state.menu === 'scene');
    btnEls.fx.classList.toggle('on', state.menu === 'fx');
    btnEls.clean.classList.toggle('on', state.clean);
  }

  function fxGlow() {
    return FX_MUL[state.fx] || 1;
  }

  const Music = (() => {
    let ac = null;
    let bus = null;
    let send = null;
    let playing = false;
    let held = false;
    let timer = null;
    let step = 0;
    let nextT = 0;
    let track = 0;

    function ensure() {
      if (ac) {
        if (ac.state === 'suspended') ac.resume().catch(() => {});
        return true;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        ac = new AC();
      } catch (err) {
        ac = null;
        return false;
      }
      bus = ac.createGain();
      bus.gain.value = 0;
      bus.connect(ac.destination);
      const delay = ac.createDelay(1.2);
      delay.delayTime.value = 0.27;
      const fb = ac.createGain();
      fb.gain.value = 0.26;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2700;
      delay.connect(lp);
      lp.connect(fb);
      fb.connect(delay);
      lp.connect(bus);
      send = ac.createGain();
      send.gain.value = 0.36;
      send.connect(delay);
      return true;
    }

    function bell(freq, when, dur, vol) {
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(vol, when + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      g.connect(bus);
      if (send) g.connect(send);
      const o = ac.createOscillator();
      o.type = 'sine';
      o.frequency.value = freq;
      o.connect(g);
      o.start(when);
      o.stop(when + dur + 0.05);
      const o2 = ac.createOscillator();
      o2.type = 'sine';
      o2.frequency.value = freq * 2.005;
      const g2 = ac.createGain();
      g2.gain.value = 0.22;
      o2.connect(g2);
      g2.connect(g);
      o2.start(when);
      o2.stop(when + dur + 0.05);
    }

    function tick() {
      if (!playing || held || !ac) return;
      const tr = TRACKS[track];
      if (nextT < ac.currentTime - 0.25) nextT = ac.currentTime + 0.05;
      while (nextT < ac.currentTime + 0.6) {
        const [f, beats] = tr.notes[step];
        const dur = Math.max(0.55, beats * tr.beat * 1.9);
        bell(f, nextT, dur, beats >= 2 ? 0.15 : 0.12);
        bell(f / 2, nextT, dur * 1.1, beats >= 2 ? 0.065 : 0.05);
        nextT += beats * tr.beat;
        step = (step + 1) % tr.notes.length;
        if (step === 0) nextT += 1.1;
      }
    }

    function rampUp() {
      if (!ac || !bus) return;
      bus.gain.cancelScheduledValues(ac.currentTime);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), ac.currentTime);
      bus.gain.linearRampToValueAtTime(0.9, ac.currentTime + 0.5);
    }

    function rampDown() {
      if (!ac || !bus) return;
      bus.gain.cancelScheduledValues(ac.currentTime);
      bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), ac.currentTime);
      bus.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 0.25);
    }

    function start() {
      if (!ensure()) return false;
      if (playing) {
        if (held) resume();
        return true;
      }
      playing = true;
      held = false;
      step = 0;
      nextT = ac.currentTime + 0.08;
      rampUp();
      tick();
      if (timer) clearInterval(timer);
      timer = setInterval(tick, 120);
      return true;
    }

    function stop() {
      if (!playing) return;
      playing = false;
      held = false;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      rampDown();
    }

    function suspend() {
      if (!playing || held) return;
      held = true;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      rampDown();
    }

    function resume() {
      if (!playing || !held) {
        if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
        return;
      }
      held = false;
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
      nextT = ac.currentTime + 0.06;
      rampUp();
      tick();
      if (timer) clearInterval(timer);
      timer = setInterval(tick, 120);
    }

    function unlock() {
      if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    }

    function setTrack(i) {
      track = ((i % TRACKS.length) + TRACKS.length) % TRACKS.length;
      if (playing && !held && ac) {
        step = 0;
        nextT = ac.currentTime + 0.06;
      }
    }

    function chime() {
      if (!playing || held || !ac) return;
      const freqs = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
      const f = pick(freqs);
      bell(f, ac.currentTime + 0.01, 0.9, 0.05);
    }

    return {
      start,
      stop,
      suspend,
      resume,
      unlock,
      setTrack,
      chime,
      get active() {
        return playing;
      },
      get held() {
        return held;
      },
      get index() {
        return track;
      }
    };
  })();

  function onFirstGesture(e) {
    if (e.target && e.target.closest && e.target.closest('[data-act="music"]')) return;
    if (!Music.active && !userMuted && !Music.held) {
      if (Music.start()) updateButtons();
    } else {
      Music.unlock();
    }
  }

  function attemptAutoplay() {
    if (Music.start()) {
      updateButtons();
    }
  }

  function topperScreen() {
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const wy = 1.035 - 0.5;
    const y2 = wy * cosP;
    const z2 = wy * sinP;
    const s = FOC / (DIST - z2);
    return { x: cx, y: cy - y2 * s * U, s, z: z2, cosP, sinP };
  }

  function treeForm(t) {
    if (t <= TL.gatherStart) return 0;
    if (t < TL.gatherPeak) {
      return 0.86 * easeInOutSine((t - TL.gatherStart) / (TL.gatherPeak - TL.gatherStart));
    }
    if (t < TL.formDone) {
      return 0.86 + 0.14 * easeOutCubic((t - TL.gatherPeak) / (TL.formDone - TL.gatherPeak));
    }
    return 1;
  }

  function drawSprite(spr, x, y, size, alpha) {
    if (alpha <= 0.004) return;
    const h = size * 0.5;
    if (x + h < 0 || x - h > W || y + h < 0 || y - h > H) return;
    ctx.globalAlpha = alpha > 1 ? 1 : alpha;
    ctx.drawImage(spr, x - h, y - h, size, size);
  }

  function spawnSparks(x, y, n, power, sprites) {
    if (sparks.length > 520) return;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * TAU;
      const spd = Math.pow(Math.random(), 0.6) * 190 * power + 18;
      const life = rand(0.55, 1.35);
      sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 22,
        life,
        maxLife: life,
        size: rand(10, 26) * (0.7 + power * 0.5) * clamp(U / 620, 0.75, 1.4),
        spr: pick(sprites),
        grav: rand(24, 70),
        drag: rand(1.2, 2.2)
      });
    }
  }

  function burstAt(x, y, n, power, sprites) {
    spawnSparks(x, y, n, power, sprites);
  }

  function updateSparks(dt) {
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life -= dt;
      if (p.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      const dr = Math.exp(-dt * p.drag);
      p.vx *= dr;
      p.vy = p.vy * dr + p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function drawSparks() {
    ctx.globalCompositeOperation = 'lighter';
    for (const p of sparks) {
      const k = p.life / p.maxLife;
      drawSprite(p.spr, p.x, p.y, p.size * (0.5 + 0.5 * k), Math.pow(k, 1.3));
    }
    ctx.globalAlpha = 1;
  }

  function updateSnow(dt) {
    for (const f of snow) {
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(time * f.sw + f.ph) * f.drift) * dt;
      if (f.y > H + 16) {
        f.y = -14;
        f.x = Math.random() * W;
      }
      if (f.x < -16) f.x += W + 32;
      else if (f.x > W + 16) f.x -= W + 32;
    }
  }

  function drawSnow() {
    ctx.globalCompositeOperation = 'lighter';
    for (const f of snow) {
      const tw = 0.75 + 0.25 * Math.sin(time * f.tw + f.ph);
      if (f.flake) {
        const sz = f.r * 11 * (0.85 + 0.15 * tw);
        ctx.globalAlpha = f.alpha * 0.9;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.ph + time * 0.25 * f.sw);
        ctx.drawImage(flakeSprite, -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      } else {
        drawSprite(snowSprite, f.x, f.y, f.r * 4.8 * tw, f.alpha * tw);
      }
    }
    ctx.globalAlpha = 1;
  }

  function updateShooting(dt) {
    shootTimer -= dt;
    if (shootTimer <= 0 && time > TL.formDone && shoot.length < 2) {
      shootTimer = rand(3.4, 7);
      const dir = Math.random() < 0.5 ? 1 : -1;
      const x0 = dir > 0 ? rand(W * 0.05, W * 0.55) : rand(W * 0.45, W * 0.95);
      const y0 = rand(H * 0.04, H * 0.26);
      const life = rand(0.7, 1.15);
      shoot.push({
        x: x0,
        y: y0,
        vx: dir * rand(420, 620) * (W / 1400 + 0.45),
        vy: rand(140, 230) * (W / 1400 + 0.45),
        life,
        maxLife: life,
        len: rand(90, 170) * clamp(U / 600, 0.7, 1.5)
      });
    }
    for (let i = shoot.length - 1; i >= 0; i--) {
      const s = shoot[i];
      s.life -= dt;
      if (s.life <= 0) {
        shoot.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
  }

  function drawShooting() {
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const s of shoot) {
      const k = s.life / s.maxLife;
      const a = Math.sin(clamp(k, 0, 1) * Math.PI) * 0.9;
      const mag = Math.hypot(s.vx, s.vy);
      const tx = s.x - (s.vx / mag) * s.len;
      const ty = s.y - (s.vy / mag) * s.len;
      const grd = ctx.createLinearGradient(s.x, s.y, tx, ty);
      grd.addColorStop(0, `rgba(255,255,255,${a})`);
      grd.addColorStop(0.3, `rgba(255,200,245,${a * 0.5})`);
      grd.addColorStop(1, 'rgba(190,150,255,0)');
      ctx.strokeStyle = grd;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      drawSprite(sparkWhite, s.x, s.y, 26 * clamp(U / 600, 0.7, 1.5), a);
    }
    ctx.globalAlpha = 1;
  }

  function drawBackground(t) {
    const fade = easeOutCubic(clamp(t / 1.2, 0, 1));
    const spr = nebulaSprites[state.scene];
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = fade * 0.95;
    const dw = W * 1.3;
    const dh = H * 1.15;
    ctx.drawImage(spr, -W * 0.15 + Math.sin(t * 0.05) * W * 0.015, -H * 0.07 + Math.cos(t * 0.04) * H * 0.012, dw, dh);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'lighter';
    const wash = SCENES[state.scene].wash;
    const g1 = ctx.createRadialGradient(W * 0.1, H * 0.92, 0, W * 0.1, H * 0.92, Math.max(W, H) * 0.58);
    g1.addColorStop(0, `rgba(${wash[0]},${wash[1]},${wash[2]},${0.2 * fade})`);
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);
    const g2 = ctx.createRadialGradient(W * 0.86, H * 0.16, 0, W * 0.86, H * 0.16, Math.max(W, H) * 0.46);
    g2.addColorStop(0, `rgba(255,120,220,${0.09 * fade})`);
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);
  }

  function drawStars(t) {
    const fade = easeOutCubic(clamp(t / 0.9, 0, 1));
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#dfe6ff';
    for (const s of stars) {
      const a = s.alpha * (0.55 + 0.45 * Math.sin(t * s.spd + s.ph)) * fade;
      if (a <= 0.02) continue;
      const x = s.x * W;
      const y = s.y * H;
      ctx.globalAlpha = a;
      if (s.big) {
        drawSprite(sparkWhite, x, y, s.r * 14, a);
      } else {
        ctx.beginPath();
        ctx.arc(x, y, s.r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawGround(t, cosP, sinP) {
    const aIn = easeOutCubic(clamp((t - TL.gatherStart) / 2.6, 0, 1));
    if (aIn <= 0.01) return;
    const s = FOC / (DIST + 0.5 * sinP);
    const gy = cy + 0.5 * cosP * s * U;
    const rx = U * s * 0.335 * 1.72;
    const ry = rx * 0.26;
    const th = THEMES[state.theme];
    const pulse = 0.8 + 0.2 * Math.sin(t * 1.1);
    ctx.save();
    ctx.translate(cx, gy);
    ctx.scale(1, ry / rx);
    ctx.globalCompositeOperation = 'lighter';
    const grd = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    grd.addColorStop(0, rgba(th.ring, 0.26 * pulse * aIn));
    grd.addColorStop(0.45, rgba(th.ring, 0.12 * pulse * aIn));
    grd.addColorStop(1, rgba(th.ring, 0));
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(cx, gy);
    ctx.scale(1, ry / rx);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (const [wdt, al] of [[10, 0.09], [3.6, 0.26], [1.2, 0.66]]) {
      ctx.strokeStyle = rgba(th.ring, al * aIn * pulse);
      ctx.lineWidth = wdt;
      ctx.beginPath();
      ctx.arc(0, 0, rx * 0.66, 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawGift(t) {
    if (t < TL.giftIn || t > TL.giftOpen + 0.72) return;
    const appear = clamp((t - TL.giftIn) / 0.72, 0, 1);
    const open = easeOutCubic(clamp((t - TL.giftOpen) / 0.6, 0, 1));
    const alpha = easeOutCubic(appear) * (1 - open);
    if (alpha <= 0.012) return;
    const gx = cx;
    const gy = cy - U * 0.02 + Math.sin(t * 1.7) * U * 0.01;
    const b = U * 0.17 * (0.78 + 0.22 * easeOutCubic(appear)) * (1 + open * 0.22);
    const pop = 1 + 0.04 * Math.sin(t * 2.3);

    ctx.globalCompositeOperation = 'lighter';
    drawSprite(glowWhite, gx, gy - b * 0.1, b * 6.2, 0.55 * alpha);
    const rayN = 9;
    for (let i = 0; i < rayN; i++) {
      const u = (i / (rayN - 1)) * 2 - 1;
      const ang = u * 0.62 + Math.sin(t * 1.3 + i * 1.7) * 0.035;
      const len = b * (2.1 + 0.7 * Math.sin(t * 1.9 + i * 2.1));
      const spread = 0.075 + 0.045 * Math.abs(u);
      const x0 = gx + u * b * 0.22;
      const y0 = gy - b * 0.42;
      const x1 = x0 + Math.sin(ang) * len;
      const y1 = y0 - Math.cos(ang) * len;
      const px = Math.cos(ang) * len * spread;
      const py = Math.sin(ang) * len * spread;
      const grd = ctx.createLinearGradient(x0, y0, x1, y1);
      grd.addColorStop(0, `rgba(255,235,252,${(0.26 + 0.12 * u) * alpha})`);
      grd.addColorStop(0.55, `rgba(230,190,255,${0.12 * alpha})`);
      grd.addColorStop(1, 'rgba(200,160,255,0)');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.moveTo(x0 - px * 0.35, y0 - py * 0.35);
      ctx.lineTo(x0 + px * 0.35, y0 + py * 0.35);
      ctx.lineTo(x1 + px, y1 + py);
      ctx.lineTo(x1 - px, y1 - py);
      ctx.closePath();
      ctx.fill();
    }

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = alpha;
    ctx.translate(gx, gy);
    const w = b * 0.86 * pop;
    const h = b * 0.78 * pop;
    const dx = b * 0.3 * pop;
    const dy = -b * 0.24 * pop;
    const x0 = -w / 2;
    const y0 = -h * 0.28;

    const sideGrd = ctx.createLinearGradient(x0 + w, y0, x0 + w + dx, y0 + dy + h);
    sideGrd.addColorStop(0, 'rgba(214,176,255,0.92)');
    sideGrd.addColorStop(1, 'rgba(150,108,230,0.9)');
    ctx.fillStyle = sideGrd;
    ctx.beginPath();
    ctx.moveTo(x0 + w, y0);
    ctx.lineTo(x0 + w + dx, y0 + dy);
    ctx.lineTo(x0 + w + dx, y0 + dy + h);
    ctx.lineTo(x0 + w, y0 + h);
    ctx.closePath();
    ctx.fill();

    const frontGrd = ctx.createLinearGradient(x0, y0, x0 + w, y0 + h);
    frontGrd.addColorStop(0, 'rgba(255,240,253,0.96)');
    frontGrd.addColorStop(0.55, 'rgba(255,214,246,0.9)');
    frontGrd.addColorStop(1, 'rgba(206,168,255,0.92)');
    ctx.fillStyle = frontGrd;
    ctx.fillRect(x0, y0, w, h);

    const topGrd = ctx.createLinearGradient(x0, y0 + dy, x0 + w + dx, y0);
    topGrd.addColorStop(0, 'rgba(255,248,255,0.98)');
    topGrd.addColorStop(1, 'rgba(255,222,247,0.94)');
    ctx.fillStyle = topGrd;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + dx, y0 + dy);
    ctx.lineTo(x0 + w + dx, y0 + dy);
    ctx.lineTo(x0 + w, y0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = 'rgba(255,158,216,0.9)';
    ctx.fillRect(-w * 0.085, y0, w * 0.17, h);
    ctx.fillRect(x0, y0 + h * 0.4, w, h * 0.13);
    ctx.beginPath();
    ctx.moveTo(-w * 0.085, y0);
    ctx.lineTo(-w * 0.085 + dx, y0 + dy);
    ctx.lineTo(w * 0.085 + dx, y0 + dy);
    ctx.lineTo(w * 0.085, y0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x0 + h * 0.06, y0 + h * 0.4 - h * 0.13);
    ctx.lineTo(x0 + dx + h * 0.06, y0 + dy + h * 0.4 - h * 0.13);
    ctx.lineTo(x0 + dx + h * 0.06, y0 + dy + h * 0.4);
    ctx.lineTo(x0 + h * 0.06, y0 + h * 0.4);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(x0, y0, w, h);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + dx, y0 + dy);
    ctx.lineTo(x0 + w + dx, y0 + dy);
    ctx.lineTo(x0 + w, y0);
    ctx.stroke();

    ctx.translate(0, y0 - open * b * 0.55);
    ctx.rotate(-open * 0.3);
    ctx.globalAlpha = alpha * (1 - open * 0.8);
    const lidW = w * 1.08;
    const lidH = h * 0.22;
    const lidGrd = ctx.createLinearGradient(-lidW / 2, 0, lidW / 2, 0);
    lidGrd.addColorStop(0, 'rgba(255,246,255,0.98)');
    lidGrd.addColorStop(1, 'rgba(255,214,246,0.95)');
    ctx.fillStyle = lidGrd;
    ctx.beginPath();
    ctx.moveTo(-lidW / 2, -lidH * 0.5);
    ctx.lineTo(-lidW / 2 + dx, -lidH * 0.5 + dy);
    ctx.lineTo(lidW / 2 + dx, -lidH * 0.5 + dy);
    ctx.lineTo(lidW / 2, -lidH * 0.5);
    ctx.lineTo(lidW / 2, lidH * 0.5);
    ctx.lineTo(lidW / 2 + dx, lidH * 0.5 + dy);
    ctx.lineTo(-lidW / 2 + dx, lidH * 0.5 + dy);
    ctx.lineTo(-lidW / 2, lidH * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,150,214,0.92)';
    ctx.fillRect(-lidW * 0.09, -lidH * 0.5, lidW * 0.18, lidH * 1.0);
    ctx.beginPath();
    ctx.moveTo(-lidW * 0.3, -lidH * 0.5 + dy * 0.5);
    ctx.bezierCurveTo(-lidW * 0.46, -lidH * 2.3, -lidW * 0.08, -lidH * 2.1, 0, -lidH * 0.9);
    ctx.bezierCurveTo(lidW * 0.08, -lidH * 2.1, lidW * 0.46, -lidH * 2.3, lidW * 0.3, -lidH * 0.5 + dy * 0.5);
    ctx.bezierCurveTo(lidW * 0.16, -lidH * 0.15, -lidW * 0.16, -lidH * 0.15, -lidW * 0.3, -lidH * 0.5 + dy * 0.5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,164,222,0.95)';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -lidH * 0.72, lidW * 0.075, lidH * 0.42, 0, 0, TAU);
    ctx.fillStyle = 'rgba(255,196,236,0.98)';
    ctx.fill();
    ctx.restore();

    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) {
      const ang = t * 0.7 + (i * TAU) / 6;
      const rad = b * (0.85 + 0.12 * Math.sin(t * 2 + i));
      const px = gx + Math.cos(ang) * rad;
      const py = gy - b * 0.2 + Math.sin(ang) * rad * 0.55;
      const tw = 0.35 + 0.5 * Math.abs(Math.sin(t * 2.2 + i * 1.4));
      drawSprite(sparkWhite, px, py, b * 0.2 * (0.7 + tw * 0.6), alpha * tw);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawRain(t) {
    if (t < TL.rainStart - 0.05 || t > TL.rainEnd) return;
    const fade = clamp((TL.rainEnd - t) / 0.6, 0, 1) * easeOutCubic(clamp((t - TL.rainStart) / 0.35, 0, 1));
    ctx.globalCompositeOperation = 'lighter';
    const scale = clamp(U / 520, 0.8, 1.7);
    for (const r of rain) {
      const el = t - TL.rainStart - r.delay;
      if (el < 0) continue;
      const y = -80 + el * r.speed * scale;
      const hgt = r.len * U * 0.44;
      if (y > H + hgt + 60) continue;
      const x = r.x * W + Math.sin(el * 1.6 + r.ph) * 7;
      ctx.globalAlpha = clamp(r.alpha * fade, 0, 1);
      const wdt = 16 * r.size * scale;
      ctx.drawImage(r.spr, x - wdt / 2, y - hgt, wdt, hgt);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawTree(t, cosP, sinP) {
    const F = treeForm(t);
    if (F <= 0) return;
    const fr = getFrost(state.theme);
    const theme = THEMES[state.theme];
    const F0 = 0.86;
    const glowMul = fxGlow();

    ctx.globalCompositeOperation = 'lighter';

    const gp = clamp((t - TL.gatherStart) / (TL.formDone - TL.gatherStart), 0, 1);
    if (gp > 0 && gp < 1 && swirl.length) {
      const sa = Math.sin(gp * Math.PI);
      for (const sw of swirl) {
        const spin = sw.a + t * sw.spd * 0.8 + yaw;
        const rr = sw.r * (1.12 - 0.35 * gp) + Math.sin(t * 1.1 + sw.ph) * 0.03;
        const yy = sw.y + Math.sin(t * 0.9 + sw.ph) * 0.045;
        const x = rr * Math.cos(spin);
        const z = rr * Math.sin(spin);
        const wy = yy - 0.5;
        const y2 = wy * cosP - z * sinP;
        const z2 = wy * sinP + z * cosP;
        const s = FOC / (DIST - z2);
        const px = cx + x * s * U;
        const py = cy - y2 * s * U;
        const tw = 0.55 + 0.45 * Math.sin(t * 2 + sw.ph);
        drawSprite(dustSprites[sw.d], px, py, sw.size * s * U * 1.5, clamp(sa * tw * 0.95, 0, 1));
      }
    }

    const strokeA = clamp((F - F0) / 0.14, 0, 1);
    if (strokeA > 0.01) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const baseW = clamp(U / 620, 0.72, 1.7);
      for (const b of branches) {
        const pts = b.pts;
        ctx.beginPath();
        for (let i = 0; i < pts.length; i += 3) {
          const th = pts[i + 1] + yaw;
          const rr = pts[i];
          const x = rr * Math.cos(th);
          const z = rr * Math.sin(th);
          const wy = pts[i + 2] - 0.5;
          const y2 = wy * cosP - z * sinP;
          const z2 = wy * sinP + z * cosP;
          const s = FOC / (DIST - z2);
          const px = cx + x * s * U;
          const py = cy - y2 * s * U;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        const fl = theme.frost[b.c];
        ctx.strokeStyle = `hsla(${fl[0]},${fl[1]}%,${Math.max(70, fl[2] - 4)}%,${(b.alpha * strokeA * Math.min(1.25, glowMul)).toFixed(3)})`;
        ctx.lineWidth = (b.main ? 0.8 : 0.55) * baseW;
        ctx.stroke();
      }
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const q = clamp((F - p.dl) / 0.8, 0, 1);
      const inv = 1 - q;
      let rNow;
      let aNow;
      let yNow;
      let spr;
      let size;
      let alpha;
      if (q < F0) {
        rNow = p.r + p.ex * inv;
        aNow = p.a + p.sw * inv;
        yNow = p.y + p.ey * inv + Math.sin(t * 0.8 + p.ph) * 0.012 * inv;
        spr = dustSprites[p.d];
        size = p.size * (1.25 + 1.05 * inv);
        alpha = clamp(p.alpha * (0.72 + 0.5 * inv) * (0.7 + 0.35 * Math.sin(t * 1.6 + p.ph)), 0, 1);
      } else {
        rNow = p.r;
        aNow = p.a;
        yNow = p.y;
        spr = fr[p.c];
        size = p.size;
        alpha = p.alpha;
        if (p.tw) alpha *= 1 - p.tw + p.tw * Math.sin(t * p.spd + p.ph);
        alpha *= glowMul;
      }
      const th = aNow + yaw;
      const x = rNow * Math.cos(th);
      const z = rNow * Math.sin(th);
      const wy = yNow - 0.5;
      const y2 = wy * cosP - z * sinP;
      const z2 = wy * sinP + z * cosP;
      const s = FOC / (DIST - z2);
      const px = cx + x * s * U;
      const py = cy - y2 * s * U;
      const depthA = clamp(0.56 + (z2 + 0.4) * 0.62, 0.5, 1.1);
      drawSprite(spr, px, py, size * s * U, alpha * depthA);
    }

    ctx.globalCompositeOperation = 'source-over';
    drawRibbon(t, cosP, sinP);
    drawOrnaments(t, cosP, sinP);
    drawFlash(t);

    if (t >= TL.starAt) {
      drawTopper(t, cosP, sinP);
    } else {
      topperHit.r = 0;
    }
    drawTrail(t);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  function drawOrnaments(t, cosP, sinP) {
    if (!ornaments.length) return;
    if (ornHits.length !== ornaments.length) ornHits = ornaments.map(() => null);
    const list = [];
    for (let oi = 0; oi < ornaments.length; oi++) {
      const o = ornaments[oi];
      const age = (t - o.appear) / 0.55;
      if (age <= 0) {
        ornHits[oi] = null;
        continue;
      }
      const pop = age >= 1 ? 1 : easeOutBack(age);
      const alpha = clamp(age * 2.4, 0, 1);
      const th = o.a + yaw;
      const x = o.r * Math.cos(th);
      const z = o.r * Math.sin(th);
      const wy = o.y - 0.5;
      const y2 = wy * cosP - z * sinP;
      const z2 = wy * sinP + z * cosP;
      const s = FOC / (DIST - z2);
      const px = cx + x * s * U;
      const py = cy - y2 * s * U;
      const sz = o.size * s * U * pop * o.zoom * (1 + 0.02 * Math.sin(t * 1.6 + o.ph));
      ornHits[oi] = { x: px, y: py, r: Math.max(16, sz * 0.58) };
      const isSel = state.selected && state.selected.type === 'orn' && state.selected.index === oi;
      list.push({ o, oi, px, py, s, z: isSel ? 999 : z2, pop, alpha, sz, isSel });
    }
    list.sort((a, b) => a.z - b.z);
    const gm = fxGlow();
    for (const it of list) {
      const depthA = 0.54 + 0.46 * clamp((it.z + 0.34) / 0.68, 0, 1);
      ctx.globalCompositeOperation = 'lighter';
      drawSprite(glowWhite, it.px, it.py, it.sz * (it.isSel ? 3.4 : 2.4), clamp(0.34 * it.alpha * depthA * gm * (it.isSel ? 1.6 : 1), 0, 1));
      if (it.isSel) {
        const ringR = it.sz * 0.72;
        ctx.save();
        ctx.translate(it.px, it.py);
        ctx.rotate(t * 0.6);
        for (const [wdt, al] of [[Math.max(6, it.sz * 0.16), 0.22], [Math.max(1.5, it.sz * 0.045), 0.85]]) {
          ctx.strokeStyle = `rgba(255,205,240,${al})`;
          ctx.lineWidth = wdt;
          ctx.beginPath();
          ctx.arc(0, 0, ringR, 0, TAU);
          ctx.stroke();
        }
        ctx.restore();
        for (let k = 0; k < 8; k++) {
          const ang = t * 1.4 + (k * TAU) / 8;
          const rr = ringR * (1.1 + 0.06 * Math.sin(t * 3 + k));
          drawSprite(k % 2 ? sparkWhite : sparkPink, it.px + Math.cos(ang) * rr, it.py + Math.sin(ang) * rr, Math.max(8, it.sz * 0.34), 0.88 * it.alpha);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      drawSprite(it.o.spr, it.px, it.py, it.sz, it.alpha * (it.isSel ? 1 : depthA));
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  const ribbonScr = [];
  function drawRibbon(t, cosP, sinP) {
    const rp = clamp((t - TL.ribbonStart) / (TL.ribbonEnd - TL.ribbonStart), 0, 1);
    if (rp <= 0) return;
    const theme = THEMES[state.theme];
    const glow = getRibbonGlow(state.theme);
    const gm = fxGlow();
    const count = Math.max(2, Math.ceil(rp * (ribbon.length - 1)) + 1);
    ribbonScr.length = 0;
    for (let i = 0; i < count; i++) {
      const p = ribbon[i];
      const th = p.a + yaw;
      const x = p.r * Math.cos(th);
      const z = p.r * Math.sin(th);
      const wy = p.y - 0.5;
      const y2 = wy * cosP - z * sinP;
      const z2 = wy * sinP + z * cosP;
      const s = FOC / (DIST - z2);
      ribbonScr.push(cx + x * s * U, cy - y2 * s * U);
    }
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const lw = clamp(U / 460, 0.72, 2.2);
    const passes = [
      [lw * 6.5, rgba(theme.ribbonGlow, Math.min(0.15, 0.1 * gm))],
      [lw * 2.6, rgba(theme.ribbonGlow, Math.min(0.42, 0.27 * gm))],
      [lw * 1.05, rgba(theme.ribbon, 0.82)]
    ];
    for (const [wdt, col] of passes) {
      ctx.strokeStyle = col;
      ctx.lineWidth = wdt;
      ctx.beginPath();
      for (let i = 0; i < ribbonScr.length; i += 2) {
        if (i === 0) ctx.moveTo(ribbonScr[i], ribbonScr[i + 1]);
        else ctx.lineTo(ribbonScr[i], ribbonScr[i + 1]);
      }
      ctx.stroke();
    }
    const beads = rp < 1 ? 1 : 3;
    for (let k = 0; k < beads; k++) {
      const u = rp < 1 ? rp : (t * 0.085 + k / 3) % 1;
      const idx = Math.min(ribbon.length - 1, Math.floor(u * (ribbon.length - 1)));
      const sx = ribbonScr[idx * 2];
      const sy = ribbonScr[idx * 2 + 1];
      if (sx === undefined) continue;
      drawSprite(glow, sx, sy, lw * 24, 0.72);
      drawSprite(sparkWhite, sx, sy, lw * 11, 0.8);
    }
    const step = 9;
    for (let i = 0; i < count; i += step) {
      const tw = Math.sin(t * 2.4 + i * 0.6);
      if (tw > 0.55) {
        drawSprite(sparkWhite, ribbonScr[i * 2], ribbonScr[i * 2 + 1], lw * 8 * tw, 0.38 * tw);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawFlash(t) {
    const fl = clamp(1 - Math.abs(t - TL.formFlash) / 0.55, 0, 1);
    if (fl <= 0.01) return;
    ctx.globalCompositeOperation = 'lighter';
    drawSprite(glowWhite, cx, cy, U * 2.3 * (0.7 + 0.3 * fl), 0.85 * fl);
    const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, U * 1.1);
    grd.addColorStop(0, `rgba(255,245,255,${0.5 * fl})`);
    grd.addColorStop(0.4, `rgba(215,175,255,${0.26 * fl})`);
    grd.addColorStop(1, 'rgba(170,130,255,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(cx - U * 1.2, cy - U * 1.2, U * 2.4, U * 2.4);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawHeartPath(g, R) {
    g.beginPath();
    const k = R / 16;
    for (let i = 0; i <= 64; i++) {
      const u = (i / 64) * TAU;
      const hx = 16 * Math.pow(Math.sin(u), 3);
      const hy = 13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u);
      const px = hx * k;
      const py = -hy * k + R * 0.16;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
  }

  function drawTopperShape(type, x, y, R, t, alpha) {
    const gm = fxGlow();
    const pulse = 1 + 0.04 * Math.sin(t * 2.3);
    drawSprite(glowWhite, x, y, R * 9 * pulse, clamp(0.55 * alpha * gm, 0, 1));
    ctx.globalCompositeOperation = 'lighter';
    if (type === 'heart') {
      ctx.save();
      ctx.translate(x, y);
      const sc = pulse * (1 + 0.03 * Math.sin(t * 3.1));
      ctx.scale(sc, sc);
      drawHeartPath(ctx, R);
      const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, R * 1.2);
      grd.addColorStop(0, `rgba(255,225,248,${0.5 * alpha})`);
      grd.addColorStop(0.6, `rgba(255,150,225,${0.26 * alpha})`);
      grd.addColorStop(1, `rgba(170,130,255,${0.06 * alpha})`);
      ctx.fillStyle = grd;
      ctx.fill();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(255,120,215,${0.55 * alpha})`;
      ctx.lineWidth = Math.max(3, R * 0.16);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,245,253,${0.96 * alpha})`;
      ctx.lineWidth = Math.max(1.2, R * 0.055);
      ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 16; i++) {
        const u = (i / 16) * TAU;
        const hx = 16 * Math.pow(Math.sin(u), 3) * (R / 16) * pulse;
        const hy = -(13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) * (R / 16) * pulse + R * 0.16;
        const tw = 0.55 + 0.45 * Math.sin(t * 2.6 + i * 1.2);
        drawSprite(sparkPink, x + hx, y + hy, R * 0.42 * (0.7 + 0.5 * tw), alpha * 0.9);
      }
      drawSprite(sparkWhite, x, y - R * 0.05, R * 1.7 * (0.9 + 0.1 * Math.sin(t * 3)), alpha * 0.85);
      for (let i = 0; i < 3; i++) {
        const ang = t * 0.9 + (i * TAU) / 3;
        drawSprite(sparkWhite, x + Math.cos(ang) * R * 1.35, y + Math.sin(ang) * R * 0.9, R * 0.42, alpha * (0.5 + 0.4 * Math.sin(t * 3 + i)));
      }
    } else if (type === 'star') {
      ctx.save();
      ctx.translate(x, y);
      const sc = pulse * (1 + 0.025 * Math.sin(t * 2.7));
      ctx.scale(sc, sc);
      const rot = -Math.PI / 2 + Math.sin(t * 0.5) * 0.05;
      starPath(ctx, 0, 0, 5, R, R * 0.42, rot);
      const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, R);
      grd.addColorStop(0, `rgba(255,242,253,${0.55 * alpha})`);
      grd.addColorStop(0.55, `rgba(255,180,236,${0.24 * alpha})`);
      grd.addColorStop(1, `rgba(190,150,255,${0.08 * alpha})`);
      ctx.fillStyle = grd;
      ctx.fill();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(255,145,222,${0.55 * alpha})`;
      ctx.lineWidth = Math.max(3, R * 0.16);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,246,253,${0.96 * alpha})`;
      ctx.lineWidth = Math.max(1.2, R * 0.055);
      ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 10; i++) {
        const rr = (i % 2 ? R * 0.42 : R) * pulse;
        const ang = -Math.PI / 2 + Math.sin(t * 0.5) * 0.05 + (i * Math.PI) / 5;
        const tw = 0.55 + 0.45 * Math.sin(t * 2.8 + i * 1.3);
        drawSprite(sparkWhite, x + Math.cos(ang) * rr, y + Math.sin(ang) * rr, R * 0.4 * (0.7 + 0.5 * tw), alpha * 0.95);
      }
      drawSprite(sparkPink, x, y, R * 1.5 * (0.9 + 0.1 * Math.sin(t * 3)), alpha * 0.9);
    } else if (type === 'snow') {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 0.22);
      ctx.scale(pulse, pulse);
      ctx.lineCap = 'round';
      for (const [wdt, al] of [[Math.max(4, R * 0.2), 0.35], [Math.max(1.3, R * 0.055), 0.96]]) {
        ctx.strokeStyle = `rgba(${wdt > 2 ? '150,215,255' : '240,250,255'},${al * alpha})`;
        ctx.lineWidth = wdt;
        for (let i = 0; i < 6; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI) / 3);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -R);
          for (const d of [0.45, 0.72]) {
            const l = R * 0.3 * (1.1 - d * 0.5);
            ctx.moveTo(0, -R * d);
            ctx.lineTo(l, -R * d - l * 0.85);
            ctx.moveTo(0, -R * d);
            ctx.lineTo(-l, -R * d - l * 0.85);
          }
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
      for (let i = 0; i < 6; i++) {
        const ang = t * 0.22 + (i * Math.PI) / 3;
        drawSprite(sparkCyan, x + Math.cos(ang) * R, y + Math.sin(ang) * R, R * 0.5, alpha * 0.9);
      }
      drawSprite(sparkWhite, x, y, R * 1.1, alpha * 0.9);
    } else if (type === 'moon') {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.86, Math.PI * 0.28, Math.PI * 1.72, false);
      ctx.arc(R * 0.36, -R * 0.1, R * 0.72, Math.PI * 1.55, Math.PI * 0.45, true);
      ctx.closePath();
      const grd = ctx.createRadialGradient(-R * 0.3, -R * 0.2, 0, 0, 0, R);
      grd.addColorStop(0, `rgba(255,250,230,${0.85 * alpha})`);
      grd.addColorStop(0.6, `rgba(255,220,180,${0.55 * alpha})`);
      grd.addColorStop(1, `rgba(255,180,200,${0.15 * alpha})`);
      ctx.fillStyle = grd;
      ctx.fill();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(255,225,190,${0.5 * alpha})`;
      ctx.lineWidth = Math.max(3, R * 0.16);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,250,240,${0.95 * alpha})`;
      ctx.lineWidth = Math.max(1.2, R * 0.055);
      ctx.stroke();
      ctx.restore();
      const sx = x + R * 0.62;
      const sy = y - R * 0.5;
      drawSprite(sparkGold, sx, sy, R * 1.25 * (0.85 + 0.15 * Math.sin(t * 2.8)), alpha);
      for (let i = 0; i < 4; i++) {
        drawSprite(sparkWhite, x + Math.cos(t * 0.8 + i * 1.7) * R * 1.05, y + Math.sin(t * 0.8 + i * 1.7) * R * 0.8, R * 0.34, alpha * (0.5 + 0.4 * Math.sin(t * 2.4 + i)));
      }
    } else {
      ctx.save();
      ctx.translate(x, y + R * 0.15);
      ctx.scale(pulse, pulse);
      ctx.beginPath();
      ctx.moveTo(-R * 0.95, R * 0.62);
      ctx.lineTo(-R * 0.95, -R * 0.05);
      ctx.lineTo(-R * 0.7, -R * 0.95);
      ctx.lineTo(-R * 0.45, -R * 0.2);
      ctx.lineTo(-R * 0.22, -R * 1.05);
      ctx.lineTo(0, -R * 0.32);
      ctx.lineTo(R * 0.22, -R * 1.05);
      ctx.lineTo(R * 0.45, -R * 0.2);
      ctx.lineTo(R * 0.7, -R * 0.95);
      ctx.lineTo(R * 0.95, -R * 0.05);
      ctx.lineTo(R * 0.95, R * 0.62);
      ctx.closePath();
      const grd = ctx.createLinearGradient(0, -R, 0, R * 0.6);
      grd.addColorStop(0, `rgba(255,240,200,${0.6 * alpha})`);
      grd.addColorStop(0.6, `rgba(255,190,225,${0.32 * alpha})`);
      grd.addColorStop(1, `rgba(200,150,255,${0.18 * alpha})`);
      ctx.fillStyle = grd;
      ctx.fill();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(255,190,230,${0.5 * alpha})`;
      ctx.lineWidth = Math.max(3, R * 0.16);
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,248,240,${0.95 * alpha})`;
      ctx.lineWidth = Math.max(1.2, R * 0.055);
      ctx.stroke();
      ctx.restore();
      const peaks = [[-0.7, -0.95], [-0.22, -1.05], [0.22, -1.05], [0.7, -0.95], [0, -0.32], [0, 0.62]];
      for (let i = 0; i < peaks.length; i++) {
        drawSprite(i === 5 ? sparkGold : sparkWhite, x + peaks[i][0] * R, y + R * 0.15 + peaks[i][1] * R, R * (i === 5 ? 0.6 : 0.42), alpha * (0.65 + 0.35 * Math.sin(t * 2.6 + i)));
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawTopper(t, cosP, sinP) {
    const tp = topperScreen();
    const appear = easeOutBack(clamp((t - TL.starAt) / 0.75, 0, 1));
    const alphaIn = clamp((t - TL.starAt) / 0.35, 0, 1);
    if (alphaIn <= 0) {
      topperHit.r = 0;
      return;
    }
    const R = U * 0.062 * (0.55 + 0.45 * appear) * topperZoom;
    topperHit = { x: tp.x, y: tp.y, r: Math.max(26, R * 1.5) };
    const mix = clamp((t - state.topperMixStart) / 0.65, 0, 1);
    if (state.topperPrev && mix < 1) {
      const prevR = R * (1 + 0.12 * mix);
      drawTopperShape(state.topperPrev, tp.x, tp.y, prevR, t, alphaIn * (1 - mix) * (1 - 0.35 * mix));
    }
    const curR = R * (state.topperPrev && mix < 1 ? 0.82 + 0.18 * mix : 1);
    drawTopperShape(state.topper, tp.x, tp.y, curR, t, alphaIn * (state.topperPrev && mix < 1 ? mix : 1));
    if (state.selected && state.selected.type === 'topper') {
      const ringR = R * 1.62;
      ctx.globalCompositeOperation = 'lighter';
      ctx.save();
      ctx.translate(tp.x, tp.y);
      ctx.rotate(-t * 0.45);
      ctx.setLineDash([ringR * 0.5, ringR * 0.34]);
      for (const [wdt, al] of [[Math.max(6, R * 0.16), 0.2], [Math.max(1.6, R * 0.045), 0.8]]) {
        ctx.strokeStyle = `rgba(255,205,240,${al * alphaIn})`;
        ctx.lineWidth = wdt;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
      ctx.setLineDash([]);
      for (let k = 0; k < 6; k++) {
        const ang = t * 1.1 + (k * TAU) / 6;
        drawSprite(k % 2 ? sparkWhite : sparkPink, tp.x + Math.cos(ang) * ringR, tp.y + Math.sin(ang) * ringR * 0.9, Math.max(9, R * 0.36), 0.8 * alphaIn);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawTrail(t) {
    if (t < TL.starAt + 0.15) return;
    const fade = 1 - clamp((t - (TL.titleAt + 2.6)) / 1.1, 0, 1);
    if (fade <= 0.01) return;
    const fadeIn = clamp((t - TL.starAt - 0.15) / 0.7, 0, 1);
    const a = fade * fadeIn;
    const tp = topperScreen();
    const anchor = reindeerBox;
    if (!anchor.w || !anchor.h) return;
    const p0x = anchor.x - anchor.w * 0.18;
    const p0y = anchor.y + anchor.h * 0.28;
    const p2x = tp.x;
    const p2y = tp.y;
    const p1x = p0x + (p2x - p0x) * 0.42;
    const p1y = Math.min(p0y, p2y) - Math.max(H * 0.08, U * 0.13);
    const cnt = 10;
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < cnt; i++) {
      const u = 0.1 + (i / cnt) * 0.82;
      const iu = 1 - u;
      const x = iu * iu * p0x + 2 * iu * u * p1x + u * u * p2x;
      const y = iu * iu * p0y + 2 * iu * u * p1y + u * u * p2y;
      const tw = 0.5 + 0.5 * Math.sin(t * 3.2 + i * 1.35);
      const sz = Math.max(5, U * 0.022) * (0.65 + 0.7 * tw);
      const spr = i % 3 === 0 ? sparkPink : i % 3 === 1 ? sparkWhite : sparkViolet;
      drawSprite(spr, x, y, sz, a * (0.35 + 0.55 * tw));
    }
    if (t < TL.titleAt + 2.6) {
      for (let k = 0; k < 2; k++) {
        const u = ((t - TL.starAt) * 0.34 + k * 0.5) % 1;
        const iu = 1 - u;
        const x = iu * iu * p0x + 2 * iu * u * p1x + u * u * p2x;
        const y = iu * iu * p0y + 2 * iu * u * p1y + u * u * p2y;
        drawSprite(sparkWhite, x, y, Math.max(12, U * 0.05), a * 0.95);
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function draw(t) {
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);
    drawBackground(t);
    drawStars(t);
    drawShooting();
    drawGround(t, cosP, sinP);
    drawGift(t);
    drawRain(t);
    drawTree(t, cosP, sinP);
    drawSnow();
    drawSparks();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  function applyDomTimeline(t) {
    if (t >= TL.titleAt && !domState.title) {
      domState.title = true;
      titleWrap.classList.add('show-title');
      cacheReindeer();
    }
    if (t >= TL.reindeerAt && !domState.reindeer) {
      domState.reindeer = true;
      reindeerWrap.classList.add('show');
      setTimeout(cacheReindeer, 80);
    }
    if (t >= TL.toAt && !domState.to) {
      domState.to = true;
      toLine.classList.add('show');
    }
    for (let i = 0; i < wishEls.length; i++) {
      if (!domState.wishShown[i] && t >= TL.wishStart + i * TL.wishStep) {
        domState.wishShown[i] = true;
        wishEls[i].classList.add('show');
      }
    }
  }

  function resolveTokens(tokens) {
    const out = [];
    for (const [cls, text] of tokens) {
      out.push([cls === 'dyn' ? 'dyn' : cls, text === '@TOP@' ? state.topper : text]);
    }
    return out;
  }

  function updateCode(t) {
    let activeIdx = -1;
    for (let i = 0; i < CODE.length; i++) {
      const c = CODE[i];
      if (c.active !== null && t >= c.active) activeIdx = i;
    }
    for (let i = 0; i < CODE.length; i++) {
      const c = CODE[i];
      const li = codeEls[i];
      const isActive = i === activeIdx;
      let key;
      if (!c.type) key = 'empty';
      else if (t < c.type[0]) key = 'wait';
      else if (t >= c.type[1]) key = 'done|' + state.topper;
      else key = 'type|' + Math.floor(((t - c.type[0]) / (c.type[1] - c.type[0])) * 240) + '|' + state.topper;
      if (li._key === key && li._active === isActive) continue;
      li._key = key;
      li._active = isActive;
      li.classList.toggle('active', isActive);
      const toks = resolveTokens(c.tokens);
      let total = 0;
      for (const tk of toks) total += tk[1].length;
      let rem;
      if (!c.type || t < c.type[0]) rem = 0;
      else if (t >= c.type[1]) rem = Infinity;
      else rem = Math.floor(clamp((t - c.type[0]) / (c.type[1] - c.type[0]), 0, 1) * total);
      let html = '';
      for (const [cls, text] of toks) {
        if (rem <= 0) break;
        let s = text;
        if (rem !== Infinity) {
          if (s.length > rem) {
            s = s.slice(0, rem);
            rem = 0;
          } else {
            rem -= s.length;
          }
        }
        if (s) html += `<span class="tok-${cls}">${escapeHtml(s)}</span>`;
      }
      if (isActive) html += '<span class="cursor"></span>';
      li.innerHTML = html;
    }
  }

  function timelineEvents(t) {
    if (t >= TL.giftOpen && !fired.open) {
      fired.open = true;
      spawnSparks(cx, cy - U * 0.02, mobile ? 54 : 86, 1.15, [sparkWhite, sparkPink, sparkViolet, sparkWhite]);
    }
    if (t >= TL.starAt && !fired.star) {
      fired.star = true;
      const tp = topperScreen();
      spawnSparks(tp.x, tp.y, 34, 0.85, [sparkWhite, sparkPink, sparkGold]);
    }
    if (t >= TL.heartAt && state.autoTopper && state.topper !== 'heart') {
      setTopper('heart', true);
      const tp = topperScreen();
      burstAt(tp.x, tp.y, 30, 0.95, [sparkPink, sparkWhite, sparkViolet]);
    }
    if (t >= TL.heartAt + 1.3 && !state.hintShown) {
      state.hintShown = true;
      toast('轻触树上的彩球或顶饰，可放大并更换', 3200);
    }
  }

  function update(dt) {
    time += dt;
    const autoSpin = time < TL.titleAt ? 0.035 : 0.05;
    yaw += (autoSpin + yawVel) * dt;
    yawVel *= Math.exp(-dt * 1.8);
    const ez = 1 - Math.exp(-dt * 9);
    for (let i = 0; i < ornaments.length; i++) {
      const o = ornaments[i];
      const want = state.selected && state.selected.type === 'orn' && state.selected.index === i ? 4.2 : 1;
      o.zoom += (want - o.zoom) * ez;
    }
    const wantTop = state.selected && state.selected.type === 'topper' ? 1.9 : 1;
    topperZoom += (wantTop - topperZoom) * ez;
    updateSparks(dt);
    updateSnow(dt);
    updateShooting(dt);
    applyDomTimeline(time);
    timelineEvents(time);
  }

  let last = performance.now();
  let started = false;
  function frame(now) {
    const dt = started ? clamp((now - last) / 1000, 0.001, 0.05) : 0.016;
    last = now;
    started = true;
    if (!state.paused) update(dt);
    updateCode(time);
    draw(time);
    requestAnimationFrame(frame);
  }

  let drag = null;
  function bindCanvas() {
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const now = performance.now();
      drag = { id: e.pointerId, lx: e.clientX, ly: e.clientY, moved: 0, t: now, tm: now };
      if (canvas.setPointerCapture) {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (err) {}
      }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) {
        if (e.pointerType === 'mouse') {
          canvas.style.cursor = pickTarget(e.clientX, e.clientY) ? 'pointer' : 'default';
        }
        return;
      }
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.lx;
      const dy = e.clientY - drag.ly;
      drag.lx = e.clientX;
      drag.ly = e.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      const now = performance.now();
      const dtMove = Math.max(0.008, (now - drag.tm) / 1000);
      drag.tm = now;
      yaw += dx * 0.006;
      yawVel = clamp((dx * 0.006) / dtMove, -3.2, 3.2);
      pitch = clamp(pitch + dy * 0.0022, -0.02, 0.34);
    });
    const end = (e, cancelled) => {
      if (!drag || e.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      if (!cancelled && d.moved < 9 && performance.now() - d.t < 380) {
        const hit = pickTarget(e.clientX, e.clientY);
        if (hit) {
          if (hit.type === 'orn') selectOrnament(hit.index, e.clientX, e.clientY);
          else selectTopper(e.clientX, e.clientY);
          Music.chime();
        } else {
          if (state.selected) deselectItem();
          spawnSparks(e.clientX, e.clientY, mobile ? 14 : 20, 0.7, [sparkWhite, sparkPink, sparkViolet, sparkGold]);
          Music.chime();
        }
      }
    };
    canvas.addEventListener('pointerup', (e) => end(e, false));
    canvas.addEventListener('pointercancel', (e) => end(e, true));
  }

  document.addEventListener('visibilitychange', () => {
    last = performance.now();
  });

  window.__xmas = {
    hits: () => ({ orns: ornHits, top: topperHit }),
    state,
    selectOrnament,
    selectTopper
  };

  DocumentReady();
})();
