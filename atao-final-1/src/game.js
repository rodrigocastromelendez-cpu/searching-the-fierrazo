/* Atao Final 1 — motor del beat 'em up: peleadores, IA, oleadas y estados de juego. */
(() => {
  "use strict";
  const AF = window.AF;
  const { clamp, lerp, rand, randInt, pick, sign, approach } = AF.util;
  const { VIEW_W, VIEW_H } = AF;

  const GRAVITY = 900;
  const JUMP_V = 290;
  const BASE_SCALE = 1.3;
  const Z_MIN = 0.06, Z_MAX = 1;
  const HITSTOP = 0.055;
  const MAX_ATTACKERS = 2;
  const STORAGE = "ataofinal1_v1";

  /* ===================== EFECTOS ===================== */
  class Effect {
    constructor(o) { Object.assign(this, { life: 0, dur: 0.35, kind: "spark", t: 0 }, o); }
    update(dt) { this.t += dt; return this.t < this.dur; }
    draw(ctx, cam) {
      const p = this.t / this.dur;
      const x = this.x - cam, y = AF.floorY(this.z) - (this.y || 0);
      ctx.save();
      if (this.kind === "spark") {
        ctx.globalAlpha = 1 - p;
        ctx.fillStyle = this.color || "#fff4c0";
        const r = 4 + p * 12;
        for (let i = 0; i < 5; i++) {
          const a = i * 1.257 + this.seed;
          ctx.fillRect(x + Math.cos(a) * r - 2, y + Math.sin(a) * r * 0.6 - 2, 4, 4);
        }
        ctx.fillStyle = "#fff";
        ctx.globalAlpha = (1 - p) * 0.8;
        ctx.fillRect(x - 3, y - 3, 6, 6);
      } else if (this.kind === "ring") {
        const r = lerp(10, this.radius, p);
        ctx.globalAlpha = (1 - p) * 0.9;
        ctx.strokeStyle = this.color || "#e8e4dc";
        ctx.lineWidth = 4 - p * 3;
        ctx.beginPath(); ctx.ellipse(x, y - 20, r, r * 0.45, 0, 0, 7); ctx.stroke();
        ctx.strokeStyle = "#c1272d";
        ctx.globalAlpha = (1 - p) * 0.5;
        ctx.beginPath(); ctx.ellipse(x, y - 20, r * 0.7, r * 0.32, 0, 0, 7); ctx.stroke();
      } else if (this.kind === "text") {
        ctx.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1;
        AF.text(ctx, this.text, x, y - 34 - p * 22, this.size || 13, this.color || "#f0c04a", "center");
      } else if (this.kind === "arc") {
        ctx.globalAlpha = (1 - p) * 0.95;
        ctx.strokeStyle = "#f0c04a";
        ctx.lineWidth = 5 - p * 3;
        const r = lerp(14, this.radius, p);
        const rot = this.dir < 0 ? Math.PI : 0;
        ctx.beginPath();
        ctx.ellipse(x, y - 22, r, r * 0.7, rot, -1.15, 1.15);
        ctx.stroke();
        ctx.strokeStyle = "#c1272d";
        ctx.lineWidth = 2;
        ctx.globalAlpha = (1 - p) * 0.7;
        ctx.beginPath();
        ctx.ellipse(x, y - 22, r * 0.62, r * 0.45, rot, -1.2, 1.2);
        ctx.stroke();
      } else if (this.kind === "dust") {
        ctx.globalAlpha = (1 - p) * 0.5;
        ctx.fillStyle = "#b9b2a4";
        ctx.beginPath(); ctx.ellipse(x, y, 6 + p * 14, 3 + p * 4, 0, 0, 7); ctx.fill();
      }
      ctx.restore();
    }
  }

  /* ===================== PROYECTILES ===================== */
  class Projectile {
    constructor(o) {
      Object.assign(this, { y: 22, vy: 0, vz: 0, life: 2.6, t: 0, r: 6 }, o);
    }
    update(dt, game) {
      this.t += dt;
      this.x += this.vx * dt;
      this.z = clamp(this.z + this.vz * dt, Z_MIN, Z_MAX);
      if (this.arc) { this.vy -= GRAVITY * 0.55 * dt; this.y += this.vy * dt; if (this.y < 2) return false; }
      else { this.y += this.vy * dt; }
      if (this.homing) {
        const tgt = game.nearestEnemy(this.x, this.z);
        if (tgt) this.z = approach(this.z, tgt.z, 1.4 * dt);
      }
      const targets = this.friendly ? game.enemies : [game.player];
      for (const e of targets) {
        if (!e || e.dead || e.state === "down" || e.invuln > 0) continue;
        if (Math.abs(e.x - this.x) < 14 + e.hw && Math.abs(e.z - this.z) < 0.11 &&
            Math.abs((e.y + 18) - this.y) < 26) {
          e.takeHit({ dmg: this.dmg, knock: this.friendly ? 90 : 70, dir: sign(this.vx) || 1, launch: this.launch }, game);
          game.fx.push(new Effect({ kind: "spark", x: this.x, z: this.z, y: this.y, seed: rand(0, 6), color: this.color }));
          return false;
        }
      }
      return this.t < this.life && this.x > game.cam - 40 && this.x < game.cam + VIEW_W + 40;
    }
    draw(ctx, cam) {
      const x = this.x - cam, y = AF.floorY(this.z) - this.y;
      ctx.save();
      if (this.kind === "chisme") {
        // globito de diálogo con puros rumores adentro
        ctx.fillStyle = "#f2ece0";
        ctx.beginPath(); ctx.ellipse(x, y, 11, 8, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - 4, y + 6); ctx.lineTo(x - 10, y + 13); ctx.lineTo(x - 1, y + 8); ctx.fill();
        AF.text(ctx, this.word || "...", x, y - 5, 8, "#1a1a20", "center", false);
      } else if (this.kind === "botella") {
        ctx.fillStyle = "#5aa05a";
        ctx.fillRect(x - 2, y - 10, 5, 12);
        ctx.fillRect(x - 4, y - 2, 9, 8);
      } else if (this.kind === "onda") {
        ctx.strokeStyle = "#a06ad0";
        ctx.lineWidth = 3;
        for (let i = 0; i < 3; i++) {
          ctx.globalAlpha = 0.8 - i * 0.22;
          ctx.beginPath();
          ctx.ellipse(x + i * 7 * sign(this.vx), y, 5, 12 - i * 2, 0, 0, 7);
          ctx.stroke();
        }
      } else if (this.kind === "contrato") {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(this.t * 12);
        ctx.fillStyle = "#efe7d2";
        ctx.fillRect(-7, -9, 14, 18);
        ctx.fillStyle = "#8a8494";
        for (let i = 0; i < 4; i++) ctx.fillRect(-5, -6 + i * 4, 10, 1);
        ctx.restore();
      }
      ctx.restore();
    }
  }

  /* ===================== PICKUPS ===================== */
  class Pickup {
    constructor(x, z, kind) { this.x = x; this.z = z; this.kind = kind; this.t = 0; this.y = 30; this.vy = 60; }
    update(dt) {
      this.t += dt;
      if (this.y > 0) { this.vy -= GRAVITY * dt; this.y = Math.max(0, this.y + this.vy * dt); }
      return this.t < 16;
    }
    draw(ctx, cam) {
      const x = this.x - cam, y = AF.floorY(this.z) - this.y;
      AF.shadow(ctx, x, AF.floorY(this.z), 8, 0.3);
      const bob = Math.sin(this.t * 5) * 1.5;
      if (this.kind === "completo") {
        ctx.fillStyle = "#e8c98a"; ctx.fillRect(x - 11, y - 8 + bob, 22, 8);
        ctx.fillStyle = "#c2452e"; ctx.fillRect(x - 9, y - 10 + bob, 18, 4);
        ctx.fillStyle = "#7ac05a"; ctx.fillRect(x - 8, y - 12 + bob, 16, 3);
        ctx.fillStyle = "#f2e8c0"; ctx.fillRect(x - 6, y - 13 + bob, 12, 2);
      } else {
        ctx.fillStyle = "#3a2a1e"; ctx.fillRect(x - 5, y - 18 + bob, 10, 18);
        ctx.fillStyle = "#c9a227"; ctx.fillRect(x - 5, y - 12 + bob, 10, 7);
        ctx.fillStyle = "#f2e8c0"; ctx.fillRect(x - 4, y - 20 + bob, 8, 3);
      }
    }
  }

  /* ===================== PELEADOR BASE ===================== */
  class Fighter {
    constructor(def, x, z) {
      this.def = def;
      this.x = x; this.z = z; this.y = 0;
      this.vx = 0; this.vz = 0; this.vy = 0;
      this.facing = 1;
      this.maxHp = def.hp;
      this.hp = def.hp;
      this.hw = 11;
      this.state = "idle";
      this.stateT = 0;
      this.t = 0;
      this.invuln = 0;
      this.hitstop = 0;
      this.dead = false;
      this.move = null;
      this.hitSet = null;
      this.downT = 0;
    }
    get scale() { return BASE_SCALE * AF.depthScale(this.z); }
    get screenY() { return AF.floorY(this.z) - this.y; }
    get airborne() { return this.y > 0.5; }

    setState(s) { this.state = s; this.stateT = 0; }

    startMove(move, kind) {
      this.move = move;
      this.hitSet = new Set();
      this.setState(kind || "attack");
    }

    /* progreso del brazo/arma durante un ataque, 0..1 */
    get swing() {
      const m = this.move;
      if (!m) return 0;
      const t = this.stateT;
      if (t < m.startup) return t / Math.max(0.001, m.startup);
      if (t < m.startup + m.active) return 1;
      const r = (t - m.startup - m.active) / Math.max(0.001, m.recovery);
      return clamp(1 - r * 1.6, 0, 1);
    }

    pose() {
      const k = this.state === "walk" && !this.airborne ? "walk"
        : this.airborne ? "jump"
        : this.state === "attack" || this.state === "special" ? this.state
        : this.state === "hurt" ? "hurt"
        : this.state === "down" ? "down"
        : "idle";
      return { kind: k, t: this.t, swing: this.swing };
    }

    physics(dt) {
      this.x += this.vx * dt;
      this.z = clamp(this.z + this.vz * dt, Z_MIN, Z_MAX);
      if (this.airborne || this.vy !== 0) {
        this.vy -= GRAVITY * dt;
        this.y += this.vy * dt;
        if (this.y <= 0) {
          this.y = 0; this.vy = 0;
          if (this.state === "air") this.setState("idle");
        }
      }
    }

    takeHit(hit, game) {
      if (this.dead || this.invuln > 0) return;
      const armor = this.def.armor || 0;
      this.hp -= hit.dmg;
      this.hitstop = HITSTOP;
      game.fx.push(new Effect({
        kind: "spark", x: this.x + hit.dir * 8, z: this.z, y: this.y + 22, seed: rand(0, 6)
      }));
      if (this.hp <= 0) {
        this.hp = 0;
        this.knockdown(hit, game);
        return;
      }
      const knocked = hit.launch || hit.dmg > armor;
      if (knocked) {
        if (hit.launch) { this.knockdown(hit, game); }
        else {
          this.vx = hit.dir * (hit.knock || 90) / (this.def.weight || 1);
          this.setState("hurt");
          this.hurtT = 0.22;
        }
      }
      game.chip.sfx(this.isPlayer ? "hurt" : "hit");
    }

    knockdown(hit, game) {
      this.setState("down");
      this.downT = 0;
      this.vy = 230;
      this.vx = hit.dir * 150 / (this.def.weight || 1);
      this.invuln = 0.2;
      game.chip.sfx("ko");
      game.fx.push(new Effect({ kind: "dust", x: this.x, z: this.z, dur: 0.5 }));
    }
  }

  /* ===================== JUGADOR ===================== */
  class Player extends Fighter {
    constructor(def, x, z) {
      super(def, x, z);
      this.isPlayer = true;
      this.meter = 0;
      this.comboIndex = 0;
      this.comboWindow = 0;
      this.score = 0;
      this.hits = 0;
      this.hitChain = 0;
      this.chainT = 0;
    }

    update(dt, game) {
      this.t += dt;
      this.stateT += dt;
      if (this.comboWindow > 0) this.comboWindow -= dt;
      else this.comboIndex = 0;
      if (this.invuln > 0) this.invuln -= dt;
      if (this.chainT > 0) { this.chainT -= dt; if (this.chainT <= 0) this.hitChain = 0; }

      const inp = game.input;
      const spd = this.def.speed;

      if (this.state === "down") {
        this.downT += dt;
        this.physics(dt);
        this.vx = approach(this.vx, 0, 400 * dt);
        if (this.y <= 0 && this.downT > 1.1) {
          if (this.hp <= 0) { game.playerDown(); return; }
          this.setState("idle"); this.invuln = 1.1;
        }
        return;
      }

      if (this.state === "hurt") {
        this.hurtT -= dt;
        this.vx = approach(this.vx, 0, 700 * dt);
        this.physics(dt);
        if (this.hurtT <= 0) this.setState("idle");
        return;
      }

      const attacking = this.state === "attack" || this.state === "special";

      if (!attacking) {
        let mx = 0, mz = 0;
        if (inp.held("left")) mx -= 1;
        if (inp.held("right")) mx += 1;
        if (inp.held("up")) mz -= 1;
        if (inp.held("down")) mz += 1;
        if (!this.airborne) {
          this.vx = mx * spd;
          this.vz = mz * spd * 0.0075;
          if (mx) this.facing = mx;
          this.setStateSoft(mx || mz ? "walk" : "idle");
          if (inp.hit("jump")) {
            inp.consume("jump");
            this.vy = JUMP_V; this.y = 0.6;
            game.chip.sfx("jump");
          }
        } else {
          this.vx = approach(this.vx, mx * spd, 400 * dt);
          this.vz = 0;
        }

        if (inp.hit("attack")) {
          inp.consume("attack");
          if (this.airborne) {
            this.startMove(Object.assign({ startup: 0.05, active: 0.3, recovery: 0.1, air: true }, this.def.jumpAttack));
          } else {
            const list = this.def.combo;
            const m = list[Math.min(this.comboIndex, list.length - 1)];
            this.startMove(m);
            this.comboIndex = (this.comboIndex + 1) % list.length;
            this.comboWindow = 0.55;
            this.vx = this.facing * 30;
            game.chip.sfx("whiff");
          }
        } else if (inp.hit("special")) {
          inp.consume("special");
          if (this.meter >= this.def.meterCost) {
            this.meter -= this.def.meterCost;
            const sp = this.def.special;
            this.startMove(Object.assign({ recovery: 0.2, active: sp.duration }, sp), "special");
            this.vx = 0; this.vz = 0;
            this.specialFired = 0;
            game.chip.sfx(sp.sfx);
            game.shake = 6;
            game.fx.push(new Effect({
              kind: "text", x: this.x, z: this.z, text: sp.text, dur: 1, size: 15, color: "#c1272d"
            }));
          } else {
            game.fx.push(new Effect({ kind: "text", x: this.x, z: this.z, text: "SIN FURIA", dur: 0.6, size: 10, color: "#8a8494" }));
          }
        }
      } else {
        // durante el ataque se frena
        this.vx = approach(this.vx, 0, 900 * dt);
        this.vz = 0;
        this.resolveMove(dt, game);
      }

      this.physics(dt);
      this.clampToStage(game);
    }

    setStateSoft(s) { if (this.state !== s) this.setState(s); }

    resolveMove(dt, game) {
      const m = this.move;
      const total = m.startup + m.active + m.recovery;
      if (this.state === "special") this.resolveSpecial(dt, game);
      else {
        const inWindow = this.stateT >= m.startup && this.stateT <= m.startup + m.active;
        if (inWindow) {
          for (const e of game.enemies) {
            if (e.dead || this.hitSet.has(e)) continue;
            const dx = (e.x - this.x) * this.facing;
            if (dx > -8 && dx < m.reach && Math.abs(e.z - this.z) < m.depth &&
                Math.abs(e.y - this.y) < 34) {
              this.hitSet.add(e);
              e.takeHit({ dmg: m.dmg, knock: 110, dir: this.facing, launch: m.launch }, game);
              this.onHitLanded(m, game);
            }
          }
        }
      }
      if (this.stateT >= total) {
        this.move = null;
        this.setState(this.airborne ? "air" : "idle");
      }
    }

    resolveSpecial(dt, game) {
      const sp = this.def.special;
      const t = this.stateT;
      if (t < sp.startup) return;

      if (sp.kind === "shockwave") {
        if (!this.specialFired) {
          this.specialFired = 1;
          game.fx.push(new Effect({ kind: "ring", x: this.x, z: this.z, radius: 210, dur: 0.6 }));
          game.shake = 10;
          for (const e of game.enemies) {
            if (e.dead || Math.abs(e.x - this.x) > 220) continue;
            e.takeHit({ dmg: sp.dmg, knock: 220, dir: sign(e.x - this.x) || this.facing, launch: true }, game);
            this.onHitLanded(sp, game, false);
          }
        }
      } else if (sp.kind === "flurry") {
        const step = sp.duration / sp.hits;
        const should = Math.floor((t - sp.startup) / step) + 1;
        while ((this.specialFired || 0) < should && this.specialFired < sp.hits) {
          this.specialFired = (this.specialFired || 0) + 1;
          game.shake = Math.max(game.shake, 3);
          for (const e of game.enemies) {
            if (e.dead || Math.abs(e.x - this.x) > sp.radius || Math.abs(e.z - this.z) > 0.35) continue;
            e.takeHit({ dmg: sp.dmg, knock: 60, dir: sign(e.x - this.x) || this.facing, launch: this.specialFired === sp.hits }, game);
            this.onHitLanded(sp, game, false);
          }
          game.fx.push(new Effect({
            kind: "spark", x: this.x + rand(-40, 40), z: this.z + rand(-0.2, 0.2), y: rand(10, 40), seed: rand(0, 6), color: "#d9a441"
          }));
        }
      } else if (sp.kind === "projectile") {
        const step = sp.duration / sp.shots;
        const should = Math.floor((t - sp.startup) / step) + 1;
        while ((this.specialFired || 0) < should && this.specialFired < sp.shots) {
          this.specialFired = (this.specialFired || 0) + 1;
          game.projectiles.push(new Projectile({
            kind: "chisme", friendly: true, x: this.x + this.facing * 14, z: this.z,
            y: 26, vx: this.facing * 230, vz: rand(-0.15, 0.15), dmg: sp.dmg, homing: true,
            word: pick(["¿SABÍAI?", "OYE...", "DICEN QUE", "NO TE DIGO", "ENTRE NOS"]),
            color: "#f2ece0"
          }));
          game.chip.sfx("chisme");
        }
      } else if (sp.kind === "arc") {
        if (!this.specialFired) {
          this.specialFired = 1;
          game.shake = 12;
          for (const e of game.enemies) {
            if (e.dead) continue;
            const dx = (e.x - this.x) * this.facing;
            if (dx > -20 && dx < sp.reach && Math.abs(e.z - this.z) < 0.45) {
              e.takeHit({ dmg: sp.dmg, knock: 260, dir: this.facing, launch: true }, game);
              this.onHitLanded(sp, game, false);
            }
          }
          game.fx.push(new Effect({
            kind: "arc", x: this.x + this.facing * 26, z: this.z, radius: sp.reach * 0.8,
            dir: this.facing, dur: 0.4
          }));
          for (let i = 0; i < 6; i++) {
            game.fx.push(new Effect({
              kind: "spark", x: this.x + this.facing * (18 + i * 14), z: this.z + rand(-0.2, 0.2),
              y: rand(14, 40), seed: rand(0, 6), color: "#e0a020", dur: 0.4
            }));
          }
        }
      }
    }

    onHitLanded(m, game, gainMeter) {
      this.hits++;
      this.hitChain++;
      this.chainT = 1.6;
      this.score += 10 + this.hitChain * 2;
      if (gainMeter !== false) this.meter = Math.min(100, this.meter + 4);
      game.chip.sfx(m.sfx || "hit");
      game.shake = Math.max(game.shake, m.launch ? 6 : 2.5);
      if (this.hitChain > 0 && this.hitChain % 5 === 0) {
        game.fx.push(new Effect({
          kind: "text", x: this.x, z: this.z, text: this.hitChain + " HITS!", dur: 0.7, color: "#f0c04a"
        }));
      }
    }

    takeHit(hit, game) {
      const before = this.hp;
      super.takeHit(hit, game);
      if (this.hp < before) {
        this.meter = Math.min(100, this.meter + 6);
        this.hitChain = 0;
        this.invuln = Math.max(this.invuln, 0.35);
      }
    }

    clampToStage(game) {
      this.x = clamp(this.x, game.cam + 14, game.cam + VIEW_W - 14);
      this.x = clamp(this.x, 8, game.stage.width - 8);
    }

    draw(ctx, cam) {
      AF.shadow(ctx, this.x - cam, AF.floorY(this.z), 11 * AF.depthScale(this.z), 0.34);
      if (this.invuln > 0 && Math.floor(this.invuln * 20) % 2 === 0) return;
      const sx = this.x - cam, sy = this.screenY, pose = this.pose();
      ctx.save();
      // contorno oscuro: el jugador nunca se pierde contra el fondo
      for (const [dx, dy] of [[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5]]) {
        this.def.draw(ctx, sx + dx, sy + dy, this.scale, this.facing, pose, "#07070c");
      }
      this.def.draw(ctx, sx, sy, this.scale, this.facing, pose);
      ctx.restore();
    }
  }

  /* ===================== ENEMIGOS ===================== */
  class Enemy extends Fighter {
    constructor(def, x, z) {
      super(def, x, z);
      this.hw = def.colors && def.colors.wide ? 14 : 11;
      this.cooldown = rand(0.4, 1.4);
      this.wanderT = 0;
      this.wanderZ = rand(-0.25, 0.25);
      this.attacking = false;
      this.token = false;
      this.deathT = 0;
    }

    update(dt, game) {
      this.t += dt;
      this.stateT += dt;
      if (this.invuln > 0) this.invuln -= dt;
      const p = game.player;

      if (this.state === "down") {
        this.downT += dt;
        this.vx = approach(this.vx, 0, 380 * dt);
        this.physics(dt);
        if (this.y <= 0 && this.downT > 0.9) {
          if (this.hp <= 0) { this.die(game); return; }
          this.setState("idle");
          this.invuln = 0.4;
          this.cooldown = rand(0.3, 0.8);
        }
        return;
      }

      if (this.state === "hurt") {
        this.hurtT -= dt;
        this.vx = approach(this.vx, 0, 600 * dt);
        this.physics(dt);
        if (this.hurtT <= 0) this.setState("idle");
        return;
      }

      if (this.state === "attack") {
        this.vx = approach(this.vx, 0, 800 * dt);
        this.vz = 0;
        this.resolveAttack(dt, game);
        this.physics(dt);
        return;
      }

      /* ---- IA: acercarse, rondar, pegar ---- */
      this.cooldown -= dt;
      this.wanderT -= dt;
      if (this.wanderT <= 0) { this.wanderT = rand(0.7, 1.9); this.wanderZ = rand(-0.3, 0.3); }

      const ai = this.def.ai;
      const dx = p.x - this.x;
      const dz = p.z - this.z;
      this.facing = sign(dx) || this.facing;

      const wantX = ai.spacing * -sign(dx || 1);
      const distX = Math.abs(dx);
      const spd = this.def.speed;
      let mvx = 0, mvz = 0;

      if (this.def.ranged && ai.keepAway) {
        if (distX < ai.spacing * 0.7) mvx = -sign(dx);
        else if (distX > ai.spacing * 1.25) mvx = sign(dx);
        mvz = sign(dz + this.wanderZ) * 0.55;
      } else {
        if (distX > ai.spacing) mvx = sign(dx);
        else if (distX < ai.spacing * 0.6) mvx = -sign(dx) * 0.4;
        mvz = Math.abs(dz) > 0.03 ? sign(dz) : 0;
        if (distX > 80) mvz = sign(dz + this.wanderZ * 0.5);
      }

      this.vx = mvx * spd;
      this.vz = mvz * spd * 0.006;
      this.setStateSoft(mvx || mvz ? "walk" : "idle");

      const inRange = distX < this.def.reach && Math.abs(dz) < 0.14;
      if (this.cooldown <= 0) {
        if (this.def.ranged && distX > 60 && distX < 300) {
          this.throwProjectile(game);
        } else if (inRange && game.requestToken(this)) {
          this.startMove(this.def.timing);
          this.hitSet = new Set();
        }
      }

      this.physics(dt);
      this.x = clamp(this.x, game.cam - 30, game.cam + VIEW_W + 30);
    }

    setStateSoft(s) { if (this.state !== s) this.setState(s); }

    throwProjectile(game) {
      const r = this.def.ranged;
      this.cooldown = r.cooldown || rand(1.6, 2.8);
      this.startMove({ startup: 0.22, active: 0.05, recovery: 0.3, throwAt: 0.22, ranged: true });
      this.hitSet = new Set();
      this._pendingThrow = true;
    }

    resolveAttack(dt, game) {
      const m = this.move;
      const total = m.startup + m.active + m.recovery;
      if (m.ranged) {
        if (this._pendingThrow && this.stateT >= m.throwAt) {
          this._pendingThrow = false;
          const r = this.def.ranged;
          const kind = r.wave ? "onda" : r.contract ? "contrato" : "botella";
          game.projectiles.push(new Projectile({
            kind, x: this.x + this.facing * 12, z: this.z, y: 30,
            vx: this.facing * r.speed, vy: r.arc ? 120 : 0, arc: !!r.arc,
            dmg: r.dmg, color: "#e0d0a0"
          }));
          game.chip.sfx(r.wave ? "chisme" : "whiff");
        }
      } else {
        const p = game.player;
        const inWindow = this.stateT >= m.startup && this.stateT <= m.startup + m.active;
        if (inWindow && !this.hitSet.has(p)) {
          const dx = (p.x - this.x) * this.facing;
          if (dx > -10 && dx < this.def.reach && Math.abs(p.z - this.z) < 0.14 && Math.abs(p.y - this.y) < 32) {
            this.hitSet.add(p);
            p.takeHit({ dmg: this.def.dmg, knock: 130, dir: this.facing }, game);
            game.shake = Math.max(game.shake, 4);
          }
        }
      }
      if (this.stateT >= total) {
        this.move = null;
        this.setState("idle");
        this.cooldown = rand(0.5, 1.5) / (this.def.ai.aggro || 1);
        game.releaseToken(this);
      }
    }

    die(game) {
      this.dead = true;
      game.releaseToken(this);
      game.player.score += this.def.score;
      game.fx.push(new Effect({
        kind: "text", x: this.x, z: this.z, text: "+" + this.def.score, dur: 0.8, color: "#e8e4dc", size: 11
      }));
      game.fx.push(new Effect({ kind: "dust", x: this.x, z: this.z, dur: 0.6 }));
      if (Math.random() < (this.def.boss ? 1 : 0.14)) {
        game.pickups.push(new Pickup(this.x, this.z, Math.random() < 0.6 ? "completo" : "chela"));
      }
    }

    takeHit(hit, game) {
      const before = this.hp;
      super.takeHit(hit, game);
      if (this.hp < before) game.player.meter = Math.min(100, game.player.meter + (this.def.meter || 8) * 0.5);
    }

    draw(ctx, cam) {
      AF.shadow(ctx, this.x - cam, AF.floorY(this.z), this.hw * AF.depthScale(this.z), 0.3);
      if (this.invuln > 0 && this.hp > 0 && Math.floor(this.invuln * 24) % 2 === 0) {
        ctx.save(); ctx.globalAlpha = 0.7;
      } else ctx.save();
      this.def.draw(ctx, this.x - cam, this.screenY, this.scale, this.facing, this.pose());
      ctx.restore();
      // barrita de vida sobre enemigos comunes
      if (!this.def.boss && this.hp < this.maxHp) {
        const w = 22, x = this.x - cam - w / 2, y = this.screenY - 52 * AF.depthScale(this.z);
        ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(x - 1, y - 1, w + 2, 4);
        ctx.fillStyle = "#c1272d"; ctx.fillRect(x, y, (w * this.hp) / this.maxHp, 2);
      }
    }
  }

  AF.entities = { Fighter, Player, Enemy, Projectile, Pickup, Effect };
  AF.consts = { GRAVITY, JUMP_V, BASE_SCALE, Z_MIN, Z_MAX, MAX_ATTACKERS, STORAGE };
})();
