/* Atao Final 1 — estados de juego, oleadas, HUD y pegamento con el DOM. */
(() => {
  "use strict";
  const AF = window.AF;
  const { clamp, lerp, rand, randInt, pick, sign, approach } = AF.util;
  const { VIEW_W, VIEW_H } = AF;
  const { Player, Enemy, Effect, Pickup } = AF.entities;
  const { MAX_ATTACKERS, STORAGE } = AF.consts;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  /* ===================== PARTIDA ===================== */
  class Game {
    constructor(canvas, input, chip) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.ctx.imageSmoothingEnabled = false;
      this.input = input;
      this.chip = chip;
      this.state = "idle";
      this.shake = 0;
      this.tokens = new Set();
      this.time = 0;
    }

    startRun(charId) {
      this.charDef = AF.byId(charId);
      this.stageIndex = 0;
      this.totalScore = 0;
      this.lives = 3;
      this.loadStage(0);
    }

    loadStage(i) {
      this.stageIndex = i;
      this.stage = AF.STAGES[i];
      this.cam = 0;
      this.time = 0;
      this.enemies = [];
      this.projectiles = [];
      this.pickups = [];
      this.fx = [];
      this.tokens.clear();
      this.spawnQueue = [];
      this.boss = null;
      this.bossIntro = 0;
      this.shake = 0;
      this.goArrow = 0;
      this.bannerT = 2.6;

      this.gates = this.stage.gates.map((g) => ({
        x: Math.min(g.x, this.stage.width - VIEW_W),
        spawn: g.spawn || [],
        boss: g.boss || null,
        spawned: false
      }));
      this.gateIndex = 0;

      const p = new Player(this.charDef, 70, 0.62);
      p.score = this.totalScore;
      this.player = p;
      this.state = "play";
      this.chip.playTrack(this.stage.music);
    }

    get camLimit() {
      const g = this.gates[this.gateIndex];
      return g ? g.x : this.stage.width - VIEW_W;
    }

    requestToken(e) {
      if (this.tokens.has(e)) return true;
      if (this.tokens.size >= MAX_ATTACKERS) return false;
      this.tokens.add(e);
      return true;
    }
    releaseToken(e) { this.tokens.delete(e); }

    nearestEnemy(x, z) {
      let best = null, bd = 1e9;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const d = Math.abs(e.x - x) + Math.abs(e.z - z) * 60;
        if (d < bd) { bd = d; best = e; }
      }
      return best;
    }

    spawnWave(gate) {
      gate.spawned = true;
      this.spawnQueue = [];
      gate.spawn.forEach(([type, n]) => { for (let i = 0; i < n; i++) this.spawnQueue.push(type); });
      // se barajan para que no entren todos iguales juntos
      this.spawnQueue.sort(() => Math.random() - 0.5);
      if (gate.boss) {
        this.spawnBoss(gate.boss);
      }
      this.pumpSpawns();
    }

    pumpSpawns() {
      const alive = this.enemies.filter((e) => !e.dead).length;
      const room = (this.boss ? 3 : 4) - alive;
      for (let i = 0; i < room && this.spawnQueue.length; i++) {
        const type = this.spawnQueue.shift();
        const fromRight = Math.random() < 0.72;
        const x = fromRight ? this.cam + VIEW_W + rand(10, 60) : this.cam - rand(10, 50);
        const e = new Enemy(AF.ENEMIES[type], x, rand(0.15, 0.95));
        e.facing = fromRight ? -1 : 1;
        this.enemies.push(e);
      }
    }

    spawnBoss(id) {
      const def = AF.ENEMIES[id];
      const b = new Enemy(def, this.cam + VIEW_W + 40, 0.6);
      b.facing = -1;
      this.enemies.push(b);
      this.boss = b;
      this.bossIntro = 1.8;
      this.chip.sfx("ko");
      this.shake = 8;
    }

    playerDown() {
      this.lives--;
      if (this.lives < 0) {
        this.state = "gameover";
        this.chip.stopMusic();
        UI.gameOver(this);
        return;
      }
      const p = this.player;
      p.hp = p.maxHp;
      p.meter = 0;
      p.setState("idle");
      p.x = this.cam + 60;
      p.z = 0.62;
      p.y = 0; p.vy = 0; p.vx = 0;
      p.invuln = 2;
      this.fx.push(new Effect({ kind: "text", x: p.x, z: p.z, text: "¡OTRA VUELTA!", dur: 1.1, color: "#c1272d" }));
    }

    update(dt) {
      if (this.state !== "play") return;
      this.time += dt;
      if (this.bannerT > 0) this.bannerT -= dt;
      if (this.bossIntro > 0) this.bossIntro -= dt;
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);

      const p = this.player;
      const frozen = p.hitstop > 0;
      if (frozen) p.hitstop -= dt;
      else p.update(dt, this);

      for (const e of this.enemies) {
        if (e.dead) continue;
        if (e.hitstop > 0) { e.hitstop -= dt; continue; }
        e.update(dt, this);
      }

      // separación simple para que no se apilen
      for (let i = 0; i < this.enemies.length; i++) {
        const a = this.enemies[i];
        if (a.dead || a.state === "down") continue;
        for (let j = i + 1; j < this.enemies.length; j++) {
          const b = this.enemies[j];
          if (b.dead || b.state === "down") continue;
          if (Math.abs(a.z - b.z) < 0.07 && Math.abs(a.x - b.x) < a.hw + b.hw) {
            const push = (a.hw + b.hw - Math.abs(a.x - b.x)) * 0.5 * sign(a.x - b.x || 1);
            a.x += push; b.x -= push;
          }
        }
      }

      this.enemies = this.enemies.filter((e) => !e.dead || (e.deathT += dt) < 0.01);
      this.projectiles = this.projectiles.filter((pr) => pr.update(dt, this));
      this.pickups = this.pickups.filter((pk) => {
        if (!pk.update(dt)) return false;
        if (Math.abs(pk.x - p.x) < 20 && Math.abs(pk.z - p.z) < 0.14 && p.y < 20) {
          if (pk.kind === "completo") { p.hp = Math.min(p.maxHp, p.hp + 30); this.chip.sfx("pick"); }
          else { p.meter = Math.min(100, p.meter + 45); this.chip.sfx("coin"); }
          this.fx.push(new Effect({
            kind: "text", x: pk.x, z: pk.z,
            text: pk.kind === "completo" ? "+30 VIDA" : "+FURIA", dur: 0.8, color: "#7ac05a", size: 10
          }));
          return false;
        }
        return true;
      });
      this.fx = this.fx.filter((f) => f.update(dt));

      // cámara
      const target = clamp(p.x - VIEW_W * 0.42, 0, Math.max(0, this.camLimit));
      this.cam = approach(this.cam, target, Math.max(60, Math.abs(target - this.cam) * 6) * dt);

      // oleadas
      const gate = this.gates[this.gateIndex];
      if (gate) {
        if (!gate.spawned && this.cam >= gate.x - 2) this.spawnWave(gate);
        if (gate.spawned) {
          if (this.spawnQueue.length) this.pumpSpawns();
          const alive = this.enemies.filter((e) => !e.dead).length;
          if (!alive && !this.spawnQueue.length) {
            if (gate.boss) { this.stageClear(); return; }
            this.gateIndex++;
            this.goArrow = 3.5;
            this.chip.sfx("select");
          }
        }
      } else if (this.cam >= this.stage.width - VIEW_W - 2) {
        this.stageClear();
      }
      if (this.goArrow > 0) this.goArrow -= dt;
    }

    stageClear() {
      this.chip.stopMusic();
      this.chip.sfx("coin");
      this.totalScore = this.player.score + 1000 + Math.round(this.player.hp) * 10;
      this.state = "clear";
      if (this.stageIndex >= AF.STAGES.length - 1) UI.win(this);
      else UI.stageClear(this);
    }

    nextStage() {
      this.lives = Math.min(3, this.lives + 1);
      this.loadStage(this.stageIndex + 1);
    }

    /* ---------------- dibujo ---------------- */
    draw() {
      const ctx = this.ctx;
      ctx.save();
      if (this.shake > 0.2) ctx.translate(rand(-this.shake, this.shake) * 0.5, rand(-this.shake, this.shake) * 0.4);

      this.stage.draw(ctx, this.cam, this.time);

      const order = [this.player, ...this.enemies].filter(Boolean);
      order.sort((a, b) => a.z - b.z || a.x - b.x);
      for (const pk of this.pickups) pk.draw(ctx, this.cam);
      for (const e of order) e.draw(ctx, this.cam);
      for (const pr of this.projectiles) pr.draw(ctx, this.cam);
      for (const f of this.fx) f.draw(ctx, this.cam);

      // borde de pantalla: bloqueo de avance
      if (this.gates[this.gateIndex] && this.gates[this.gateIndex].spawned &&
          this.cam >= this.camLimit - 2) {
        ctx.save();
        ctx.globalAlpha = 0.18 + Math.sin(this.time * 6) * 0.05;
        const g = ctx.createLinearGradient(VIEW_W - 40, 0, VIEW_W, 0);
        g.addColorStop(0, "rgba(193,39,45,0)");
        g.addColorStop(1, "rgba(193,39,45,1)");
        ctx.fillStyle = g;
        ctx.fillRect(VIEW_W - 40, 0, 40, VIEW_H);
        ctx.restore();
      }

      ctx.restore();
      this.drawHUD(ctx);
    }

    drawHUD(ctx) {
      const p = this.player;
      // vida
      ctx.fillStyle = "rgba(8,8,14,0.72)";
      ctx.fillRect(6, 6, 150, 30);
      ctx.strokeStyle = "#3a3a48"; ctx.lineWidth = 1;
      ctx.strokeRect(6.5, 6.5, 149, 29);
      AF.text(ctx, p.def.name, 11, 9, 11, "#e8e4dc", "left", false);
      AF.text(ctx, p.def.role, 152, 10, 8, "#8a8494", "right", false);

      const hpW = 138;
      ctx.fillStyle = "#2a1216"; ctx.fillRect(11, 22, hpW, 6);
      ctx.fillStyle = p.hp / p.maxHp > 0.3 ? "#c1272d" : "#e05a2a";
      ctx.fillRect(11, 22, hpW * clamp(p.hp / p.maxHp, 0, 1), 6);
      ctx.fillStyle = "#16161e"; ctx.fillRect(11, 29, hpW, 4);
      const mready = p.meter >= p.def.meterCost;
      ctx.fillStyle = mready ? (Math.sin(this.time * 12) > 0 ? "#f0c04a" : "#e8e4dc") : "#4a6a9a";
      ctx.fillRect(11, 29, hpW * (p.meter / 100), 4);

      // vidas
      for (let i = 0; i < this.lives; i++) {
        ctx.fillStyle = "#c1272d";
        ctx.fillRect(162 + i * 10, 12, 6, 6);
        ctx.fillRect(163 + i * 10, 19, 4, 3);
      }

      // puntaje
      AF.text(ctx, String(p.score).padStart(6, "0"), VIEW_W - 8, 8, 13, "#e8e4dc", "right");
      AF.text(ctx, this.stage.song, VIEW_W - 8, 23, 9, "#8a8494", "right");

      // jefe
      if (this.boss && !this.boss.dead) {
        const b = this.boss;
        const w = 300, x = (VIEW_W - w) / 2;
        AF.text(ctx, b.def.name, VIEW_W / 2, VIEW_H - 30, 11, "#e8e4dc", "center");
        ctx.fillStyle = "rgba(8,8,14,0.8)"; ctx.fillRect(x - 2, VIEW_H - 16, w + 4, 10);
        ctx.fillStyle = "#2a1216"; ctx.fillRect(x, VIEW_H - 14, w, 6);
        ctx.fillStyle = "#c1272d"; ctx.fillRect(x, VIEW_H - 14, w * clamp(b.hp / b.maxHp, 0, 1), 6);
      }

      // flecha GO
      if (this.goArrow > 0 && Math.sin(this.time * 10) > -0.3) {
        AF.text(ctx, "AVANZA →", VIEW_W - 20, VIEW_H / 2 - 30, 16, "#f0c04a", "right");
      }

      // banner de tramo
      if (this.bannerT > 0) {
        const a = clamp(this.bannerT / 0.6, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = "rgba(8,8,14,0.8)";
        ctx.fillRect(0, 96, VIEW_W, 62);
        ctx.fillStyle = "#c1272d";
        ctx.fillRect(0, 96, VIEW_W, 2);
        ctx.fillRect(0, 156, VIEW_W, 2);
        AF.text(ctx, "TRAMO " + (this.stageIndex + 1) + " — " + this.stage.title, VIEW_W / 2, 104, 15, "#e8e4dc", "center");
        AF.text(ctx, '"' + this.stage.song + '"', VIEW_W / 2, 124, 13, "#f0c04a", "center");
        AF.text(ctx, this.stage.hint, VIEW_W / 2, 141, 9, "#8a8494", "center");
        ctx.restore();
      }

      // aviso de jefe
      if (this.boss && this.bossIntro > 0 && Math.sin(this.bossIntro * 14) > -0.2) {
        AF.text(ctx, "¡" + this.boss.def.name + "!", VIEW_W / 2, 70, 18, "#c1272d", "center");
      }
    }
  }

  /* ===================== INTERFAZ ===================== */
  const UI = {
    show(id) {
      $$(".screen").forEach((s) => s.classList.add("hidden"));
      $(id).classList.remove("hidden");
    },
    overlay(id) { $(id).classList.remove("hidden"); },
    hideOverlay(id) { $(id).classList.add("hidden"); },
    stageClear(game) {
      $("#clear-song").textContent = '"' + game.stage.song + '"';
      $("#clear-score").textContent = game.totalScore;
      $("#clear-next").textContent = AF.STAGES[game.stageIndex + 1].title;
      this.overlay("#screen-clear");
    },
    win(game) {
      $("#win-score").textContent = game.totalScore;
      $("#win-char").textContent = game.charDef.full;
      const best = saveBest(game.totalScore);
      $("#win-best").textContent = best;
      this.overlay("#screen-win");
    },
    gameOver(game) {
      $("#over-score").textContent = game.player.score;
      $("#over-best").textContent = saveBest(game.player.score);
      $("#over-stage").textContent = game.stage.title;
      this.overlay("#screen-gameover");
    }
  };

  function saveBest(score) {
    let best = 0;
    try { best = parseInt(localStorage.getItem(STORAGE) || "0", 10) || 0; } catch (e) {}
    if (score > best) {
      best = score;
      try { localStorage.setItem(STORAGE, String(best)); } catch (e) {}
    }
    return best;
  }

  /* ===================== ARRANQUE ===================== */
  function boot() {
    const canvas = $("#board");
    const input = new AF.Input();
    const chip = new AF.Chip();
    const game = new Game(canvas, input, chip);
    let selected = AF.ROSTER[0].id;
    let soundOn = true;
    let paused = false;

    input.bindTouch(document.body);
    window.__game = game;

    /* --- fichas de selección --- */
    const cardsWrap = $("#char-cards");
    const portraits = [];
    AF.ROSTER.forEach((c) => {
      const card = document.createElement("button");
      card.className = "char-card";
      card.dataset.id = c.id;
      card.innerHTML = `
        <canvas class="portrait" width="88" height="96"></canvas>
        <div class="char-name">${c.name}</div>
        <div class="char-role">${c.role}</div>`;
      card.addEventListener("click", () => {
        selected = c.id;
        chip.sfx("select");
        refreshSelection();
      });
      cardsWrap.appendChild(card);
      portraits.push({ def: c, ctx: card.querySelector("canvas").getContext("2d"), card });
    });

    function refreshSelection() {
      const c = AF.byId(selected);
      portraits.forEach((p) => p.card.classList.toggle("selected", p.def.id === selected));
      $("#char-full").textContent = c.full;
      $("#char-tagline").textContent = c.tagline;
      $("#char-desc").textContent = c.desc;
      $("#char-special").textContent = c.special.name;
      $("#stat-power").style.width = clamp((c.combo[c.combo.length - 1].dmg / 20) * 100, 10, 100) + "%";
      $("#stat-speed").style.width = clamp(((c.speed - 82) / 46) * 100, 10, 100) + "%";
      $("#stat-hp").style.width = clamp(((c.hp - 80) / 40) * 100, 10, 100) + "%";
      $("#stat-reach").style.width = clamp(((c.combo[0].reach - 20) / 16) * 100, 10, 100) + "%";
    }

    /* --- bucle --- */
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      input.beginFrame();

      if (!$("#screen-select").classList.contains("hidden")) {
        portraits.forEach((p, i) => {
          const c = p.ctx;
          c.clearRect(0, 0, 88, 96);
          c.imageSmoothingEnabled = false;
          const pose = { kind: p.def.id === selected ? "walk" : "idle", t: now / 1000 + i, swing: 0 };
          p.def.draw(c, 44, 92, 2.2, 1, pose);
        });
      }

      if (game.state === "play" && !paused) {
        if (input.hit("pause")) { input.consume("pause"); togglePause(true); }
        game.update(dt);
        game.draw();
      } else if (game.state === "play" && paused) {
        game.draw();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    function togglePause(on) {
      paused = on;
      if (on) { UI.overlay("#screen-pause"); chip.stopMusic(); }
      else { UI.hideOverlay("#screen-pause"); chip.playTrack(game.stage.music); }
    }

    function startRun() {
      chip.ensure();
      game.startRun(selected);
      UI.show("#screen-game");
    }

    /* --- botones --- */
    $("#btn-start").addEventListener("click", () => {
      chip.ensure();
      chip.playTrack(AF.MENU_MUSIC);
      chip.sfx("select");
      UI.show("#screen-select");
      refreshSelection();
    });
    $("#btn-howto").addEventListener("click", () => UI.overlay("#screen-howto"));
    $("#btn-howto-close").addEventListener("click", () => UI.hideOverlay("#screen-howto"));
    $("#btn-go").addEventListener("click", () => { chip.sfx("acorde"); startRun(); });
    $("#btn-back").addEventListener("click", () => { chip.sfx("select"); UI.show("#screen-title"); });

    $("#btn-pause").addEventListener("click", () => togglePause(true));
    $("#btn-resume").addEventListener("click", () => togglePause(false));
    $("#btn-quit").addEventListener("click", () => {
      togglePause(false);
      game.state = "idle";
      chip.stopMusic();
      UI.show("#screen-title");
    });

    $("#btn-next-stage").addEventListener("click", () => {
      UI.hideOverlay("#screen-clear");
      game.nextStage();
    });
    $("#btn-retry").addEventListener("click", () => {
      UI.hideOverlay("#screen-gameover");
      startRun();
    });
    $("#btn-over-menu").addEventListener("click", () => {
      UI.hideOverlay("#screen-gameover");
      UI.show("#screen-title");
    });
    $("#btn-win-menu").addEventListener("click", () => {
      UI.hideOverlay("#screen-win");
      UI.show("#screen-title");
    });

    $("#btn-sound").addEventListener("click", (e) => {
      soundOn = !soundOn;
      chip.setEnabled(soundOn);
      e.currentTarget.textContent = soundOn ? "🔊 SONIDO: ON" : "🔇 SONIDO: OFF";
    });

    // récord en el título
    try { $("#best-label").textContent = localStorage.getItem(STORAGE) || "0"; } catch (e) {}

    // escalado del lienzo al viewport
    function fit() {
      const wrap = $("#board-wrap");
      if (!wrap) return;
      const availW = window.innerWidth - 12;
      const availH = window.innerHeight - (window.innerWidth < 700 ? 190 : 90);
      const scale = Math.max(1, Math.min(availW / VIEW_W, availH / VIEW_H));
      canvas.style.width = Math.floor(VIEW_W * scale) + "px";
      canvas.style.height = Math.floor(VIEW_H * scale) + "px";
    }
    window.addEventListener("resize", fit);
    fit();
    refreshSelection();
  }

  // sirve tanto si el script corre antes de armar el DOM como si ya está listo
  if (document.readyState === "loading") window.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
