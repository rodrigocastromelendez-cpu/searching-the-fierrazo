/* Arma un único HTML con todo adentro (CSS y los 6 módulos JS en línea).
   Sirve para publicarlo donde solo se puede subir un archivo.
   Uso: node build-single.mjs  ->  dist/atao-final-1.html */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const SRC = ["src/core.js", "src/roster.js", "src/enemies.js", "src/stages.js", "src/game.js", "src/main.js"];
const html = readFileSync("index.html", "utf8");

// el cuerpo tal cual está en index.html, sin los scripts sueltos
const body = html
  .slice(html.indexOf("<body>") + 6, html.indexOf("</body>"))
  .replace(/\n*<script src="src\/[^"]+"><\/script>/g, "")
  .trim();

const css = readFileSync("styles.css", "utf8");
const js = SRC.map((f) => `/* ===== ${f} ===== */\n${readFileSync(f, "utf8")}`).join("\n");

for (const chunk of [css, js]) {
  if (/<\/script/i.test(chunk)) throw new Error("hay un </script> en el código: rompería el HTML");
}

const out = `<title>Atao Final 1</title>
<meta name="description" content="Beat 'em up prototipo de Matahero: elegí entre Yuri, David, Jona y Kano y ábranse paso a combos hasta el escenario.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bungee&family=Share+Tech+Mono&display=swap" rel="stylesheet">
<style>
${css}
</style>

${body}

<script>
${js}
</script>
`;

mkdirSync("dist", { recursive: true });
writeFileSync("dist/atao-final-1.html", out);
console.log("dist/atao-final-1.html", (out.length / 1024).toFixed(1) + " KB");
