/* Atao Final 1 — los tres tramos hasta el escenario.
   Cada tramo lleva el nombre de un tema de Matahero. */
(() => {
  "use strict";
  const AF = window.AF;
  const { FLOOR_BACK, FLOOR_FRONT, VIEW_W, VIEW_H } = AF;

  const R = (s) => s.split(" ").map((x) => (x === "." ? null : Number(x)));

  /* ---------- helpers de fondo ---------- */
  function band(ctx, y, h, color) { ctx.fillStyle = color; ctx.fillRect(0, y, VIEW_W, h); }

  function repeat(cam, parallax, spacing, fn) {
    const off = cam * parallax;
    const first = Math.floor(off / spacing) - 1;
    for (let i = first; i < first + VIEW_W / spacing + 3; i++) fn(i * spacing - off, i);
  }

  function floorPlane(ctx, cam, colTop, colBottom, lineColor) {
    const g = ctx.createLinearGradient(0, FLOOR_BACK, 0, VIEW_H);
    g.addColorStop(0, colTop);
    g.addColorStop(1, colBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, FLOOR_BACK, VIEW_W, VIEW_H - FLOOR_BACK);
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1;
    repeat(cam, 1, 64, (x) => {
      ctx.beginPath();
      ctx.moveTo(x + 26, FLOOR_BACK);
      ctx.lineTo(x - 14, VIEW_H);
      ctx.stroke();
    });
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_BACK + 0.5); ctx.lineTo(VIEW_W, FLOOR_BACK + 0.5);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  const STAGES = [
    /* ==================== 1. MATANZA ==================== */
    {
      id: "matanza",
      title: "CALLEJÓN",
      song: "MATANZA",
      hint: "Les cortaron la luz a la tocata. Ábranse paso a combos.",
      width: 2900,
      music: {
        bpm: 192,
        riff: R("40 40 40 43 40 40 45 43 40 40 40 46 45 43 41 40"),
        lead: R(". . . . . . . . 64 . 62 . 59 . 57 ."),
        drums: "k.s.k.s.k.s.k.sb"
      },
      gates: [
        { x: 420, spawn: [["moshero", 2]] },
        { x: 900, spawn: [["moshero", 2], ["punkie", 1]] },
        { x: 1500, spawn: [["moshero", 2], ["guata", 1]] },
        { x: 2050, spawn: [["punkie", 2], ["sonidista", 1]] },
        { x: 2400, boss: "portero", spawn: [["moshero", 1]] }
      ],
      draw(ctx, cam, t) {
        band(ctx, 0, FLOOR_BACK, "#0d0c15");
        // luna
        ctx.fillStyle = "#e8e2c8";
        ctx.beginPath(); ctx.arc(400 - cam * 0.05, 34, 12, 0, 7); ctx.fill();
        // siluetas de edificios lejanos
        ctx.fillStyle = "#151422";
        repeat(cam, 0.25, 96, (x, i) => {
          const h = 44 + ((i * 37) % 46);
          ctx.fillRect(x, FLOOR_BACK - h, 78, h);
        });
        ctx.fillStyle = "#f0c04a";
        repeat(cam, 0.25, 96, (x, i) => {
          for (let w = 0; w < 4; w++) {
            if (((i * 7 + w * 3) % 5) < 2) ctx.fillRect(x + 10 + w * 16, FLOOR_BACK - 30 - ((i + w) % 3) * 12, 6, 8);
          }
        });
        // muro de ladrillo con rejas y grafitis
        ctx.fillStyle = "#3a2422";
        ctx.fillRect(0, FLOOR_BACK - 74, VIEW_W, 74);
        ctx.fillStyle = "#472b28";
        repeat(cam, 0.7, 24, (x, i) => {
          for (let r = 0; r < 6; r++) ctx.fillRect(x + (r % 2 ? 12 : 0), FLOOR_BACK - 72 + r * 12, 22, 10);
        });
        repeat(cam, 0.7, 240, (x, i) => {
          // reja
          ctx.fillStyle = "#12121a";
          ctx.fillRect(x + 40, FLOOR_BACK - 62, 46, 50);
          ctx.strokeStyle = "#2e2e3c";
          for (let b = 0; b < 6; b++) {
            ctx.beginPath(); ctx.moveTo(x + 43 + b * 8, FLOOR_BACK - 62); ctx.lineTo(x + 43 + b * 8, FLOOR_BACK - 12); ctx.stroke();
          }
          // grafiti
          ctx.save();
          ctx.globalAlpha = 0.8;
          AF.text(ctx, i % 2 ? "MATAHERO" : "ATAO FINAL", x + 120, FLOOR_BACK - 52, 15, i % 2 ? "#c1272d" : "#e8e4dc", "left");
          ctx.restore();
          // basurero
          ctx.fillStyle = "#26402e";
          ctx.fillRect(x + 190, FLOOR_BACK - 26, 34, 26);
          ctx.fillStyle = "#1a2c20";
          ctx.fillRect(x + 188, FLOOR_BACK - 30, 38, 5);
        });
        floorPlane(ctx, cam, "#2e2733", "#1b1824", "rgba(255,255,255,0.06)");
        // conos de luz de sodio sobre el pavimento
        ctx.globalAlpha = 0.12;
        ctx.fillStyle = "#ff9f1c";
        repeat(cam, 1, 240, (x) => {
          ctx.beginPath();
          ctx.moveTo(x + 40, FLOOR_BACK); ctx.lineTo(x + 118, FLOOR_BACK);
          ctx.lineTo(x + 150, VIEW_H); ctx.lineTo(x + 8, VIEW_H);
          ctx.fill();
        });
        ctx.globalAlpha = 0.14;
        repeat(cam, 1, 240, (x) => { ctx.beginPath(); ctx.ellipse(x + 80, 236, 34, 8, 0, 0, 7); ctx.fill(); });
        ctx.globalAlpha = 1;
      }
    },

    /* ============ 2. ANTEOJERAS IDEOLÓGICAS ============ */
    {
      id: "anteojeras",
      title: "EL TOCATORIO",
      song: "ANTEOJERAS IDEOLÓGICAS",
      hint: "Adentro huele a cerveza tibia y a cable quemado.",
      width: 3100,
      music: {
        bpm: 206,
        riff: R("38 38 41 38 38 43 38 38 38 41 43 44 43 41 40 38"),
        lead: R(". . 62 . . 60 . . . 62 . 65 . 63 . ."),
        drums: "k.s.k.s.kbs.k.sb"
      },
      gates: [
        { x: 400, spawn: [["moshero", 2], ["sonidista", 1]] },
        { x: 950, spawn: [["punkie", 2], ["moshero", 1]] },
        { x: 1450, spawn: [["guata", 2]] },
        { x: 1950, spawn: [["sonidista", 2], ["moshero", 2]] },
        { x: 2350, spawn: [["punkie", 1], ["guata", 1], ["moshero", 1]] },
        { x: 2600, boss: "tecladista", spawn: [] }
      ],
      draw(ctx, cam, t) {
        band(ctx, 0, FLOOR_BACK, "#160f1c");
        // pared con afiches de tocatas
        ctx.fillStyle = "#241a2c";
        ctx.fillRect(0, 0, VIEW_W, FLOOR_BACK);
        repeat(cam, 0.55, 150, (x, i) => {
          ctx.fillStyle = ["#c1272d", "#e8e4dc", "#f0c04a", "#4a2a6a"][i & 3];
          ctx.save();
          ctx.translate(x + 30, 44 + ((i * 17) % 30));
          ctx.rotate((((i * 13) % 7) - 3) * 0.012);
          ctx.fillRect(0, 0, 44, 58);
          ctx.fillStyle = "rgba(0,0,0,0.75)";
          ctx.fillRect(3, 3, 38, 52);
          AF.text(ctx, "MATA", 6, 12, 11, "#e8e4dc", "left", false);
          AF.text(ctx, "HERO", 6, 24, 11, "#c1272d", "left", false);
          AF.text(ctx, "EN VIVO", 6, 40, 7, "#8a8494", "left", false);
          ctx.restore();
        });
        // barra + parlantes
        repeat(cam, 0.8, 320, (x) => {
          ctx.fillStyle = "#3a2a1e";
          ctx.fillRect(x, FLOOR_BACK - 34, 150, 34);
          ctx.fillStyle = "#54402c";
          ctx.fillRect(x, FLOOR_BACK - 38, 150, 6);
          for (let bt = 0; bt < 7; bt++) {
            ctx.fillStyle = bt % 2 ? "#7ac07a" : "#c0a34a";
            ctx.fillRect(x + 12 + bt * 18, FLOOR_BACK - 50, 5, 12);
          }
          // torre de parlantes
          ctx.fillStyle = "#101016";
          ctx.fillRect(x + 200, FLOOR_BACK - 78, 40, 78);
          ctx.fillStyle = "#1e1e28";
          for (let s = 0; s < 3; s++) {
            ctx.beginPath();
            ctx.arc(x + 220, FLOOR_BACK - 62 + s * 24, 12 + Math.sin(t * 8 + s) * 0.8, 0, 7);
            ctx.fill();
          }
        });
        floorPlane(ctx, cam, "#382a3c", "#1e1522", "rgba(255,255,255,0.06)");
        // luces de colores barriendo el piso
        ctx.globalAlpha = 0.055;
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = ["#c1272d", "#4a7ae0", "#e0c04a"][i];
          const cx = VIEW_W / 2 + Math.sin(t * 0.9 + i * 2) * 190;
          ctx.beginPath();
          ctx.moveTo(cx, 0); ctx.lineTo(cx - 52, VIEW_H); ctx.lineTo(cx + 52, VIEW_H);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    },

    /* ============ 3. IDEALISMO INOPERANTE ============ */
    {
      id: "idealismo",
      title: "EL ESCENARIO",
      song: "IDEALISMO INOPERANTE",
      hint: "Último atao. Si ganan, tocan.",
      width: 2700,
      music: {
        bpm: 224,
        riff: R("35 35 35 40 35 35 38 37 35 35 42 41 40 38 37 35"),
        lead: R("59 . 57 . 55 . 57 . 59 . 62 . 60 . 59 ."),
        drums: "bbsbbbsbbbsbbbsb"
      },
      gates: [
        { x: 400, spawn: [["sonidista", 2], ["moshero", 1]] },
        { x: 900, spawn: [["guata", 1], ["punkie", 2]] },
        { x: 1400, spawn: [["moshero", 3], ["sonidista", 1]] },
        { x: 1850, spawn: [["guata", 2], ["punkie", 1]] },
        { x: 2200, boss: "productor", spawn: [] }
      ],
      draw(ctx, cam, t) {
        band(ctx, 0, FLOOR_BACK, "#0a0a12");

        // truss y focos de colores colgando arriba
        ctx.fillStyle = "#1a1a22";
        ctx.fillRect(0, 8, VIEW_W, 6);
        repeat(cam, 0.15, 40, (x, i) => {
          const col = ["#c1272d", "#4a7ae0", "#e0c04a"][i % 3];
          ctx.fillStyle = "#101018";
          ctx.fillRect(x, 14, 12, 9);
          const on = Math.sin(t * 5 + i) > -0.2;
          ctx.fillStyle = on ? col : "#20202a";
          ctx.fillRect(x + 2, 21, 8, 3);
          if (on) {
            ctx.save();
            ctx.globalAlpha = 0.07;
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.moveTo(x + 2, 24); ctx.lineTo(x + 10, 24);
            ctx.lineTo(x + 46, FLOOR_BACK); ctx.lineTo(x - 34, FLOOR_BACK);
            ctx.fill();
            ctx.restore();
          }
        });

        // público saltando al fondo
        ctx.fillStyle = "#08080e";
        repeat(cam, 0.35, 14, (x, i) => {
          const jump = Math.abs(Math.sin(t * 6 + i * 1.7)) * 6;
          ctx.fillRect(x, FLOOR_BACK - 34 - jump, 10, 34 + jump);
          ctx.beginPath(); ctx.arc(x + 5, FLOOR_BACK - 37 - jump, 5, 0, 7); ctx.fill();
        });

        // muralla de amplificadores
        repeat(cam, 0.75, 120, (x, i) => {
          ctx.fillStyle = "#16161d";
          ctx.fillRect(x, FLOOR_BACK - 84, 104, 84);
          ctx.fillStyle = "#22222c";
          ctx.fillRect(x, FLOOR_BACK - 86, 104, 4);
          // rejilla del cabezal
          ctx.fillStyle = "#0b0b10";
          ctx.fillRect(x + 7, FLOOR_BACK - 76, 90, 42);
          ctx.fillStyle = "#1c1c26";
          for (let gy = 0; gy < 7; gy++) {
            for (let gx = 0; gx < 15; gx++) ctx.fillRect(x + 9 + gx * 6, FLOOR_BACK - 74 + gy * 6, 3, 3);
          }
          ctx.strokeStyle = "#33333f";
          ctx.strokeRect(x + 6.5, FLOOR_BACK - 76.5, 91, 43);
          // panel de control con logo
          ctx.fillStyle = "#c9a227";
          ctx.fillRect(x + 30, FLOOR_BACK - 26, 44, 9);
          AF.text(ctx, "MATAHERO", x + 33, FLOOR_BACK - 25, 8, "#141414", "left", false);
          ctx.fillStyle = (t * 4 + i) % 2 < 1 ? "#ff4444" : "#5a1414";
          ctx.fillRect(x + 88, FLOOR_BACK - 24, 5, 5);
        });

        // la batería, sobre su tarima
        repeat(cam, 0.75, 480, (x) => {
          ctx.fillStyle = "#101018";
          ctx.fillRect(x + 196, FLOOR_BACK - 12, 92, 12);
          ctx.fillStyle = "#7a1b22";
          ctx.beginPath(); ctx.ellipse(x + 242, FLOOR_BACK - 26, 26, 18, 0, 0, 7); ctx.fill();
          ctx.fillStyle = "#e8e4dc";
          ctx.beginPath(); ctx.ellipse(x + 242, FLOOR_BACK - 26, 17, 11, 0, 0, 7); ctx.fill();
          ctx.fillStyle = "#7a1b22";
          AF.text(ctx, "MH", x + 242, FLOOR_BACK - 32, 10, "#7a1b22", "center", false);
          // platillos
          ctx.fillStyle = "#c9a227";
          ctx.fillRect(x + 206, FLOOR_BACK - 54 + Math.sin(t * 9) * 1.5, 26, 2);
          ctx.fillRect(x + 254, FLOOR_BACK - 60 + Math.sin(t * 7 + 1) * 1.5, 26, 2);
          ctx.fillStyle = "#3a3a46";
          ctx.fillRect(x + 218, FLOOR_BACK - 52, 2, 26);
          ctx.fillRect(x + 266, FLOOR_BACK - 58, 2, 32);
        });

        floorPlane(ctx, cam, "#2b2434", "#15121c", "rgba(255,255,255,0.07)");
        // flashes del escenario
        ctx.globalAlpha = 0.07 + Math.abs(Math.sin(t * 9)) * 0.07;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, VIEW_W, VIEW_H);
        ctx.globalAlpha = 1;
      }
    }
  ];

  AF.STAGES = STAGES;

  AF.MENU_MUSIC = {
    bpm: 168,
    riff: R("40 . 40 . 43 . 45 . 40 . 40 . 46 . 45 ."),
    lead: R(". . . . . . . . 64 . 67 . 66 . 64 ."),
    drums: "k...s...k...s..."
  };
})();
