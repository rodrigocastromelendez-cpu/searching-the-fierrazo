/* Atao Final 1 — fauna que se interpone entre Matahero y el escenario. */
(() => {
  "use strict";
  const AF = window.AF;

  function drawEnemyBody(b, C, p) {
    if (p.kind === "down") {
      b.px(-14, -8, 26, 7, C.pants);
      b.px(10, -12, 9, 8, C.skin);
      b.px(2, -13, 7, 3, C.hair);
      return;
    }
    const swing = p.kind === "walk" ? Math.sin(p.t * 10) : 0;
    const breathe = p.kind === "idle" ? Math.round(Math.sin(p.t * 3)) : 0;
    const w = C.wide ? 10 : 7;
    const top = -34 + breathe + (C.tall ? -4 : 0);

    b.px(-6, -14, 5, 14, C.pants);
    b.px(1, -14, 5, 14, C.pants);
    b.px(-7 + swing * 2, -3, 7, 3, C.shoe);
    b.px(1 - swing * 2, -3, 7, 3, C.shoe);

    b.px(-w, top + 8, w * 2, 13 + (C.tall ? 4 : 0), C.shirt);
    b.px(-w - 2, top + 9, 4, 9, C.shirt);
    b.px(-w - 2, top + 17, 4, 4, C.skin);

    b.px(-5, top, 10, 9, C.skin);
    b.px(-5, top - 1, 10, 4, C.hair);
    if (C.cap) { b.px(-6, top - 2, 12, 4, C.cap); b.px(-10, top, 5, 2, C.cap); }
    if (C.mohawk) { for (let i = 0; i < 5; i++) b.px(-3 + i * 2, top - 6 + (i === 2 ? -2 : 0), 2, 6, C.mohawk); }
    b.px(0, top + 4, 2, 2, "#15131a");
    b.px(3, top + 4, 2, 2, "#15131a");
    if (p.kind === "hurt") { b.px(-1, top + 7, 6, 2, "#15131a"); }
  }

  function arm(b, C, extend, y) {
    b.px(5, y, 3 + extend, 4, C.shirt);
    b.px(5 + extend + 2, y, 4, 4, C.skin);
  }

  const ENEMIES = {
    /* -------- carne de mosh: se te tira encima -------- */
    moshero: {
      name: "MOSHERO", hp: 34, speed: 64, dmg: 6, reach: 24, score: 100, meter: 8,
      timing: { startup: 0.24, active: 0.12, recovery: 0.42 },
      ai: { spacing: 26, aggro: 0.85, wander: 0.4 },
      colors: { skin: "#c58a58", hair: "#241c16", shirt: "#3b2f5c", pants: "#2b2b34", shoe: "#1c1c22" },
      drawProps(b, C, p) { arm(b, C, p.kind === "attack" ? Math.round(9 * p.swing) : 0, -25); }
    },

    /* -------- tira botellas desde lejos -------- */
    punkie: {
      name: "PUNKIE SIFÓN", hp: 26, speed: 72, dmg: 8, reach: 20, score: 150, meter: 10,
      timing: { startup: 0.36, active: 0.1, recovery: 0.55 },
      ai: { spacing: 120, aggro: 0.3, wander: 0.7, keepAway: true },
      ranged: { speed: 150, dmg: 8, arc: true },
      colors: { skin: "#bf8050", hair: "#1a1a1f", mohawk: "#d13a3a", shirt: "#1e1e26", pants: "#3f4a3a", shoe: "#4a4a52" },
      drawProps(b, C, p) {
        const ex = p.kind === "attack" ? Math.round(6 * p.swing) : 0;
        arm(b, C, ex, -29);
        b.px(10 + ex, -33, 3, 6, "#5aa05a");
      }
    },

    /* -------- tanque: aguanta los combos livianos -------- */
    guata: {
      name: "GUATA DE CERVEZA", hp: 78, speed: 44, dmg: 13, reach: 28, score: 250, meter: 14,
      timing: { startup: 0.45, active: 0.16, recovery: 0.6 },
      ai: { spacing: 28, aggro: 0.6, wander: 0.25 },
      armor: 9, weight: 1.9,
      colors: { skin: "#cf9a6c", hair: "#3a2a1c", shirt: "#8a4a2a", pants: "#2f3a4a", shoe: "#22221c", wide: true },
      drawProps(b, C, p) {
        arm(b, C, p.kind === "attack" ? Math.round(12 * p.swing) : 0, -23);
        b.px(-8, -19, 16, 8, "#a05c33");
      }
    },

    /* -------- corre, pega y arranca -------- */
    sonidista: {
      name: "SONIDISTA", hp: 30, speed: 104, dmg: 7, reach: 30, score: 200, meter: 10,
      timing: { startup: 0.18, active: 0.1, recovery: 0.5 },
      ai: { spacing: 30, aggro: 1, wander: 0.5, retreat: 0.6 },
      colors: { skin: "#b8825a", hair: "#20201a", cap: "#1d1d24", shirt: "#2c3a2c", pants: "#26262e", shoe: "#3a3a42" },
      drawProps(b, C, p) {
        const ex = p.kind === "attack" ? Math.round(16 * p.swing) : 0;
        arm(b, C, ex, -26);
        b.px(9 + ex, -27, 14, 2, "#4a4a54"); // pedestal de micrófono
        b.px(22 + ex, -29, 4, 5, "#9a9aa6");
      }
    },

    /* ======================= JEFES ======================= */
    portero: {
      name: "EL PORTERO", boss: true, hp: 260, speed: 52, dmg: 15, reach: 34, score: 1500, meter: 16,
      timing: { startup: 0.42, active: 0.18, recovery: 0.55 },
      ai: { spacing: 30, aggro: 0.9, wander: 0.2, charge: true },
      armor: 12, weight: 2.2, scale: 1.22,
      colors: { skin: "#b9814f", hair: "#15151a", shirt: "#101014", pants: "#1a1a20", shoe: "#0e0e12", wide: true, tall: true },
      drawProps(b, C, p) {
        arm(b, C, p.kind === "attack" ? Math.round(16 * p.swing) : 0, -26);
        b.px(-10, -22, 20, 4, "#c9a227"); // credencial de seguridad
        b.px(-2, -21, 5, 2, "#1a1a20");
      }
    },

    tecladista: {
      name: "EL SONIDISTA MALULO", boss: true, hp: 330, speed: 78, dmg: 12, reach: 32, score: 2500, meter: 16,
      timing: { startup: 0.3, active: 0.12, recovery: 0.42 },
      ai: { spacing: 90, aggro: 0.55, wander: 0.6, keepAway: true, charge: true },
      ranged: { speed: 190, dmg: 11, wave: true, cooldown: 1.5 },
      armor: 8, weight: 1.5, scale: 1.1,
      colors: { skin: "#c08a5c", hair: "#2a2118", cap: "#5a2a6a", shirt: "#3a2450", pants: "#242430", shoe: "#1a1a22" },
      drawProps(b, C, p) {
        const ex = p.kind === "attack" ? Math.round(10 * p.swing) : 0;
        arm(b, C, ex, -28);
        b.px(-12, -20, 24, 6, "#2a2a3a"); // consola de sonido
        for (let i = 0; i < 5; i++) b.px(-10 + i * 5, -22, 2, 2, i % 2 ? "#e04a4a" : "#4ae07a");
      }
    },

    productor: {
      name: "EL PRODUCTOR CUÁTICO", boss: true, hp: 460, speed: 70, dmg: 16, reach: 36, score: 5000, meter: 18,
      timing: { startup: 0.28, active: 0.14, recovery: 0.4 },
      ai: { spacing: 60, aggro: 0.75, wander: 0.5, keepAway: true, charge: true, summons: true },
      ranged: { speed: 165, dmg: 12, contract: true, cooldown: 1.2 },
      armor: 14, weight: 2, scale: 1.18,
      colors: { skin: "#d0a074", hair: "#3a3a44", shirt: "#0f2a4a", pants: "#12121a", shoe: "#d8d8dc", tall: true },
      drawProps(b, C, p) {
        const ex = p.kind === "attack" ? Math.round(14 * p.swing) : 0;
        arm(b, C, ex, -27);
        b.px(-3, -25, 5, 12, "#c9302c"); // corbata
        b.px(-8, -26, 4, 13, "#e8e8ee"); // camisa
        if (p.kind === "attack") b.px(11 + ex, -30, 8, 6, "#efe7d2");
      }
    }
  };

  Object.keys(ENEMIES).forEach((id) => {
    const e = ENEMIES[id];
    e.id = id;
    e.draw = function (ctx, x, y, scale, facing, pose, tint) {
      const b = AF.makeBrush(ctx, tint);
      b.setup(x, y, scale * (e.scale || 1), facing);
      drawEnemyBody(b, e.colors, pose);
      e.drawProps(b, e.colors, pose);
    };
  });

  AF.ENEMIES = ENEMIES;
})();
