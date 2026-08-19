/* Atao Final 1 — núcleo: utilidades, input, audio chiptune y helpers de dibujo. */
(() => {
  "use strict";

  const AF = (window.AF = window.AF || {});

  /* ===================== UTILIDADES ===================== */
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const sign = (v) => (v < 0 ? -1 : v > 0 ? 1 : 0);
  const approach = (v, target, step) =>
    v < target ? Math.min(v + step, target) : Math.max(v - step, target);

  AF.util = { clamp, lerp, rand, randInt, pick, sign, approach };

  /* ===================== MUNDO ===================== */
  /* El escenario es un plano: x = avance lateral, z = profundidad (0 fondo, 1 frente),
     y = altura sobre el suelo. La pantalla mide 480x270 y el piso ocupa la franja de abajo. */
  AF.VIEW_W = 480;
  AF.VIEW_H = 270;
  AF.FLOOR_BACK = 176;   // y de pantalla cuando z = 0
  AF.FLOOR_FRONT = 254;  // y de pantalla cuando z = 1

  AF.floorY = (z) => lerp(AF.FLOOR_BACK, AF.FLOOR_FRONT, z);
  // Los que están al fondo se ven un poco más chicos.
  AF.depthScale = (z) => 0.86 + 0.14 * z;

  /* ===================== INPUT ===================== */
  const KEYMAP = {
    ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
    KeyA: "left", KeyD: "right", KeyW: "up", KeyS: "down",
    KeyJ: "attack", KeyZ: "attack", Space: "attack",
    KeyK: "jump", KeyX: "jump",
    KeyL: "special", KeyC: "special",
    Enter: "start", Escape: "pause", KeyP: "pause"
  };

  class Input {
    constructor() {
      this.down = Object.create(null);
      this.pressed = Object.create(null);
      this._queued = Object.create(null);

      window.addEventListener("keydown", (e) => {
        const a = KEYMAP[e.code];
        if (!a) return;
        e.preventDefault();
        if (!this.down[a]) this._queued[a] = true;
        this.down[a] = true;
      });
      window.addEventListener("keyup", (e) => {
        const a = KEYMAP[e.code];
        if (!a) return;
        e.preventDefault();
        this.down[a] = false;
      });
      window.addEventListener("blur", () => { this.down = Object.create(null); });
    }

    /* Botones táctiles: data-act="left|right|attack|..." */
    bindTouch(root) {
      root.querySelectorAll("[data-act]").forEach((el) => {
        const act = el.dataset.act;
        const on = (e) => {
          e.preventDefault();
          if (!this.down[act]) this._queued[act] = true;
          this.down[act] = true;
          el.classList.add("held");
        };
        const off = (e) => {
          e.preventDefault();
          this.down[act] = false;
          el.classList.remove("held");
        };
        el.addEventListener("touchstart", on, { passive: false });
        el.addEventListener("touchend", off, { passive: false });
        el.addEventListener("touchcancel", off, { passive: false });
        el.addEventListener("mousedown", on);
        el.addEventListener("mouseup", off);
        el.addEventListener("mouseleave", off);
      });
    }

    /* Se llama una vez por frame, antes de la lógica. */
    beginFrame() {
      this.pressed = this._queued;
      this._queued = Object.create(null);
    }
    held(a) { return !!this.down[a]; }
    hit(a) { return !!this.pressed[a]; }
    consume(a) { this.pressed[a] = false; }
  }
  AF.Input = Input;

  /* ===================== AUDIO (chiptune generado, sin archivos) ===================== */
  const midiHz = (n) => 440 * Math.pow(2, (n - 69) / 12);

  class Chip {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.musicGain = null;
      this.enabled = true;
      this.track = null;
      this.step = 0;
      this.nextTime = 0;
      this.timer = null;
    }

    ensure() {
      if (this.ctx) {
        if (this.ctx.state === "suspended") this.ctx.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) { this.enabled = false; return; }
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.34;
      this.musicGain.connect(this.master);
    }

    setEnabled(on) {
      this.enabled = on;
      if (this.master) this.master.gain.value = on ? 0.5 : 0;
      if (on) this.ensure();
    }

    _noiseBuffer() {
      if (this._nb) return this._nb;
      const len = Math.floor(this.ctx.sampleRate * 0.6);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._nb = buf;
      return buf;
    }

    _tone(t, freq, dur, type, vol, dest, bend) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (bend) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * bend), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(dest || this.master);
      o.start(t);
      o.stop(t + dur + 0.02);
    }

    _noise(t, dur, vol, freq, q, dest) {
      const s = this.ctx.createBufferSource();
      s.buffer = this._noiseBuffer();
      const f = this.ctx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = freq;
      f.Q.value = q || 1;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(f).connect(g).connect(dest || this.master);
      s.start(t);
      s.stop(t + dur + 0.02);
    }

    /* --------- efectos --------- */
    sfx(name) {
      if (!this.enabled) return;
      this.ensure();
      if (!this.ctx) return;
      const t = this.ctx.currentTime + 0.001;
      switch (name) {
        case "hit":
          this._noise(t, 0.09, 0.5, 900, 0.8);
          this._tone(t, 180, 0.08, "square", 0.18, null, 0.5);
          break;
        case "heavy":
          this._noise(t, 0.18, 0.6, 500, 0.7);
          this._tone(t, 110, 0.16, "sawtooth", 0.22, null, 0.4);
          break;
        case "whiff":
          this._noise(t, 0.07, 0.12, 2600, 2);
          break;
        case "hurt":
          this._tone(t, 320, 0.16, "square", 0.2, null, 0.4);
          this._noise(t, 0.12, 0.25, 700, 1);
          break;
        case "jump":
          this._tone(t, 260, 0.14, "square", 0.14, null, 2.2);
          break;
        case "pick":
          this._tone(t, 660, 0.07, "square", 0.16);
          this._tone(t + 0.07, 990, 0.1, "square", 0.16);
          break;
        case "chisme": // el bajista escupiendo rumores
          this._tone(t, 700, 0.12, "square", 0.13, null, 0.35);
          this._noise(t, 0.1, 0.14, 1800, 3);
          break;
        case "grito": // el grito de Yuri
          for (let i = 0; i < 5; i++) {
            this._tone(t + i * 0.03, 300 + i * 120, 0.5 - i * 0.05, "sawtooth", 0.13, null, 0.3);
          }
          this._noise(t, 0.6, 0.35, 1200, 0.6);
          break;
        case "acorde": // guitarrazo de Kano (power chord E5)
          [41, 48, 53].forEach((n, i) => this._tone(t + i * 0.006, midiHz(n), 0.55, "sawtooth", 0.14));
          this._noise(t, 0.1, 0.2, 2500, 1.5);
          break;
        case "blast": // redoble de David
          for (let i = 0; i < 8; i++) this._noise(t + i * 0.045, 0.05, 0.3, 1600, 1.2);
          break;
        case "ko":
          this._tone(t, 200, 0.4, "square", 0.22, null, 0.25);
          this._noise(t, 0.35, 0.4, 400, 0.8);
          break;
        case "select":
          this._tone(t, 520, 0.06, "square", 0.16);
          this._tone(t + 0.06, 780, 0.12, "square", 0.16);
          break;
        case "coin":
          this._tone(t, 880, 0.05, "square", 0.14);
          this._tone(t + 0.05, 1320, 0.12, "square", 0.14);
          break;
      }
    }

    /* --------- música --------- */
    playTrack(track) {
      if (!this.enabled) { this.track = track; return; }
      this.ensure();
      if (!this.ctx) return;
      this.stopMusic();
      this.track = track;
      this.step = 0;
      this.nextTime = this.ctx.currentTime + 0.06;
      this.timer = setInterval(() => this._schedule(), 25);
    }

    stopMusic() {
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
    }

    _schedule() {
      if (!this.track || !this.ctx) return;
      const stepDur = 60 / this.track.bpm / 4; // semicorcheas
      while (this.nextTime < this.ctx.currentTime + 0.12) {
        this._playStep(this.step, this.nextTime, stepDur);
        this.step++;
        this.nextTime += stepDur;
      }
    }

    _playStep(step, t, dur) {
      const tr = this.track;
      const g = this.musicGain;
      const i = step % tr.riff.length;

      const n = tr.riff[i];
      if (n != null) {
        // guitarra: dos osciladores desafinados = distorsión barata
        this._tone(t, midiHz(n), dur * 0.92, "sawtooth", 0.1, g);
        this._tone(t, midiHz(n) * 1.006, dur * 0.92, "square", 0.05, g);
        this._tone(t, midiHz(n - 12), dur * 0.95, "triangle", 0.12, g); // bajo
      }
      if (tr.lead) {
        const ln = tr.lead[step % tr.lead.length];
        if (ln != null) this._tone(t, midiHz(ln), dur * 1.6, "square", 0.055, g);
      }
      const d = tr.drums[step % tr.drums.length];
      if (d === "k") { this._tone(t, 110, 0.11, "sine", 0.4, g, 0.25); }
      else if (d === "s") { this._noise(t, 0.13, 0.34, 1400, 0.7, g); this._tone(t, 220, 0.06, "triangle", 0.12, g, 0.5); }
      else if (d === "b") { this._tone(t, 110, 0.06, "sine", 0.3, g, 0.3); this._noise(t, 0.06, 0.24, 1500, 0.8, g); }
      if (step % 2 === 0) this._noise(t, 0.03, 0.07, 8000, 1.2, g);
    }
  }
  AF.Chip = Chip;

  /* ===================== DIBUJO ===================== */
  /* Píxel "gordo": todo se dibuja en una grilla local del personaje y se escala. */
  function makeBrush(ctx, tint) {
    let ox = 0, oy = 0, s = 1, flip = 1;
    return {
      setup(x, y, scale, facing) { ox = x; oy = y; s = scale; flip = facing; },
      px(x, y, w, h, color) {
        ctx.fillStyle = tint || color;
        const dx = flip < 0 ? -(x + w) : x;
        ctx.fillRect(
          Math.round(ox + dx * s),
          Math.round(oy + y * s),
          Math.max(1, Math.round(w * s)),
          Math.max(1, Math.round(h * s))
        );
      }
    };
  }
  AF.makeBrush = makeBrush;

  /* Sombra elíptica en el piso. */
  AF.shadow = (ctx, x, y, w, alpha) => {
    ctx.save();
    ctx.globalAlpha = alpha == null ? 0.35 : alpha;
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.ellipse(x, y, w, w * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  AF.text = (ctx, str, x, y, size, color, align, outline) => {
    ctx.save();
    ctx.font = `${size}px "Share Tech Mono", monospace`;
    ctx.textAlign = align || "left";
    ctx.textBaseline = "top";
    if (outline !== false) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(0,0,0,0.85)";
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
    ctx.restore();
  };
})();
