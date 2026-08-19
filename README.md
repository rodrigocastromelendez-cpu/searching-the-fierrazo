# ATAO FINAL 1

Beat 'em up prototipo (estilo *Final Fight* / *Streets of Rage*) de la banda de
**crossover thrash / thrashcore** [**Matahero**](https://matahero.bandcamp.com/),
de Santiago de Chile.

> Les cortaron la luz a la tocata y se llevaron los equipos.
> Matahero se abre paso a combos, callejón adentro, hasta el escenario.

Corre en cualquier navegador. Sin dependencias, sin build, sin assets externos:
todo el arte es pixel dibujado por código y toda la música es chiptune generada
con la Web Audio API.

---

## Cómo se juega

| Acción | Teclado | Táctil |
|---|---|---|
| Moverse (incluye profundidad) | `← → ↑ ↓` o `WASD` | cruceta |
| Golpe / combo | `J`, `Z` o `ESPACIO` | **GOLPE** |
| Saltar (y patada voladora) | `K` o `X` | **SALTO** |
| Especial | `L` o `C` | **FURIA** |
| Pausa | `P` o `ESC` | ❚❚ |

- Los golpes encadenados terminan en un **remate que bota** al enemigo.
- La **barra azul (furia)** se llena pegando y recibiendo; al llenarse habilita el especial.
- 🌭 **completo** = +30 de vida · 🍺 **chela** = +45 de furia.
- La pantalla se traba hasta limpiar la oleada; ahí aparece **AVANZA →**.

## Los cuatro jugables

| Personaje | Rol | Cómo pelea | Especial |
|---|---|---|---|
| **Yuri** | voz | equilibrado, combo de 3 con micrófono | **GRITO MATAHERO** — anillo de ruido que revienta todo a su alrededor |
| **David** | batería | el más rápido, combo de 4 baquetazos a la cabeza | **BLAST BEAT** — 8 impactos seguidos en el radio corto |
| **Jona** | bajo | alcance medio, pelea a distancia | **CHISME MASIVO** — escupe 5 chismes teledirigidos |
| **Kano** | guitarra | lento, el que más aguanta y más lejos llega | **SOLO DE FEEDBACK** — guitarrazo en arco que manda a volar |

## Los tres tramos

Cada tramo lleva el nombre de un tema de la banda:

1. **Callejón — "Matanza"** · jefe: *El Portero*
2. **El Tocatorio — "Anteojeras Ideológicas"** · jefe: *El Sonidista Malulo*
3. **El Escenario — "Idealismo Inoperante"** · jefe: *El Productor Cuático*

Enemigos comunes: Moshero, Punkie Sifón (tira botellas), Guata de Cerveza
(aguanta los golpes livianos) y Sonidista (rápido, pega con el pedestal).

---

## Referencias de la banda usadas

Los personajes y los nombres de los tramos salen de material público de Matahero:

- Banda de Santiago de Chile, formada en 2003, activa e independiente; temáticas
  de política y violencia. ([Metal Archives](https://www.metal-archives.com/bands/Matahero/34504))
- Formación: **Yury "Trabalenguas" Salinas** (voz), **David Urbina** (batería),
  **Jonathan Aceiton** (bajo) y **Juan Carlos "Kano" Muñoz** (guitarra).
- *Matahero LP* (2013): *Matanza*, *Muertos y Enterrados*, *Respuesta Psicótica*,
  *Como Despojos*, *Ensamble*, *Mutantes Pensantes Soñantes*, *Indulto*,
  *Anteojeras Ideológicas*, *Ojos Pesados*.
- EP *Idealismo Inoperante* (2011). ([Bandcamp](https://matahero.bandcamp.com/))

Los jefes y la historia son inventados para el juego. **Esto es un proyecto de
fans, no es material oficial de la banda.**

---

## Correrlo

Abrí `index.html` en el navegador, o levantá un servidor estático:

```bash
npx http-server -p 8080 .
# después: http://127.0.0.1:8080
```

### Publicado

Cada push a `master` dispara `.github/workflows/pages.yml`, que sube el
directorio tal cual a GitHub Pages:

**https://rodrigocastromelendez-cpu.github.io/searching-the-fierrazo/**

`dist/atao-final-1.html` es el juego entero en un solo archivo, para subirlo a
lugares donde no entra más que uno. Se regenera con `node build-single.mjs`.

## Estructura

```
index.html          pantallas (título, selección, juego, overlays)
build-single.mjs    empaqueta todo en dist/atao-final-1.html
styles.css          interfaz y botones táctiles
src/core.js         utilidades, input (teclado + touch), audio chiptune, pincel de píxeles
src/roster.js       los 4 Matahero: stats, combos, especiales y su dibujo
src/enemies.js      enemigos comunes y jefes
src/stages.js       los 3 tramos: fondos, oleadas y riffs
src/game.js         peleadores, IA, golpes, proyectiles y efectos
src/main.js         estados de juego, oleadas, HUD y pegamento con el DOM
```

El plano de juego usa `x` (avance), `z` (profundidad, 0 al fondo y 1 adelante) e
`y` (altura). `AF.floorY(z)` convierte profundidad en `y` de pantalla y
`AF.depthScale(z)` achica lo que está al fondo.

## Historia del repo

Este repo alojaba antes *Searching The Fierrazo*, un clon de Mario. Atao Final 1
lo reemplazó en la raíz; el juego viejo sigue en la historia de git, en el commit
`aef95b6` y anteriores.

## Qué falta (prototipo v0.1)

- Agarres y lanzamientos (el *piledriver* de Final Fight).
- Cooperativo de 2 jugadores en la misma pantalla.
- Más oleadas y variedad de enemigos por tramo; enemigos con arma.
- Música real de la banda en vez del chiptune.
- Puerto a Unity o Godot si el prototipo convence.
