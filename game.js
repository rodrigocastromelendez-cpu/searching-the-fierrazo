(() => {
  "use strict";

  /* ===================== CONSTANTS ===================== */
  const TILE = 32;
  const VIEW_W = 480, VIEW_H = 320;
  const ROWS = VIEW_H / TILE; // 10

  const GRAVITY = 1500;
  const JUMP_V = -560;
  const JUMP_CUT = 0.5;
  const MOVE_SPEED = 190;
  const FIERRAZO_MULT = 1.55;
  const FIERRAZO_JUMP_MULT = 1.1;
  const MAX_FALL = 900;
  const ACCEL = 1700, FRICTION = 2200, AIR_ACCEL = 900;
  const FIERRAZO_DURATION = 9;
  const INVULN_TIME = 1.3;

  const STORAGE_BEST = "fierrazo_best_v1";
  const STORAGE_SOUND = "fierrazo_sound_v1";

  /* ===================== LEVEL BUILDING ===================== */
  function coinLine(startCol, row, count, step = 1) {
    const out = [];
    for (let i = 0; i < count; i++) out.push({ col: startCol + i * step, row });
    return out;
  }

  function buildLevel(opts) {
    const cols = opts.width;
    const solid = Array.from({ length: ROWS }, () => new Array(cols).fill(0));
    const oneWay = Array.from({ length: ROWS }, () => new Array(cols).fill(0));
    const kind = Array.from({ length: ROWS }, () => new Array(cols).fill(null));

    // street (ground row)
    const groundRow = ROWS - 1;
    for (let c = 0; c < cols; c++) { solid[groundRow][c] = 1; kind[groundRow][c] = "street"; }
    (opts.pits || []).forEach(p => {
      for (let c = p.start; c < p.start + p.len; c++) { solid[groundRow][c] = 0; kind[groundRow][c] = null; }
    });

    (opts.dumpsters || []).forEach(d => {
      for (let c = d.x; c < d.x + d.w; c++) {
        solid[groundRow - 1][c] = 1; kind[groundRow - 1][c] = "dumpster-top";
      }
    });

    (opts.platforms || []).forEach(p => {
      for (let c = p.x; c < p.x + p.len; c++) {
        oneWay[p.y][c] = 1; kind[p.y][c] = p.kind || "ledge";
      }
    });

    const pickups = [];
    (opts.coins || []).forEach(pos => pickups.push({ type: "coin", col: pos.col, row: pos.row, taken: false }));
    (opts.fierrazo || []).forEach(pos => pickups.push({ type: "fierrazo", col: pos.col, row: pos.row, taken: false }));

    const ENEMY_SIZE = { paloma: [22, 16], rata: [24, 18], manzana: [34, 36] };
    const ENEMY_SPEED = { paloma: 70, rata: 55, manzana: 38 };
    const enemies = (opts.enemies || []).map(e => ({
      type: e.type,
      startX: e.x * TILE,
      startY: (e.yRow != null ? e.yRow : groundRow - 1) * TILE,
      x: e.x * TILE,
      y: (e.yRow != null ? e.yRow : groundRow - 1) * TILE,
      w: (ENEMY_SIZE[e.type] || ENEMY_SIZE.rata)[0],
      h: (ENEMY_SIZE[e.type] || ENEMY_SIZE.rata)[1],
      vx: (ENEMY_SPEED[e.type] || ENEMY_SPEED.rata) * (Math.random() < 0.5 ? -1 : 1),
      vy: 0,
      dir: 1,
      alive: true,
      range: (e.range || 4) * TILE,
      baseX: e.x * TILE,
      baseY: (e.yRow != null ? e.yRow : groundRow - 1) * TILE,
      t: Math.random() * 10,
      deathT: 0
    }));

    return {
      name: opts.name,
      cols, solid, oneWay, kind,
      widthPx: cols * TILE,
      start: { x: opts.startCol * TILE, y: (groundRow - 2) * TILE },
      pickups,
      enemiesData: enemies,
      flagX: opts.flagX * TILE,
      groundRow,
      palette: opts.palette
    };
  }

  const LEVELS = [
    buildLevel({
      name: "Callejón Trasero",
      width: 70,
      startCol: 2,
      palette: "alley",
      pits: [{ start: 16, len: 2 }, { start: 33, len: 3 }, { start: 52, len: 2 }],
      dumpsters: [{ x: 10, w: 1 }, { x: 24, w: 2 }, { x: 45, w: 1 }, { x: 60, w: 1 }],
      platforms: [
        { x: 12, y: 6, len: 3 }, { x: 28, y: 5, len: 4 },
        { x: 40, y: 6, len: 3 }, { x: 55, y: 6, len: 3 }
      ],
      coins: [
        ...coinLine(12, 5, 3), ...coinLine(28, 4, 4), ...coinLine(40, 5, 3),
        ...coinLine(55, 5, 3), ...coinLine(4, 8, 4), ...coinLine(63, 8, 3)
      ],
      fierrazo: [{ col: 29, row: 4 }],
      enemies: [
        { type: "rata", x: 20, range: 3 },
        { type: "rata", x: 46, range: 4 },
        { type: "paloma", x: 37, yRow: 4, range: 6 },
        { type: "paloma", x: 63, yRow: 3, range: 4 }
      ],
      flagX: 67
    }),
    buildLevel({
      name: "Escaleras de Incendio",
      width: 65,
      startCol: 2,
      palette: "fireescape",
      pits: [{ start: 20, len: 2 }, { start: 44, len: 2 }],
      dumpsters: [{ x: 8, w: 1 }, { x: 37, w: 1 }, { x: 58, w: 1 }],
      platforms: [
        { x: 12, y: 8, len: 2, kind: "fireescape" }, { x: 16, y: 7, len: 2, kind: "fireescape" },
        { x: 26, y: 6, len: 3, kind: "fireescape" }, { x: 31, y: 5, len: 2, kind: "fireescape" },
        { x: 34, y: 4, len: 2, kind: "fireescape" },
        { x: 47, y: 6, len: 3, kind: "fireescape" }, { x: 52, y: 5, len: 3, kind: "fireescape" },
        { x: 57, y: 6, len: 2, kind: "fireescape" }
      ],
      coins: [
        ...coinLine(12, 7, 2), ...coinLine(16, 6, 2), ...coinLine(26, 5, 3),
        ...coinLine(31, 4, 2), ...coinLine(47, 5, 3), ...coinLine(52, 4, 3), ...coinLine(57, 5, 2)
      ],
      fierrazo: [{ col: 35, row: 3 }],
      enemies: [
        { type: "rata", x: 14, range: 3 },
        { type: "rata", x: 49, range: 4 },
        { type: "paloma", x: 22, yRow: 3, range: 8 },
        { type: "paloma", x: 40, yRow: 2, range: 6 }
      ],
      flagX: 61
    }),
    buildLevel({
      name: "El Subterráneo",
      width: 75,
      startCol: 2,
      palette: "subway",
      pits: [{ start: 14, len: 2 }, { start: 28, len: 3 }, { start: 46, len: 2 }, { start: 60, len: 3 }],
      dumpsters: [{ x: 9, w: 1 }, { x: 22, w: 2 }, { x: 38, w: 1 }, { x: 53, w: 2 }, { x: 68, w: 1 }],
      platforms: [
        { x: 18, y: 6, len: 2, kind: "subway" }, { x: 33, y: 6, len: 3, kind: "subway" },
        { x: 41, y: 6, len: 2, kind: "subway" }, { x: 51, y: 6, len: 2, kind: "subway" },
        { x: 65, y: 6, len: 3, kind: "subway" }
      ],
      coins: [
        ...coinLine(18, 5, 2), ...coinLine(33, 5, 3), ...coinLine(41, 5, 2),
        ...coinLine(51, 5, 2), ...coinLine(65, 5, 3), ...coinLine(4, 8, 4)
      ],
      fierrazo: [{ col: 34, row: 5 }, { col: 66, row: 5 }],
      enemies: [
        { type: "rata", x: 11, range: 3 },
        { type: "rata", x: 24, range: 2 },
        { type: "rata", x: 55, range: 4 },
        { type: "paloma", x: 18, yRow: 3, range: 6 },
        { type: "paloma", x: 42, yRow: 2, range: 8 },
        { type: "paloma", x: 66, yRow: 3, range: 6 },
        { type: "manzana", x: 70, range: 1 }
      ],
      flagX: 72
    })
  ];

  /* ===================== DOM ===================== */
  const els = {
    screenMenu: document.getElementById("screen-menu"),
    screenGame: document.getElementById("screen-game"),
    screenPause: document.getElementById("screen-pause"),
    screenLevelClear: document.getElementById("screen-levelclear"),
    screenWin: document.getElementById("screen-win"),
    screenGameover: document.getElementById("screen-gameover"),
    board: document.getElementById("board"),
    heroCanvas: document.getElementById("hero-canvas"),
    hudLives: document.getElementById("hud-lives"),
    hudCoins: document.getElementById("hud-coins"),
    hudLevel: document.getElementById("hud-level"),
    fierrazoBanner: document.getElementById("fierrazo-banner"),
    bestLabel: document.getElementById("best-score-label"),
    btnPlay: document.getElementById("btn-play"),
    btnPause: document.getElementById("btn-pause"),
    btnResume: document.getElementById("btn-resume"),
    btnQuitPause: document.getElementById("btn-quit-pause"),
    btnNextLevel: document.getElementById("btn-next-level"),
    btnWinMenu: document.getElementById("btn-win-menu"),
    btnRetry: document.getElementById("btn-retry"),
    btnMenu: document.getElementById("btn-menu"),
    btnSound: document.getElementById("btn-sound"),
    btnInstallHelp: document.getElementById("btn-install-help"),
    levelClearLine: document.getElementById("levelclear-line"),
    levelClearCoins: document.getElementById("levelclear-coins"),
    levelClearLives: document.getElementById("levelclear-lives"),
    winScore: document.getElementById("win-score"),
    winBest: document.getElementById("win-best"),
    finalScore: document.getElementById("final-score"),
    finalBest: document.getElementById("final-best"),
    gameoverLine: document.getElementById("gameover-line"),
    tLeft: document.getElementById("t-left"),
    tRight: document.getElementById("t-right"),
    tJump: document.getElementById("t-jump")
  };
  const ctx = els.board.getContext("2d");
  const heroCtx = els.heroCanvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  heroCtx.imageSmoothingEnabled = false;

  const DEATH_LINES = [
    "El fierrazo se te acabó en el peor momento.",
    "El callejón te ganó esta vez.",
    "Cuidado con las ratas del barrio.",
    "Te faltó turbo de fierrazo."
  ];

  /* ===================== STATE ===================== */
  const state = {
    running: false,
    paused: false,
    levelIndex: 0,
    level: null,
    lives: 3,
    coins: 0,
    score: 0,
    soundOn: true,
    keys: { left: false, right: false, jump: false },
    camX: 0,
    particles: [],
    player: null
  };

  function loadPrefs() {
    try {
      const s = localStorage.getItem(STORAGE_SOUND);
      state.soundOn = s === null ? true : s === "1";
      els.bestLabel.textContent = localStorage.getItem(STORAGE_BEST) || "0";
      els.btnSound.textContent = state.soundOn ? "🔊 Sonido: ON" : "🔈 Sonido: OFF";
    } catch (e) {}
  }
  function saveBest() {
    try {
      const best = parseInt(localStorage.getItem(STORAGE_BEST) || "0", 10);
      if (state.score > best) localStorage.setItem(STORAGE_BEST, String(state.score));
    } catch (e) {}
  }

  /* ===================== SOUND ===================== */
  let actx = null;
  function ensureAudio() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } }
  function beep(freq, dur, type, vol) {
    if (!state.soundOn || !actx) return;
    const t0 = actx.currentTime;
    const osc = actx.createOscillator();
    const gain = actx.createGain();
    osc.type = type || "square";
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain); gain.connect(actx.destination);
    osc.start(t0); osc.stop(t0 + dur);
  }
  const sfx = {
    jump: () => beep(520, 0.12, "square", 0.12),
    coin: () => { beep(880, 0.08, "square", 0.1); beep(1180, 0.08, "square", 0.08); },
    stomp: () => beep(160, 0.15, "sawtooth", 0.14),
    power: () => { beep(300, 0.09, "triangle", 0.15); beep(500, 0.09, "triangle", 0.15); beep(700, 0.15, "triangle", 0.15); },
    hurt: () => beep(140, 0.25, "sawtooth", 0.16),
    clear: () => { beep(523, 0.1, "square", 0.14); beep(659, 0.1, "square", 0.14); beep(784, 0.2, "square", 0.14); }
  };

  /* ===================== PARTICLES ===================== */
  function spawnParticles(x, y, color, count, spread) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * (spread || 160),
        vy: -Math.random() * 180 - 40,
        life: 0.5 + Math.random() * 0.3,
        maxLife: 0.8,
        color,
        size: 2 + Math.random() * 2
      });
    }
  }
  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.vy += 700 * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
  }
  function renderParticles() {
    state.particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - state.camX), Math.round(p.y), p.size, p.size);
    });
    ctx.globalAlpha = 1;
  }

  /* ===================== COLLISION ===================== */
  function isSolid(level, col, row) {
    if (col < 0 || col >= level.cols) return true;
    if (row < 0) return false;
    if (row >= ROWS) return false;
    return level.solid[row][col] === 1;
  }
  function isOneWay(level, col, row) {
    if (col < 0 || col >= level.cols || row < 0 || row >= ROWS) return false;
    return level.oneWay[row][col] === 1;
  }
  function resolveHorizontal(level, ent) {
    const top = Math.floor(ent.y / TILE);
    const bottom = Math.floor((ent.y + ent.h - 1) / TILE);
    const left = Math.floor(ent.x / TILE);
    const right = Math.floor((ent.x + ent.w - 1) / TILE);
    for (let row = top; row <= bottom; row++) {
      for (let col = left; col <= right; col++) {
        if (!isSolid(level, col, row)) continue;
        const tileLeft = col * TILE, tileRight = tileLeft + TILE;
        if (ent.vx > 0) { ent.x = tileLeft - ent.w; ent.vx = 0; }
        else if (ent.vx < 0) { ent.x = tileRight; ent.vx = 0; }
      }
    }
  }
  function resolveVertical(level, ent, prevBottom) {
    const left = Math.floor(ent.x / TILE);
    const right = Math.floor((ent.x + ent.w - 1) / TILE);
    const top = Math.floor(ent.y / TILE);
    const bottom = Math.floor((ent.y + ent.h - 1) / TILE);
    for (let row = top; row <= bottom; row++) {
      for (let col = left; col <= right; col++) {
        const tileTop = row * TILE, tileBottom = tileTop + TILE;
        if (isSolid(level, col, row)) {
          if (ent.vy > 0) { ent.y = tileTop - ent.h; ent.vy = 0; ent.onGround = true; }
          else if (ent.vy < 0) { ent.y = tileBottom; ent.vy = 0; }
        } else if (isOneWay(level, col, row)) {
          if (ent.vy > 0 && prevBottom <= tileTop + 1) { ent.y = tileTop - ent.h; ent.vy = 0; ent.onGround = true; }
        }
      }
    }
  }
  function probeGround(level, ent) {
    const left = Math.floor(ent.x / TILE);
    const right = Math.floor((ent.x + ent.w - 1) / TILE);
    const row = Math.floor((ent.y + ent.h + 1) / TILE);
    for (let col = left; col <= right; col++) if (isSolid(level, col, row) || isOneWay(level, col, row)) return true;
    return false;
  }
  function moveToward(cur, target, delta) {
    if (cur < target) return Math.min(cur + delta, target);
    if (cur > target) return Math.max(cur - delta, target);
    return cur;
  }

  /* ===================== PLAYER DRAW ===================== */
  function drawFierro(g, px, py, w, h, facing, walkPhase, onGround, vy, fierrazo, invuln, blink) {
    g.save();
    g.translate(px + w / 2, py + h / 2);
    if (facing < 0) g.scale(-1, 1);
    g.translate(-w / 2, -h / 2);
    if (invuln && blink) { g.restore(); return; }

    const legSwing = onGround ? Math.sin(walkPhase) * (w * 0.16) : 0;
    const bob = onGround ? Math.abs(Math.sin(walkPhase)) * 1.5 : 0;

    const headH = h * 0.42;
    const bodyTop = headH - 2;
    const bodyH = h - bodyTop;

    // legs
    g.fillStyle = "#22283a";
    if (!onGround) {
      g.fillRect(w * 0.18, h - h * 0.28, w * 0.28, h * 0.28);
      g.fillRect(w * 0.54, h - h * 0.28, w * 0.28, h * 0.28);
    } else {
      g.fillRect(w * 0.18 + legSwing, h - h * 0.28 + bob, w * 0.28, h * 0.28 - bob);
      g.fillRect(w * 0.54 - legSwing, h - h * 0.28 + bob, w * 0.28, h * 0.28 - bob);
    }
    // shoes
    g.fillStyle = "#0c0a10";
    g.fillRect(w * 0.16 + legSwing, h - 3, w * 0.32, 3);
    g.fillRect(w * 0.52 - legSwing, h - 3, w * 0.32, 3);

    // torso (black tee)
    g.fillStyle = fierrazo ? "#1c1730" : "#141018";
    g.fillRect(w * 0.12, bodyTop, w * 0.76, bodyH * 0.72);

    // arms
    g.fillStyle = "#c98f6b";
    const armY = bodyTop + 2;
    g.fillRect(w * 0.02, armY, w * 0.14, bodyH * 0.45);
    g.fillRect(w * 0.84, armY, w * 0.14, bodyH * 0.45);

    // ponytail (behind head)
    g.fillStyle = "#3c2a1e";
    g.fillRect(w * 0.72, headH * 0.35, w * 0.14, headH * 0.85);

    // head / face
    g.fillStyle = "#c98f6b";
    g.fillRect(w * 0.14, headH * 0.18, w * 0.72, headH * 0.82);

    // beard shading
    g.fillStyle = "rgba(60,42,30,0.55)";
    g.fillRect(w * 0.18, headH * 0.62, w * 0.64, headH * 0.36);

    // beanie
    g.fillStyle = "#17151f";
    g.fillRect(w * 0.1, 0, w * 0.8, headH * 0.42);
    g.fillStyle = "#282438";
    g.fillRect(w * 0.08, headH * 0.3, w * 0.84, headH * 0.16);
    g.fillStyle = "#7f5af0";
    g.fillRect(w * 0.36, headH * 0.05, w * 0.22, headH * 0.12);

    // eyes
    const eyeY = headH * 0.5;
    if (fierrazo) {
      g.fillStyle = "#0a0812";
      g.beginPath(); g.ellipse(w * 0.34, eyeY, w * 0.08, headH * 0.13, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(w * 0.62, eyeY, w * 0.08, headH * 0.13, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(184,146,255,0.7)"; g.lineWidth = 1;
      g.beginPath(); g.ellipse(w * 0.34, eyeY, w * 0.09, headH * 0.15, 0, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.ellipse(w * 0.62, eyeY, w * 0.09, headH * 0.15, 0, 0, Math.PI * 2); g.stroke();
    } else {
      g.fillStyle = "#fff";
      g.fillRect(w * 0.28, eyeY - 2, 5, 5);
      g.fillRect(w * 0.58, eyeY - 2, 5, 5);
      g.fillStyle = "#1c1a24";
      g.fillRect(w * 0.30, eyeY - 1, 2.5, 2.5);
      g.fillRect(w * 0.60, eyeY - 1, 2.5, 2.5);
    }

    // piercings
    g.fillStyle = "#e6e6e6";
    g.fillRect(w * 0.22, headH * 0.3, 2, 2);       // eyebrow
    g.fillRect(w * 0.46, headH * 0.72, 2, 2);      // septum
    g.fillRect(w * 0.40, headH * 0.92, 2, 2);      // lip
    g.fillStyle = "#0c0a10";
    g.beginPath(); g.arc(w * 0.88, headH * 0.5, 2.5, 0, Math.PI * 2); g.fill(); // ear gauge

    g.restore();
  }

  /* ===================== ENEMY DRAW ===================== */
  function drawRata(g, x, y, w, h, dir, t) {
    const bob = Math.abs(Math.sin(t * 10)) * 1.5;
    g.save();
    g.translate(x, y - bob);
    g.fillStyle = "#6b5748";
    g.fillRect(0, h * 0.25, w, h * 0.6);
    g.beginPath(); g.ellipse(dir > 0 ? w * 0.9 : w * 0.1, h * 0.4, w * 0.18, h * 0.22, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#4a3a2e";
    g.beginPath(); g.arc(w * 0.2, h * 0.15, 3, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(w * 0.4, h * 0.1, 3, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#4a3a2e"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(dir > 0 ? 0 : w, h * 0.5); g.quadraticCurveTo(dir > 0 ? -w * 0.4 : w * 1.4, h * 0.3, dir > 0 ? -w * 0.5 : w * 1.5, h * 0.6); g.stroke();
    g.fillStyle = "#100c14";
    g.fillRect(dir > 0 ? w * 0.75 : w * 0.15, h * 0.32, 2, 2);
    g.restore();
  }
  function drawPaloma(g, x, y, w, h, t) {
    const flap = Math.sin(t * 14) * (h * 0.35);
    g.save();
    g.translate(x, y);
    g.fillStyle = "#9a9aa8";
    g.beginPath(); g.ellipse(w * 0.5, h * 0.5, w * 0.42, h * 0.4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#c7c7d4";
    g.beginPath(); g.moveTo(w * 0.5, h * 0.3); g.quadraticCurveTo(w * 0.1, h * 0.5 - flap, w * 0.15, h * 0.1); g.closePath(); g.fill();
    g.fillStyle = "#7f5af0";
    g.beginPath(); g.arc(w * 0.82, h * 0.3, w * 0.18, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ff9f1c";
    g.beginPath(); g.moveTo(w * 0.97, h * 0.28); g.lineTo(w * 1.1, h * 0.33); g.lineTo(w * 0.97, h * 0.38); g.closePath(); g.fill();
    g.restore();
  }
  function drawManzana(g, x, y, w, h, dir, t) {
    const bob = Math.abs(Math.sin(t * 6)) * 2;
    g.save();
    g.translate(x, y - bob);
    // legs
    g.fillStyle = "#141018";
    g.fillRect(w * 0.2, h * 0.78, w * 0.22, h * 0.22);
    g.fillRect(w * 0.58, h * 0.78, w * 0.22, h * 0.22);
    // body
    g.fillStyle = "#241f30";
    g.fillRect(w * 0.1, h * 0.42, w * 0.8, h * 0.4);
    // arms
    g.fillStyle = "#3a2418";
    g.fillRect(w * -0.02, h * 0.46, w * 0.14, h * 0.3);
    g.fillRect(w * 0.88, h * 0.46, w * 0.14, h * 0.3);
    // head (round, apple-shaped)
    g.fillStyle = "#3a2418";
    g.beginPath(); g.ellipse(w * 0.5, h * 0.28, w * 0.36, h * 0.28, 0, 0, Math.PI * 2); g.fill();
    // stem + leaf
    g.strokeStyle = "#4a2f1c"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(w * 0.5, h * 0.02); g.lineTo(w * 0.5, -h * 0.06); g.stroke();
    g.fillStyle = "#4ade80";
    g.beginPath(); g.ellipse(w * 0.6, -h * 0.02, w * 0.1, h * 0.05, -0.5, 0, Math.PI * 2); g.fill();
    // glowing eyes
    g.fillStyle = "#ff9f1c";
    g.beginPath(); g.arc(dir > 0 ? w * 0.42 : w * 0.58, h * 0.26, 2.6, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(dir > 0 ? w * 0.6 : w * 0.4, h * 0.26, 2.6, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  /* ===================== PICKUP / FLAG DRAW ===================== */
  function drawCoin(g, x, y, t) {
    const squish = Math.abs(Math.cos(t * 4));
    g.save();
    g.translate(x + TILE / 2, y + TILE / 2);
    g.scale(squish * 0.8 + 0.2, 1);
    g.fillStyle = "#ffd24a";
    g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#a8720f"; g.lineWidth = 1.5;
    g.beginPath(); g.arc(0, 0, 8, 0, Math.PI * 2); g.stroke();
    g.restore();
  }
  function drawFierrazoBag(g, x, y, t) {
    const float = Math.sin(t * 3) * 3;
    g.save();
    g.translate(x + TILE / 2, y + TILE / 2 + float);
    g.fillStyle = "#f4f4f8";
    g.fillRect(-9, -10, 18, 20);
    g.strokeStyle = "#9a94a8"; g.lineWidth = 1;
    g.strokeRect(-9, -10, 18, 20);
    g.fillStyle = "#7f5af0";
    g.font = "bold 7px sans-serif";
    g.textAlign = "center";
    g.fillText("FRZ", 0, 3);
    g.fillStyle = "#d8d4e0";
    g.fillRect(-9, -13, 18, 4);
    g.restore();
  }
  function drawFlag(g, x, groundY) {
    g.save();
    g.fillStyle = "#3a3548";
    g.fillRect(x + TILE * 0.45, groundY - TILE * 7, 4, TILE * 7);
    g.fillStyle = "#ff9f1c";
    g.beginPath();
    g.moveTo(x + TILE * 0.45 + 4, groundY - TILE * 7 + 6);
    g.lineTo(x + TILE * 0.45 + 26, groundY - TILE * 7 + 14);
    g.lineTo(x + TILE * 0.45 + 4, groundY - TILE * 7 + 22);
    g.closePath(); g.fill();
    g.fillStyle = "rgba(127,90,240,0.25)";
    g.beginPath(); g.arc(x + TILE * 0.5, groundY - TILE * 3, TILE * 1.6, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  /* ===================== BACKGROUND ===================== */
  const PALETTES = {
    alley: { sky1: "#241f36", sky2: "#150f22", wall: "#2c2438", window: "#7f5af0" },
    fireescape: { sky1: "#1e2438", sky2: "#0f1220", wall: "#26304a", window: "#ff9f1c" },
    subway: { sky1: "#151222", sky2: "#0a0812", wall: "#221c2e", window: "#4ade80" }
  };
  function renderBackground(level) {
    const pal = PALETTES[level.palette] || PALETTES.alley;
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, pal.sky1);
    grad.addColorStop(1, pal.sky2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    const parX = state.camX * 0.4;
    ctx.fillStyle = pal.wall;
    ctx.fillRect(0, VIEW_H - 9 * TILE, VIEW_W, 9 * TILE);
    const startBrick = Math.floor(parX / 40) - 1;
    for (let i = startBrick; i < startBrick + 16; i++) {
      const bx = i * 40 - parX;
      for (let row = 0; row < 6; row++) {
        const off = row % 2 === 0 ? 0 : 20;
        ctx.fillStyle = "rgba(0,0,0,0.15)";
        ctx.fillRect(bx + off, VIEW_H - 9 * TILE + row * 30, 38, 28);
      }
    }
    const startWin = Math.floor(parX / 90) - 1;
    for (let i = startWin; i < startWin + 8; i++) {
      const wx = i * 90 - parX + 20;
      const lit = (i * 7919) % 3 !== 0;
      ctx.fillStyle = lit ? pal.window : "#0c0a14";
      ctx.globalAlpha = lit ? 0.55 : 0.8;
      ctx.fillRect(wx, 40 + (i % 3) * 18, 26, 34);
      ctx.globalAlpha = 1;
    }
  }

  /* ===================== TILE DRAW ===================== */
  function renderTiles(level) {
    const colStart = Math.max(0, Math.floor(state.camX / TILE) - 1);
    const colEnd = Math.min(level.cols - 1, colStart + Math.ceil(VIEW_W / TILE) + 2);
    for (let row = 0; row < ROWS; row++) {
      for (let col = colStart; col <= colEnd; col++) {
        const k = level.kind[row][col];
        if (!k) continue;
        const x = col * TILE - state.camX, y = row * TILE;
        drawTile(k, x, y);
      }
    }
  }
  function drawTile(kind, x, y) {
    switch (kind) {
      case "street":
        ctx.fillStyle = "#1c1826"; ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = "#2c2638"; ctx.fillRect(x, y, TILE, 5);
        ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(x + 4, y + 14, 6, 6);
        break;
      case "dumpster-top":
        ctx.fillStyle = "#2e4a2e"; ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = "#1f331f"; ctx.fillRect(x, y, TILE, 8);
        ctx.strokeStyle = "#152315"; ctx.lineWidth = 1;
        ctx.strokeRect(x + 2, y + 10, TILE - 4, TILE - 14);
        break;
      case "ledge":
        ctx.fillStyle = "#6b3232"; ctx.fillRect(x, y, TILE, TILE);
        ctx.fillStyle = "rgba(255,255,255,0.08)"; ctx.fillRect(x, y, TILE, 4);
        ctx.strokeStyle = "#4a1f1f"; ctx.lineWidth = 1; ctx.strokeRect(x + 1, y + 5, TILE - 2, 8);
        break;
      case "fireescape":
        ctx.fillStyle = "#2a3550"; ctx.fillRect(x, y, TILE, 6);
        ctx.strokeStyle = "#40507a"; ctx.lineWidth = 1;
        for (let i = 0; i < TILE; i += 6) { ctx.beginPath(); ctx.moveTo(x + i, y); ctx.lineTo(x + i, y + 6); ctx.stroke(); }
        break;
      case "subway":
        ctx.fillStyle = "#26304a"; ctx.fillRect(x, y, TILE, TILE * 0.3);
        ctx.strokeStyle = "#3a4a6a"; ctx.strokeRect(x, y, TILE, TILE * 0.3);
        break;
    }
  }

  /* ===================== GAME SETUP ===================== */
  function startGame() {
    ensureAudio();
    state.levelIndex = 0;
    state.lives = 3;
    state.coins = 0;
    state.score = 0;
    loadLevel(0);
    showScreen("game");
    state.running = true;
    state.paused = false;
  }
  function loadLevel(i) {
    const level = LEVELS[i];
    level.pickups.forEach(p => p.taken = false);
    level.enemiesData.forEach(e => { e.alive = true; e.x = e.startX; e.y = e.startY; e.deathT = 0; });
    state.level = level;
    state.enemies = level.enemiesData;
    state.player = {
      x: level.start.x, y: level.start.y, w: 20, h: 30,
      vx: 0, vy: 0, onGround: false, facing: 1,
      walkPhase: 0, fierrazo: false, fierrazoTimer: 0,
      invuln: 0, dead: false, cleared: false
    };
    state.camX = 0;
    state.particles = [];
    els.hudLevel.textContent = level.name;
    els.fierrazoBanner.classList.add("hidden");
    updateHud();
  }
  function updateHud() {
    els.hudLives.textContent = state.lives;
    els.hudCoins.textContent = state.coins;
  }

  /* ===================== UPDATE ===================== */
  function respawnPlayer() {
    const p = state.player;
    p.x = state.level.start.x; p.y = state.level.start.y;
    p.vx = 0; p.vy = 0; p.fierrazo = false; p.fierrazoTimer = 0;
    p.invuln = INVULN_TIME;
    state.camX = 0;
  }
  function loseLife() {
    state.lives--;
    updateHud();
    if (state.lives <= 0) { gameOver(); return; }
    sfx.hurt();
    respawnPlayer();
  }
  function gameOver() {
    state.running = false;
    saveBest();
    els.finalScore.textContent = state.score;
    els.finalBest.textContent = localStorage.getItem(STORAGE_BEST) || "0";
    els.gameoverLine.textContent = DEATH_LINES[Math.floor(Math.random() * DEATH_LINES.length)];
    showOverlay("gameover");
  }
  function levelClear() {
    state.running = false;
    sfx.clear();
    spawnParticles(state.player.x, state.player.y, "#ff9f1c", 24, 220);
    if (state.levelIndex >= LEVELS.length - 1) {
      saveBest();
      els.winScore.textContent = state.score;
      els.winBest.textContent = localStorage.getItem(STORAGE_BEST) || "0";
      showOverlay("win");
    } else {
      els.levelClearLine.textContent = "Rumbo al siguiente callejón...";
      els.levelClearCoins.textContent = state.coins;
      els.levelClearLives.textContent = state.lives;
      showOverlay("levelclear");
    }
  }

  function updatePlayer(dt) {
    const p = state.player;
    const level = state.level;
    if (p.dead || p.cleared) return;

    if (p.invuln > 0) p.invuln -= dt;
    if (p.fierrazo) {
      p.fierrazoTimer -= dt;
      if (p.fierrazoTimer <= 0) { p.fierrazo = false; els.fierrazoBanner.classList.add("hidden"); }
    }

    const speed = MOVE_SPEED * (p.fierrazo ? FIERRAZO_MULT : 1);
    let target = 0;
    if (state.keys.left) { target = -speed; p.facing = -1; }
    if (state.keys.right) { target = speed; p.facing = 1; }
    const rate = p.onGround ? (target !== 0 ? ACCEL : FRICTION) : AIR_ACCEL;
    p.vx = moveToward(p.vx, target, rate * dt);

    if (state.keys.jump && p.onGround) {
      p.vy = JUMP_V * (p.fierrazo ? FIERRAZO_JUMP_MULT : 1);
      p.onGround = false;
      sfx.jump();
      spawnParticles(p.x + p.w / 2, p.y + p.h, "#c9c9d8", 5, 90);
    }
    if (!state.keys.jump && p.vy < JUMP_V * JUMP_CUT) p.vy = JUMP_V * JUMP_CUT;

    p.vy += GRAVITY * dt;
    if (p.vy > MAX_FALL) p.vy = MAX_FALL;

    const wasOnGround = p.onGround;
    p.x += p.vx * dt;
    resolveHorizontal(level, p);
    p.onGround = false;
    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    resolveVertical(level, p, prevBottom);
    if (!p.onGround && p.vy >= 0 && probeGround(level, p)) { p.onGround = true; p.vy = 0; }
    if (p.onGround && !wasOnGround) spawnParticles(p.x + p.w / 2, p.y + p.h, "#9a94a8", 4, 80);

    if (Math.abs(p.vx) > 4 && p.onGround) p.walkPhase += dt * 14;

    if (p.x < 0) p.x = 0;
    if (p.x > level.widthPx - p.w) p.x = level.widthPx - p.w;

    if (p.y > VIEW_H + 60) { loseLife(); return; }

    // pickups
    level.pickups.forEach(item => {
      if (item.taken) return;
      const ix = item.col * TILE, iy = item.row * TILE;
      if (p.x < ix + TILE - 6 && p.x + p.w > ix + 6 && p.y < iy + TILE - 4 && p.y + p.h > iy + 4) {
        item.taken = true;
        if (item.type === "coin") {
          state.coins++; state.score += 10; sfx.coin();
          spawnParticles(ix + TILE / 2, iy + TILE / 2, "#ffd24a", 6, 100);
        } else {
          p.fierrazo = true; p.fierrazoTimer = FIERRAZO_DURATION; state.score += 20;
          sfx.power();
          els.fierrazoBanner.classList.remove("hidden");
          spawnParticles(ix + TILE / 2, iy + TILE / 2, "#f4f4f8", 16, 180);
        }
        updateHud();
      }
    });

    // enemies
    state.enemies.forEach(e => {
      if (!e.alive) return;
      if (p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y) {
        const stomping = p.vy > 40 && (p.y + p.h - e.y) < e.h * 0.6;
        if (stomping) {
          e.alive = false; e.deathT = 0.4;
          p.vy = JUMP_V * (e.type === "manzana" ? 0.75 : 0.6);
          state.score += e.type === "manzana" ? 100 : 50; sfx.stomp();
          spawnParticles(e.x + e.w / 2, e.y + e.h / 2, "#3a2418", e.type === "manzana" ? 14 : 8, 140);
        } else if (p.invuln <= 0) {
          loseLife();
        }
      }
    });

    // flag
    if (p.x + p.w > level.flagX && p.x < level.flagX + TILE) {
      p.cleared = true;
      levelClear();
    }
  }

  function updateEnemies(dt) {
    const level = state.level;
    state.enemies.forEach(e => {
      e.t += dt;
      if (!e.alive) { if (e.deathT > 0) e.deathT -= dt; return; }
      if (e.type === "rata" || e.type === "manzana") {
        e.vy += GRAVITY * dt; if (e.vy > MAX_FALL) e.vy = MAX_FALL;
        const dir = e.vx >= 0 ? 1 : -1;
        const aheadCol = Math.floor((e.x + (dir > 0 ? e.w + 2 : -2)) / TILE);
        const footRow = Math.floor((e.y + e.h + 1) / TILE);
        if (!isSolid(level, aheadCol, footRow)) e.vx *= -1;
        if (Math.abs(e.x - e.baseX) > e.range) e.vx = e.baseX > e.x ? Math.abs(e.vx) : -Math.abs(e.vx);
        e.x += e.vx * dt;
        resolveHorizontal(level, e);
        e.onGround = false;
        const prevBottom = e.y + e.h;
        e.y += e.vy * dt;
        resolveVertical(level, e, prevBottom);
      } else if (e.type === "paloma") {
        const prog = (Math.sin(e.t * 1.4) + 1) / 2;
        e.x = e.baseX + prog * e.range;
        e.y = e.baseY + Math.sin(e.t * 3) * 12;
      }
    });
  }

  function updateCamera() {
    const level = state.level;
    let target = state.player.x - VIEW_W / 2;
    target = Math.max(0, Math.min(target, level.widthPx - VIEW_W));
    state.camX += (target - state.camX) * 0.15;
  }

  /* ===================== RENDER ===================== */
  function render() {
    const level = state.level;
    if (!level) return;
    renderBackground(level);
    renderTiles(level);
    drawFlag(ctx, level.flagX - state.camX, ROWS * TILE);

    level.pickups.forEach(item => {
      if (item.taken) return;
      const x = item.col * TILE - state.camX, y = item.row * TILE;
      if (x < -TILE || x > VIEW_W + TILE) return;
      if (item.type === "coin") drawCoin(ctx, x, y, performance.now() / 1000 + item.col);
      else drawFierrazoBag(ctx, x, y, performance.now() / 1000 + item.col);
    });

    state.enemies.forEach(e => {
      const x = e.x - state.camX;
      if (x < -TILE * 2 || x > VIEW_W + TILE * 2) return;
      const dir = e.vx >= 0 ? 1 : -1;
      if (!e.alive) {
        if (e.deathT > 0) {
          ctx.globalAlpha = Math.max(0, e.deathT / 0.4);
          if (e.type === "paloma") drawPaloma(ctx, x, e.y + (0.4 - e.deathT) * 20, e.w, e.h, 0);
          else if (e.type === "manzana") drawManzana(ctx, x, e.y + (0.4 - e.deathT) * 20, e.w, e.h, dir, 0);
          else drawRata(ctx, x, e.y + (0.4 - e.deathT) * 20, e.w, e.h, dir, 0);
          ctx.globalAlpha = 1;
        }
        return;
      }
      if (e.type === "rata") drawRata(ctx, x, e.y, e.w, e.h, dir, e.t);
      else if (e.type === "manzana") drawManzana(ctx, x, e.y, e.w, e.h, dir, e.t);
      else drawPaloma(ctx, x, e.y, e.w, e.h, e.t);
    });

    const p = state.player;
    const blink = Math.floor(p.invuln * 12) % 2 === 0;
    drawFierro(ctx, p.x - state.camX, p.y, p.w, p.h, p.facing, p.walkPhase, p.onGround, p.vy, p.fierrazo, p.invuln > 0, blink);

    renderParticles();
  }

  function renderHero() {
    heroCtx.clearRect(0, 0, 96, 96);
    const t = performance.now() / 1000;
    drawFierro(heroCtx, 8, 4, 48, 68, 1, t * 3, true, 0, Math.sin(t * 0.8) > 0.3, false);
  }

  /* ===================== MAIN LOOP ===================== */
  let lastT = null;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (lastT == null) lastT = ts;
    let dt = (ts - lastT) / 1000;
    lastT = ts;
    dt = Math.min(dt, 1 / 30);

    if (!els.screenMenu.classList.contains("hidden")) { renderHero(); return; }
    if (!state.running || state.paused) return;

    updatePlayer(dt);
    if (!state.player.cleared && !state.player.dead) updateEnemies(dt);
    updateCamera();
    updateParticles(dt);
    render();
  }
  requestAnimationFrame(loop);

  /* ===================== SCREENS ===================== */
  function showScreen(name) {
    els.screenMenu.classList.toggle("hidden", name !== "menu");
    els.screenGame.classList.toggle("hidden", name !== "game");
    hideOverlays();
  }
  function hideOverlays() {
    els.screenPause.classList.add("hidden");
    els.screenLevelClear.classList.add("hidden");
    els.screenWin.classList.add("hidden");
    els.screenGameover.classList.add("hidden");
  }
  function showOverlay(name) {
    hideOverlays();
    if (name === "pause") els.screenPause.classList.remove("hidden");
    if (name === "levelclear") els.screenLevelClear.classList.remove("hidden");
    if (name === "win") els.screenWin.classList.remove("hidden");
    if (name === "gameover") els.screenGameover.classList.remove("hidden");
  }

  /* ===================== INPUT ===================== */
  window.addEventListener("keydown", e => {
    if (["ArrowLeft", "a", "A"].includes(e.key)) state.keys.left = true;
    if (["ArrowRight", "d", "D"].includes(e.key)) state.keys.right = true;
    if (["ArrowUp", "w", "W", " "].includes(e.key)) { state.keys.jump = true; e.preventDefault(); }
    if (e.key === "Escape") togglePause();
  });
  window.addEventListener("keyup", e => {
    if (["ArrowLeft", "a", "A"].includes(e.key)) state.keys.left = false;
    if (["ArrowRight", "d", "D"].includes(e.key)) state.keys.right = false;
    if (["ArrowUp", "w", "W", " "].includes(e.key)) state.keys.jump = false;
  });

  function bindHold(el, onDown, onUp) {
    const down = ev => { ev.preventDefault(); onDown(); };
    const up = ev => { ev.preventDefault(); onUp(); };
    el.addEventListener("touchstart", down, { passive: false });
    el.addEventListener("touchend", up, { passive: false });
    el.addEventListener("touchcancel", up, { passive: false });
    el.addEventListener("mousedown", down);
    el.addEventListener("mouseup", up);
    el.addEventListener("mouseleave", up);
  }
  bindHold(els.tLeft, () => state.keys.left = true, () => state.keys.left = false);
  bindHold(els.tRight, () => state.keys.right = true, () => state.keys.right = false);
  bindHold(els.tJump, () => state.keys.jump = true, () => state.keys.jump = false);

  function togglePause() {
    if (!state.running) return;
    state.paused = !state.paused;
    if (state.paused) showOverlay("pause"); else hideOverlays();
  }

  /* ===================== BUTTONS ===================== */
  els.btnPlay.addEventListener("click", startGame);
  els.btnPause.addEventListener("click", togglePause);
  els.btnResume.addEventListener("click", togglePause);
  els.btnQuitPause.addEventListener("click", () => { state.running = false; state.paused = false; showScreen("menu"); });
  els.btnNextLevel.addEventListener("click", () => {
    state.levelIndex++;
    loadLevel(state.levelIndex);
    hideOverlays();
    state.running = true;
  });
  els.btnWinMenu.addEventListener("click", () => showScreen("menu"));
  els.btnRetry.addEventListener("click", () => {
    state.levelIndex = 0; state.lives = 3; state.coins = 0; state.score = 0;
    loadLevel(0); hideOverlays(); state.running = true;
  });
  els.btnMenu.addEventListener("click", () => showScreen("menu"));
  els.btnSound.addEventListener("click", () => {
    state.soundOn = !state.soundOn;
    try { localStorage.setItem(STORAGE_SOUND, state.soundOn ? "1" : "0"); } catch (e) {}
    els.btnSound.textContent = state.soundOn ? "🔊 Sonido: ON" : "🔈 Sonido: OFF";
  });
  els.btnInstallHelp.addEventListener("click", () => {
    alert("En Safari (iPhone): tocá el botón Compartir y elegí \"Agregar a pantalla de inicio\".");
  });

  loadPrefs();
})();
