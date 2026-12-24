'use strict';

(() => {
  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d', { alpha: true });

  const TAU = Math.PI * 2;
  const FOC = 2.6;
  const DIST = 3.1;
  const BASE_R = 0.4;
  const AUTO_SPIN = 0.26;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];

  let W = 0;
  let H = 0;
  let DPR = 1;
  let cx = 0;
  let cy = 0;
  let U = 0;
  let mobile = false;
  let yaw = 0.6;
  let pitch = 0.12;
  let yawVel = 0;

  const coneR = (t) => BASE_R * Math.pow(Math.max(0, 1 - t), 1.12);

  function radialSprite(size, stops) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [offset, color] of stops) grd.addColorStop(offset, color);
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    return c;
  }

  const leafSprites = [126, 132, 138, 144, 150, 156, 160, 136, 148, 142].map((h) =>
    radialSprite(48, [
      [0, `hsla(${h},88%,88%,1)`],
      [0.18, `hsla(${h},82%,64%,0.95)`],
      [0.5, `hsla(${h},78%,46%,0.34)`],
      [1, `hsla(${h},80%,40%,0)`]
    ])
  );

  const LIGHT_DEFS = [
    [46, 100, 62],
    [0, 92, 60],
    [187, 100, 62],
    [326, 96, 68],
    [103, 82, 60],
    [48, 100, 86]
  ];

  const lightSprites = LIGHT_DEFS.map(([h, s, l]) =>
    radialSprite(64, [
      [0, 'rgba(255,255,255,0.96)'],
      [0.16, `hsla(${h},${s}%,${Math.min(90, l + 16)}%,0.9)`],
      [0.45, `hsla(${h},${s}%,${l}%,0.34)`],
      [1, `hsla(${h},${s}%,${l}%,0)`]
    ])
  );

  const BAUBLE_DEFS = [
    ['#ff5a4f', '#ff9d8f', '#fff0ea'],
    ['#ffc857', '#ffe19a', '#fffbea'],
    ['#38d9c9', '#9cf6ee', '#f0fffd'],
    ['#b07bff', '#d8c0ff', '#f8f2ff'],
    ['#dbe6ff', '#f2f7ff', '#ffffff'],
    ['#ff7fb5', '#ffc2dc', '#fff1f7']
  ];
  const BAUBLE_GLOW = [1, 0, 2, 3, 5, 3];

  function makeBauble(def) {
    const S = 96;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const R = S * 0.42;
    const grd = g.createRadialGradient(S * 0.38, S * 0.33, R * 0.08, S * 0.5, S * 0.52, R * 1.15);
    grd.addColorStop(0, def[2]);
    grd.addColorStop(0.22, def[1]);
    grd.addColorStop(0.62, def[0]);
    grd.addColorStop(1, 'rgba(4,8,18,0.94)');
    g.beginPath();
    g.arc(S / 2, S / 2, R, 0, TAU);
    g.fillStyle = grd;
    g.fill();
    const hl = g.createRadialGradient(S * 0.34, S * 0.28, 0, S * 0.34, S * 0.28, R * 0.44);
    hl.addColorStop(0, 'rgba(255,255,255,0.92)');
    hl.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = hl;
    g.beginPath();
    g.arc(S * 0.36, S * 0.3, R * 0.44, 0, TAU);
    g.fill();
    return c;
  }

  const baubleSprites = BAUBLE_DEFS.map(makeBauble);

  const snowSprite = radialSprite(48, [
    [0, 'rgba(255,255,255,1)'],
    [0.32, 'rgba(235,246,255,0.8)'],
    [0.65, 'rgba(205,228,255,0.22)'],
    [1, 'rgba(190,220,255,0)']
  ]);

  const starGlow = radialSprite(256, [
    [0, 'rgba(255,244,210,0.85)'],
    [0.22, 'rgba(255,214,120,0.42)'],
    [0.55, 'rgba(255,170,60,0.12)'],
    [1, 'rgba(255,150,40,0)']
  ]);

  function starPath(g, x, y, spikes, outer, inner, rot) {
    g.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = rot + (i * Math.PI) / spikes;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
  }

  const starSprite = (() => {
    const S = 256;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S * 0.44);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, '#fff2c4');
    grad.addColorStop(0.72, '#ffc45a');
    grad.addColorStop(1, '#ff9d2e');
    starPath(g, S / 2, S / 2, 5, S * 0.46, S * 0.19, -Math.PI / 2);
    g.fillStyle = grad;
    g.shadowColor = 'rgba(255,200,90,0.9)';
    g.shadowBlur = 24;
    g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 2;
    g.stroke();
    return c;
  })();

  const raySprite = (() => {
    const S = 128;
    const c = document.createElement('canvas');
    c.width = S;
    c.height = 32;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, S, 0);
    grd.addColorStop(0, 'rgba(255,246,214,0.78)');
    grd.addColorStop(0.35, 'rgba(255,214,130,0.3)');
    grd.addColorStop(1, 'rgba(255,200,100,0)');
    g.fillStyle = grd;
    g.beginPath();
    g.moveTo(0, 7);
    g.lineTo(S, 15.4);
    g.lineTo(S, 16.6);
    g.lineTo(0, 25);
    g.closePath();
    g.fill();
    return c;
  })();

  let items = [];
  let baubles = [];
  let fireflies = [];
  let stars = [];
  let snow = [];

  function buildTree() {
    items = [];
    baubles = [];

    const leafTotal = mobile ? 1500 : 2500;
    const strands = mobile ? 8 : 10;
    const turns = 5.4;
    const perStrand = Math.max(1, Math.round((leafTotal * 0.68) / strands));

    const addLeaf = (a, r, y, fade) => {
      const twinkles = Math.random() < 0.45;
      const spr = leafSprites[(Math.random() * leafSprites.length) | 0];
      const size = rand(0.02, 0.046);
      const topFade = 0.42 + 0.58 * clamp((1 - y) * 3.2, 0, 1);
      items.push({
        kind: 0,
        a,
        r,
        y,
        spr,
        size,
        alpha: rand(0.42, 0.9) * fade * topFade,
        phase: rand(0, TAU),
        speed: rand(0.8, 2.6),
        tw: twinkles ? rand(0.14, 0.42) : 0
      });
    };

    for (let s = 0; s < strands; s++) {
      for (let j = 0; j < perStrand; j++) {
        const u = (j + rand(0, 1)) / perStrand;
        const t = clamp(u, 0, 0.985);
        const a = (s * TAU) / strands + u * turns * TAU + rand(-0.05, 0.05);
        const r = coneR(t) * rand(0.8, 1.04);
        addLeaf(a, r, t + rand(-0.006, 0.006), 1);
      }
    }

    const fillerTotal = leafTotal - strands * perStrand;
    for (let i = 0; i < fillerTotal; i++) {
      const t = Math.pow(Math.random(), 0.9) * 0.98;
      const a = rand(0, TAU);
      const r = coneR(t) * Math.sqrt(Math.random()) * 0.98;
      addLeaf(a, r, t + rand(-0.01, 0.01), 0.72);
    }

    const lightStrands = 3;
    const bulbs = mobile ? 62 : 82;
    for (let s = 0; s < lightStrands; s++) {
      const off = (s * TAU) / lightStrands + 0.6;
      for (let j = 0; j < bulbs; j++) {
        const u = j / (bulbs - 1);
        const t = 0.035 + u * 0.915;
        const colorIdx = (Math.floor(j / 2) + s * 2) % lightSprites.length;
        items.push({
          kind: 1,
          a: off + u * 5.1 * TAU,
          r: coneR(t) * 1.015 + 0.006,
          y: t,
          spr: lightSprites[colorIdx],
          size: rand(0.05, 0.066),
          phase: -u * 16 + s * 2.1
        });
      }
    }

    const baubleCount = mobile ? 16 : 26;
    for (let i = 0; i < baubleCount; i++) {
      const t = rand(0.07, 0.84);
      const a = rand(0, TAU);
      const defIdx = (Math.random() * BAUBLE_DEFS.length) | 0;
      const size = rand(0.042, 0.068);
      const glowIdx = BAUBLE_GLOW[defIdx];
      baubles.push({
        a,
        r: coneR(t) * 1.03 + 0.012,
        y: t,
        spr: baubleSprites[defIdx],
        size,
        phase: rand(0, TAU)
      });
      items.push({
        kind: 2,
        a,
        r: coneR(t) * 1.03 + 0.012,
        y: t,
        spr: lightSprites[glowIdx],
        size: size * 2.4,
        phase: rand(0, TAU)
      });
    }
  }

  function buildAmbient() {
    stars = [];
    const starCount = mobile ? 70 : 130;
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random() * 0.72,
        r: rand(0.6, 1.7),
        phase: rand(0, TAU),
        speed: rand(0.5, 1.8),
        alpha: rand(0.25, 0.85)
      });
    }

    snow = [];
    const scale = clamp(Math.min(W, H) / 480, 0.85, 1.7);
    const heightScale = clamp(H / 844, 0.7, 1.6);
    const flakeCount = Math.round(clamp((W * H) / 7000, 60, mobile ? 130 : 190));
    for (let i = 0; i < flakeCount; i++) {
      const depth = Math.random();
      snow.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: (0.8 + depth * 2.1) * scale,
        alpha: 0.24 + depth * 0.56,
        vy: (14 + depth * 44) * heightScale,
        vx: -6 - depth * 16,
        drift: rand(4, 18),
        sw: rand(0.4, 1.1),
        twSpeed: rand(0.8, 2.4),
        phase: rand(0, TAU)
      });
    }

    fireflies = [];
    const ffCount = mobile ? 22 : 36;
    for (let i = 0; i < ffCount; i++) {
      fireflies.push({
        xr: rand(-0.5, 0.5),
        sw: rand(0.25, 0.8),
        ph: rand(0, TAU),
        speed: rand(0.05, 0.12),
        off: Math.random(),
        a: rand(0.4, 0.9),
        size: rand(0.014, 0.034),
        spr: pick([lightSprites[0], lightSprites[5], lightSprites[4], lightSprites[2], lightSprites[0]])
      });
    }
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    mobile = Math.min(W, H) < 620 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches && W < 900);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    cx = W / 2;
    if (W > H) {
      U = Math.min(W * 1.02, H * 0.56);
      cy = H * 0.55;
    } else {
      U = Math.min(W * 1.02, H * 0.5);
      cy = H * 0.5;
    }
  }

  function drawSprite(spr, x, y, size, alpha) {
    if (alpha <= 0.004) return;
    const h = size * 0.5;
    if (x + h < 0 || x - h > W || y + h < 0 || y - h > H) return;
    ctx.globalAlpha = alpha > 1 ? 1 : alpha;
    ctx.drawImage(spr, x - h, y - h, size, size);
  }

  function drawStars(t) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#cfe4ff';
    for (const s of stars) {
      const a = s.alpha * (0.55 + 0.45 * Math.sin(t * s.speed + s.phase));
      if (a <= 0.02) continue;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(s.x * W, s.y * H, s.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawGround(cosP, sinP, t) {
    const s = FOC / (DIST + 0.5 * sinP);
    const gy = cy + 0.5 * cosP * s * U;
    const rx = U * s * BASE_R * 1.55;
    const ry = rx * 0.3;
    const pulse = 0.75 + 0.25 * Math.sin(t * 1.1);

    ctx.save();
    ctx.translate(cx, gy);
    ctx.scale(1, ry / rx);
    const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    grd.addColorStop(0, `rgba(96,255,196,${(0.3 * pulse).toFixed(3)})`);
    grd.addColorStop(0.4, `rgba(46,170,150,${(0.14 * pulse).toFixed(3)})`);
    grd.addColorStop(1, 'rgba(10,40,60,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, TAU);
    ctx.fill();

    const pad = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * 0.7);
    pad.addColorStop(0, 'rgba(190,230,255,0.2)');
    pad.addColorStop(0.65, 'rgba(140,190,235,0.06)');
    pad.addColorStop(1, 'rgba(120,170,220,0)');
    ctx.fillStyle = pad;
    ctx.beginPath();
    ctx.arc(0, 0, rx * 0.7, 0, TAU);
    ctx.fill();
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawTree(t, cosP, sinP) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const th = it.a + yaw;
      const x = it.r * Math.cos(th);
      const z = it.r * Math.sin(th);
      const wy = it.y - 0.5;
      const y2 = wy * cosP - z * sinP;
      const z2 = wy * sinP + z * cosP;
      const s = FOC / (DIST - z2);
      const px = cx + x * s * U;
      const py = cy - y2 * s * U;
      const depthA = clamp(0.58 + (z2 + 0.45) * 0.52, 0.55, 1.06);
      let alpha;
      if (it.kind === 0) {
        alpha = it.alpha;
        if (it.tw) alpha *= 1 - it.tw + it.tw * Math.sin(t * it.speed + it.phase);
        alpha *= depthA;
      } else if (it.kind === 1) {
        const topFade = 0.35 + 0.65 * clamp((1 - it.y) * 4, 0, 1);
        alpha = (0.5 + 0.5 * (0.62 + 0.38 * Math.sin(t * 2.6 + it.phase))) * depthA * topFade;
      } else {
        alpha = (0.4 + 0.18 * Math.sin(t * 1.8 + it.phase)) * depthA;
      }
      drawSprite(it.spr, px, py, it.size * s * U, alpha);
    }

    ctx.globalCompositeOperation = 'source-over';
    if (baubles.length) {
      const list = [];
      for (const b of baubles) {
        const th = b.a + yaw;
        const x = b.r * Math.cos(th);
        const z = b.r * Math.sin(th);
        const wy = b.y - 0.5;
        const y2 = wy * cosP - z * sinP;
        const z2 = wy * sinP + z * cosP;
        const s = FOC / (DIST - z2);
        list.push({ b, s, x: cx + x * s * U, y: cy - y2 * s * U, z: z2 });
      }
      list.sort((a, b) => a.z - b.z);
      for (const o of list) {
        const alpha = 0.5 + 0.5 * clamp((o.z + 0.42) / 0.84, 0, 1);
        drawSprite(o.b.spr, o.x, o.y, o.b.size * o.s * U, alpha);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawStar(t, cosP, sinP) {
    const wy = 1.065 - 0.5;
    const y2 = wy * cosP;
    const z2 = wy * sinP;
    const s = FOC / (DIST - z2);
    const sx = cx;
    const sy = cy - y2 * s * U;
    const pulse = 1 + 0.05 * Math.sin(t * 2.8);

    ctx.globalCompositeOperation = 'lighter';
    drawSprite(starGlow, sx, sy, U * 0.64 * pulse, 0.85);

    ctx.save();
    ctx.translate(sx, sy);
    const rayAngle = t * 0.25;
    for (let i = 0; i < 8; i++) {
      ctx.save();
      ctx.rotate(rayAngle + (i * TAU) / 8);
      const len = U * 0.33 * pulse * (i % 2 === 0 ? 1 : 0.62);
      ctx.globalAlpha = (i % 2 === 0 ? 0.55 : 0.34) * (0.75 + 0.25 * Math.sin(t * 3 + i));
      ctx.drawImage(raySprite, 0, -U * 0.024, len, U * 0.048);
      ctx.restore();
    }
    ctx.restore();

    drawSprite(starSprite, sx, sy, U * 0.21 * pulse * s * 1.08, 1);

    for (let i = 0; i < 7; i++) {
      const ang = t * 0.7 + (i * TAU) / 7;
      const rad = U * (0.14 + 0.03 * Math.sin(t * 1.6 + i));
      const px = sx + Math.cos(ang) * rad;
      const py = sy + Math.sin(ang) * rad * 0.55;
      const a = 0.35 + 0.5 * Math.abs(Math.sin(t * 2.4 + i * 1.7));
      drawSprite(lightSprites[5], px, py, U * 0.036, a);
    }
    ctx.globalAlpha = 1;
  }

  function drawEmbers(t) {
    ctx.globalCompositeOperation = 'lighter';
    for (const e of fireflies) {
      const p = (t * e.speed * 0.35 + e.off) % 1;
      const y = cy + U * (0.42 - p * 1.2);
      const spread = 0.92 - 0.78 * p;
      const x = cx + e.xr * U * spread + Math.sin(t * e.sw + e.ph) * U * 0.032;
      const a = Math.sin(p * Math.PI) * e.a * (0.72 + 0.28 * Math.sin(t * 2 + e.ph));
      drawSprite(e.spr, x, y, e.size * U, a);
    }
    ctx.globalAlpha = 1;
  }

  function drawSnow(t, dt) {
    ctx.globalCompositeOperation = 'lighter';
    for (const f of snow) {
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(t * f.sw + f.phase) * f.drift) * dt;
      if (f.y > H + 16) {
        f.y = -14;
        f.x = Math.random() * W;
      }
      if (f.x < -16) f.x += W + 32;
      else if (f.x > W + 16) f.x -= W + 32;
      const tw = 0.78 + 0.22 * Math.sin(t * f.twSpeed + f.phase);
      drawSprite(snowSprite, f.x, f.y, f.r * 4.6 * tw, f.alpha * tw);
    }
    ctx.globalAlpha = 1;
  }

  const fw = [];

  function spawnFirework(x, y, power = 1) {
    const count = Math.round((mobile ? 40 : 58) * power);
    if (fw.length + count > 520) return;
    const baseColor = (Math.random() * LIGHT_DEFS.length) | 0;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * TAU;
      const spd = Math.pow(Math.random(), 0.6) * (mobile ? 165 : 225) * power + 28;
      const life = rand(0.7, 1.5);
      fw.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 28,
        life,
        maxLife: life,
        size: rand(0.026, 0.058) * (0.8 + power * 0.4),
        spr: Math.random() < 0.3 ? lightSprites[5] : lightSprites[(baseColor + ((Math.random() * 2) | 0)) % LIGHT_DEFS.length],
        gravity: rand(55, 105),
        drag: rand(1.3, 2.2)
      });
    }
    Music.chime();
  }

  function updateFireworks(dt) {
    for (let i = fw.length - 1; i >= 0; i--) {
      const p = fw[i];
      p.life -= dt;
      if (p.life <= 0) {
        fw.splice(i, 1);
        continue;
      }
      const dr = Math.exp(-dt * p.drag);
      p.vx *= dr;
      p.vy = p.vy * dr + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  function drawFireworks() {
    ctx.globalCompositeOperation = 'lighter';
    for (const p of fw) {
      const k = p.life / p.maxLife;
      drawSprite(p.spr, p.x, p.y, p.size * U * (0.55 + 0.45 * k), Math.pow(k, 1.4));
    }
    ctx.globalAlpha = 1;
  }

  const Music = (() => {
    let ac = null;
    let bus = null;
    let send = null;
    let playing = false;
    let timer = null;
    let step = 0;
    let nextT = 0;
    const BEAT = 0.41;
    const N = {
      C5: 523.25,
      D5: 587.33,
      E5: 659.25,
      F5: 698.46,
      G5: 783.99,
      A5: 880,
      B5: 987.77
    };
    const M = [
      [N.E5, 1], [N.E5, 1], [N.E5, 2],
      [N.E5, 1], [N.E5, 1], [N.E5, 2],
      [N.E5, 1], [N.G5, 1], [N.C5, 1], [N.D5, 1], [N.E5, 4],
      [N.F5, 1], [N.F5, 1], [N.F5, 1], [N.F5, 1],
      [N.F5, 1], [N.E5, 1], [N.E5, 1], [N.E5, 1],
      [N.E5, 1], [N.D5, 1], [N.D5, 1], [N.E5, 1], [N.D5, 2], [N.G5, 2],
      [N.E5, 1], [N.E5, 1], [N.E5, 2],
      [N.E5, 1], [N.E5, 1], [N.E5, 2],
      [N.E5, 1], [N.G5, 1], [N.C5, 1], [N.D5, 1], [N.E5, 4],
      [N.F5, 1], [N.F5, 1], [N.F5, 1], [N.F5, 1],
      [N.F5, 1], [N.E5, 1], [N.E5, 1], [N.E5, 1],
      [N.E5, 1], [N.D5, 1], [N.D5, 1], [N.E5, 1], [N.G5, 1], [N.C5, 3],
      [N.C5, 2]
    ];

    function ensure() {
      if (ac) {
        if (ac.state === 'suspended') ac.resume();
        return true;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ac = new AC();
      bus = ac.createGain();
      bus.gain.value = 0;
      bus.connect(ac.destination);
      const delay = ac.createDelay(1.2);
      delay.delayTime.value = 0.27;
      const fb = ac.createGain();
      fb.gain.value = 0.26;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;
      delay.connect(lp);
      lp.connect(fb);
      fb.connect(delay);
      lp.connect(bus);
      send = ac.createGain();
      send.gain.value = 0.35;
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
      if (!playing || !ac) return;
      if (nextT < ac.currentTime - 0.2) nextT = ac.currentTime + 0.05;
      while (nextT < ac.currentTime + 0.6) {
        const [f, beats] = M[step];
        const dur = Math.max(0.55, beats * BEAT * 1.9);
        bell(f, nextT, dur, beats >= 2 ? 0.16 : 0.13);
        bell(f / 2, nextT, dur * 1.1, beats >= 2 ? 0.07 : 0.055);
        nextT += beats * BEAT;
        step = (step + 1) % M.length;
        if (step === 0) nextT += 1.2;
      }
    }

    function toggle(force) {
      const want = force === undefined ? !playing : !!force;
      if (want) {
        if (!ensure()) return false;
        if (playing) return true;
        playing = true;
        step = 0;
        nextT = ac.currentTime + 0.08;
        bus.gain.cancelScheduledValues(ac.currentTime);
        bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), ac.currentTime);
        bus.gain.linearRampToValueAtTime(0.85, ac.currentTime + 0.5);
        tick();
        timer = setInterval(tick, 120);
        return true;
      }
      if (!playing) return false;
      playing = false;
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
      if (ac && bus) {
        bus.gain.cancelScheduledValues(ac.currentTime);
        bus.gain.setValueAtTime(bus.gain.value, ac.currentTime);
        bus.gain.linearRampToValueAtTime(0.0001, ac.currentTime + 0.25);
      }
      return true;
    }

    function chime() {
      if (!playing || !ac) return;
      const freqs = [N.C5, N.D5, N.E5, N.G5, N.A5];
      const f = freqs[(Math.random() * freqs.length) | 0] * (Math.random() < 0.5 ? 1 : 2);
      bell(f, ac.currentTime + 0.01, 0.9, 0.055);
    }

    return {
      toggle,
      chime,
      get playing() {
        return playing;
      }
    };
  })();

  const intro = document.getElementById('intro');
  const hint = document.getElementById('hint');
  const musicBtn = document.getElementById('musicBtn');
  const wishBtn = document.getElementById('wishBtn');
  const shareBtn = document.getElementById('shareBtn');
  const sheet = document.getElementById('sheet');
  const toInput = document.getElementById('toInput');
  const msgInput = document.getElementById('msgInput');
  const cancelWish = document.getElementById('cancelWish');
  const saveWish = document.getElementById('saveWish');
  const toLine = document.getElementById('toLine');
  const messageEl = document.getElementById('message');
  const toastEl = document.getElementById('toast');

  const DEFAULT_TO = 'To · 特别的你';
  const DEFAULT_MSG = '愿所有的美好与温柔，都在这个冬天如约而至。';

  const state = { to: '', msg: '' };
  const params = new URLSearchParams(location.search);
  if (params.get('to')) state.to = params.get('to').trim().slice(0, 20);
  if (params.get('msg')) state.msg = params.get('msg').trim().slice(0, 90);

  function renderWish() {
    toLine.textContent = state.to ? `To · ${state.to}` : DEFAULT_TO;
    messageEl.textContent = state.msg || DEFAULT_MSG;
  }

  let toastTimer = null;
  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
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

  function setMusicUI(on) {
    musicBtn.classList.toggle('on', on);
    musicBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
  }

  let introClosed = false;
  let introDone = false;
  let autoTimer = 5;

  function dismissIntro(withAudio) {
    if (introClosed) return;
    introClosed = true;
    introDone = true;
    intro.classList.add('hide');
    setTimeout(() => {
      intro.style.display = 'none';
    }, 800);
    if (withAudio) {
      const ok = Music.toggle(true);
      if (ok) setMusicUI(true);
    }
    spawnFirework(cx, cy - U * 0.42, 0.9);
    autoTimer = rand(4.5, 7.5);
  }

  intro.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dismissIntro(true);
  });
  intro.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      dismissIntro(true);
    }
  });

  musicBtn.addEventListener('click', () => {
    const want = !Music.playing;
    const ok = Music.toggle(want);
    if (want && !ok) {
      toast('当前浏览器不支持播放音乐');
      return;
    }
    setMusicUI(Music.playing);
    toast(Music.playing ? '音乐已开启' : '音乐已暂停');
  });

  wishBtn.addEventListener('click', () => {
    toInput.value = state.to;
    msgInput.value = state.msg;
    sheet.hidden = false;
    hint.classList.add('hide');
  });

  cancelWish.addEventListener('click', () => {
    sheet.hidden = true;
  });

  saveWish.addEventListener('click', () => {
    state.to = toInput.value.trim().slice(0, 20);
    state.msg = msgInput.value.trim().slice(0, 90);
    renderWish();
    syncUrl();
    sheet.hidden = true;
    toast('专属祝福已生成');
  });

  shareBtn.addEventListener('click', async () => {
    const url = shareUrl();
    const ok = await copyText(url);
    if (ok) toast('链接已复制，发给 TA 吧');
    else window.prompt('复制下面的链接分享给朋友：', url);
  });

  document.addEventListener('pointerdown', (e) => {
    if (e.target === canvas) hint.classList.add('hide');
  });

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const now = performance.now();
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lx: e.clientX,
      ly: e.clientY,
      moved: 0,
      t: now,
      tm: now
    };
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) {}
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.lx;
    const dy = e.clientY - drag.ly;
    drag.lx = e.clientX;
    drag.ly = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    const now = performance.now();
    const dtMove = Math.max(0.008, (now - drag.tm) / 1000);
    drag.tm = now;
    yaw += dx * 0.0075;
    yawVel = clamp((dx * 0.0075) / dtMove, -4, 4);
    pitch = clamp(pitch + dy * 0.0035, -0.04, 0.5);
  });

  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (!cancelled && d.moved < 9 && performance.now() - d.t < 380) {
      spawnFirework(e.clientX, e.clientY, 1);
    }
  }

  canvas.addEventListener('pointerup', (e) => endDrag(e, false));
  canvas.addEventListener('pointercancel', (e) => endDrag(e, true));

  let last = performance.now();
  let time = 0;
  let started = false;

  function update(dt) {
    yaw += (AUTO_SPIN + yawVel) * dt;
    yawVel *= Math.exp(-dt * 1.6);
    updateFireworks(dt);
    if (introDone && fw.length === 0) {
      autoTimer -= dt;
      if (autoTimer <= 0) {
        spawnFirework(cx + rand(-0.34, 0.34) * U, cy - rand(0.22, 0.6) * U, 0.72);
        autoTimer = rand(4.5, 8.5);
      }
    }
  }

  function draw(t, dt) {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);

    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    drawStars(t);
    drawGround(cosP, sinP, t);
    drawTree(t, cosP, sinP);
    drawEmbers(t);
    drawStar(t, cosP, sinP);
    drawFireworks();
    drawSnow(t, dt);

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    const dt = started ? clamp((now - last) / 1000, 0.001, 0.05) : 0.016;
    last = now;
    started = true;
    time += dt;
    update(dt);
    draw(time, dt);
    requestAnimationFrame(frame);
  }

  resize();
  buildTree();
  buildAmbient();
  renderWish();

  window.addEventListener('resize', () => {
    resize();
    buildAmbient();
  });
  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      resize();
      buildAmbient();
    }, 200);
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) last = performance.now();
  });

  setTimeout(() => dismissIntro(false), 7000);

  requestAnimationFrame(frame);
})();
