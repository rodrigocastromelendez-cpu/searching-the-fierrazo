/* Atao Final 1 — los cuatro Matahero jugables.
   Referencias reales de la banda (Santiago de Chile, crossover thrash / thrashcore, 2003):
   Yury "Trabalenguas" Salinas (voz), David Urbina (batería),
   Jonathan Aceiton (bajo) y Juan Carlos "Kano" Muñoz (guitarra). */
(() => {
  "use strict";
  const AF = window.AF;

  /* ---------- cuerpo genérico: todos comparten esqueleto, cambia la paleta ---------- */
  function drawBody(b, C, p) {
    const swing = p.kind === "walk" ? Math.sin(p.t * 12) : 0;
    const breathe = p.kind === "idle" ? Math.round(Math.sin(p.t * 4)) : 0;
    const crouch = p.kind === "land" ? 3 : 0;
    const top = -34 + breathe + crouch;

    // piernas
    if (p.kind === "down") {
      // tirado en el suelo
      b.px(-14, -8, 26, 7, C.pants);
      b.px(10, -12, 9, 8, C.skin);
      b.px(2, -13, 6, 3, C.hair);
      b.px(-16, -4, 8, 4, C.shoe);
      return;
    }
    const legOff = p.kind === "jump" ? 3 : 0;
    b.px(-6, -14 + crouch, 5, 14 - legOff, C.pants);
    b.px(1, -14 + crouch, 5, 14 - legOff, C.pants);
    b.px(-7 + swing * 2, -3 + crouch - legOff, 7, 3, C.shoe);
    b.px(1 - swing * 2, -3 + crouch - legOff, 7, 3, C.shoe);

    // torso + polera
    b.px(-7, top + 8, 14, 13, C.shirt);
    if (C.logo) b.px(-3, top + 12, 6, 5, C.logo);
    // brazo trasero
    b.px(-9, top + 9, 4, 9, C.shirt);
    b.px(-9, top + 17, 4, 4, C.skin);

    // cabeza
    b.px(-5, top, 10, 9, C.skin);
    b.px(-5, top - 1, 10, 4, C.hair);
    if (C.longHair) {
      b.px(-6, top + 1, 3, 10, C.hair);
      b.px(4, top + 1, 3, 8, C.hair);
    }
    if (C.band) b.px(-6, top + 1, 12, 2, C.band);
    if (C.cap) { b.px(-6, top - 2, 12, 4, C.cap); b.px(-9, top, 4, 2, C.cap); }
    // ojos: dos pixeles, más juntos si está pegando
    const eyeY = top + 4;
    b.px(0, eyeY, 2, 2, "#15131a");
    b.px(3, eyeY, 2, 2, "#15131a");
    if (p.kind === "hurt") b.px(0, top + 7, 5, 2, "#15131a");
  }

  /* ---------- brazo delantero: se dibuja según la pose de ataque ---------- */
  function frontArm(b, C, extend, height) {
    const y = -26 + (height || 0);
    b.px(5, y, 3 + extend, 4, C.shirt);
    b.px(5 + extend + 2, y, 4, 4, C.skin);
  }

  const ROSTER = [
    /* ============================ YURI ============================ */
    {
      id: "yuri",
      name: "YURI",
      full: 'Yury "Trabalenguas" Salinas',
      role: "VOZ",
      tagline: "El grito que rompe vidrios",
      desc: "Equilibrado. Su grito abre un anillo de ruido que golpea toda la pantalla.",
      hp: 100, speed: 104, weight: 1, meterCost: 55,
      colors: {
        skin: "#d9a06b", hair: "#17161c", band: "#c1272d",
        shirt: "#1b1a20", logo: "#e8e4dc", pants: "#3d4a2a", shoe: "#e8e4dc"
      },
      combo: [
        { dmg: 7, reach: 26, depth: 0.13, startup: 0.06, active: 0.09, recovery: 0.12, sfx: "hit" },
        { dmg: 8, reach: 27, depth: 0.13, startup: 0.06, active: 0.09, recovery: 0.13, sfx: "hit" },
        { dmg: 14, reach: 30, depth: 0.16, startup: 0.09, active: 0.11, recovery: 0.26, launch: true, sfx: "heavy" }
      ],
      jumpAttack: { dmg: 12, reach: 26, depth: 0.16, sfx: "hit" },
      special: {
        kind: "shockwave", name: "GRITO MATAHERO", dmg: 18, sfx: "grito",
        startup: 0.22, duration: 0.75, text: "¡AAAAH!"
      },
      drawProps(b, C, p) {
        // micrófono con cable
        const atk = p.kind === "attack";
        const ex = atk ? Math.round(10 * p.swing) : 0;
        frontArm(b, C, ex, atk ? -2 : 0);
        const mx = 9 + ex, my = -26 + (atk ? -2 : 0);
        b.px(mx, my - 1, 4, 3, "#3a3a44");
        b.px(mx + 3, my - 2, 3, 5, "#b9b9c4");
        b.px(mx - 6, my + 3, 8, 1, "#2a2a33");
      }
    },

    /* ============================ DAVID ============================ */
    {
      id: "david",
      name: "DAVID",
      full: "David Urbina",
      role: "BATERÍA",
      tagline: "Baquetazo en la cabeza",
      desc: "El más rápido. Combo de cuatro baquetazos y un redoble que muele a todos alrededor.",
      hp: 88, speed: 126, weight: 0.85, meterCost: 40,
      colors: {
        skin: "#c98d5c", hair: "#4a3020", band: "#e6e3dc", longHair: true,
        shirt: "#e8e6e0", logo: "#1b1a20", pants: "#1d1c24", shoe: "#2a2a33"
      },
      combo: [
        { dmg: 5, reach: 22, depth: 0.11, startup: 0.04, active: 0.07, recovery: 0.07, sfx: "hit" },
        { dmg: 5, reach: 22, depth: 0.11, startup: 0.04, active: 0.07, recovery: 0.07, sfx: "hit" },
        { dmg: 6, reach: 23, depth: 0.12, startup: 0.04, active: 0.07, recovery: 0.08, sfx: "hit" },
        { dmg: 12, reach: 25, depth: 0.14, startup: 0.07, active: 0.09, recovery: 0.22, launch: true, sfx: "heavy" }
      ],
      jumpAttack: { dmg: 10, reach: 24, depth: 0.15, sfx: "hit" },
      special: {
        kind: "flurry", name: "BLAST BEAT", dmg: 6, hits: 8, radius: 44, sfx: "blast",
        startup: 0.1, duration: 0.9, text: "¡BLAST BEAT!"
      },
      drawProps(b, C, p) {
        const atk = p.kind === "attack";
        const ex = atk ? Math.round(7 * p.swing) : 0;
        const hi = atk ? -6 + Math.round(6 * p.swing) : 0;
        frontArm(b, C, ex, hi);
        // baquetas
        const sx = 11 + ex, sy = -26 + hi;
        b.px(sx, sy - 6, 2, 9, "#d9a441");
        b.px(sx + 3, sy - 3, 2, 8, "#c08e33");
      }
    },

    /* ============================ JONA ============================ */
    {
      id: "jona",
      name: "JONA",
      full: "Jonathan Aceiton",
      role: "BAJO",
      tagline: "Dispara chismes con la boca",
      desc: "Pelea de lejos: escupe chismes que rebotan en la jeta del que se acerque.",
      hp: 92, speed: 108, weight: 0.95, meterCost: 30,
      colors: {
        skin: "#b57a4a", hair: "#241a14", cap: "#2b4a8a",
        shirt: "#27406e", logo: "#dfe6f2", pants: "#4a5f8a", shoe: "#22222a"
      },
      combo: [
        { dmg: 6, reach: 28, depth: 0.13, startup: 0.07, active: 0.09, recovery: 0.14, sfx: "hit" },
        { dmg: 7, reach: 29, depth: 0.13, startup: 0.07, active: 0.09, recovery: 0.15, sfx: "hit" },
        { dmg: 13, reach: 32, depth: 0.15, startup: 0.1, active: 0.12, recovery: 0.28, launch: true, sfx: "heavy" }
      ],
      jumpAttack: { dmg: 11, reach: 28, depth: 0.15, sfx: "hit" },
      special: {
        kind: "projectile", name: "CHISME MASIVO", dmg: 11, shots: 5, sfx: "chisme",
        startup: 0.12, duration: 0.7, text: "¿SABÍAI QUE...?"
      },
      drawProps(b, C, p) {
        const atk = p.kind === "attack";
        const ex = atk ? Math.round(12 * p.swing) : 0;
        frontArm(b, C, ex, 1);
        // bajo cruzado al cuerpo
        b.px(-10, -20, 16, 5, "#7a3b1f");
        b.px(4, -21, 14, 3, "#3a2416");
        b.px(-11, -22, 4, 8, "#5c2b16");
        if (p.kind === "special") b.px(9, -30, 5, 4, "#f2e8c0");
      }
    },

    /* ============================ KANO ============================ */
    {
      id: "kano",
      name: "KANO",
      full: 'Juan Carlos "Kano" Muñoz',
      role: "GUITARRA",
      tagline: "Guitarrazo en la mandíbula",
      desc: "Lento y pesado. Alcance enorme y un acorde que manda a volar a media cuadra.",
      hp: 118, speed: 90, weight: 1.25, meterCost: 60,
      colors: {
        skin: "#cf9a68", hair: "#101014", longHair: true,
        shirt: "#23222a", logo: "#8a8a96", pants: "#2a2a33", shoe: "#1a1a20"
      },
      combo: [
        { dmg: 10, reach: 34, depth: 0.16, startup: 0.1, active: 0.12, recovery: 0.18, sfx: "hit" },
        { dmg: 12, reach: 36, depth: 0.17, startup: 0.11, active: 0.12, recovery: 0.2, sfx: "hit" },
        { dmg: 20, reach: 40, depth: 0.2, startup: 0.16, active: 0.14, recovery: 0.34, launch: true, sfx: "heavy" }
      ],
      jumpAttack: { dmg: 15, reach: 32, depth: 0.18, sfx: "heavy" },
      special: {
        kind: "arc", name: "SOLO DE FEEDBACK", dmg: 26, reach: 96, sfx: "acorde",
        startup: 0.25, duration: 0.65, text: "¡MATANZA!"
      },
      drawProps(b, C, p) {
        const atk = p.kind === "attack" || p.kind === "special";
        const sw = atk ? p.swing : 0;
        const ex = Math.round(14 * sw);
        const hi = atk ? Math.round(-14 + 20 * sw) : 0;
        frontArm(b, C, Math.max(0, ex - 4), hi);
        // guitarra en V
        const gx = 6 + ex, gy = -24 + hi;
        b.px(gx, gy, 16, 5, "#a01822");
        b.px(gx + 14, gy - 5, 5, 5, "#a01822");
        b.px(gx + 14, gy + 5, 5, 5, "#a01822");
        b.px(gx - 12, gy + 1, 13, 3, "#e0d2a8");
      }
    }
  ];

  ROSTER.forEach((c) => {
    c.draw = function (ctx, x, y, scale, facing, pose, tint) {
      const b = AF.makeBrush(ctx, tint);
      b.setup(x, y, scale, facing);
      drawBody(b, c.colors, pose);
      c.drawProps(b, c.colors, pose);
    };
  });

  AF.ROSTER = ROSTER;
  AF.byId = (id) => ROSTER.find((c) => c.id === id) || ROSTER[0];
})();
