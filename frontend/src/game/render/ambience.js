// La hora y el aire de la Cota Vieja. Atardecer hasta que él encuentra la
// primera pista; después, noche de afiche: lluvia, faroles y grano.
// Todo se calcula a partir del reloj: no guarda nada en la partida.

import { VIEW, WORLD_ZOOM } from "../engine/config.js";
import { GAME_ART } from "../art/gameArt.js";
import { rect } from "./ui.js";

export const isNight = (run) => Boolean(run.flags.pista_leida);

// Afuera cambia todo con la hora; adentro, solo lo que se ve por la ventana.
export function tileName(state, name) {
  if (!isNight(state.run) || !(state.scene.visual.outdoor || name === "w.window")) return name;
  return GAME_ART[`${name}@night`] ? `${name}@night` : name;
}

const noise = (n) => {
  const value = Math.sin(n * 12.9898) * 43758.5453;
  return value - Math.floor(value);
};

export function drawShadow(ctx, state, entity) {
  const x = Math.round(entity.x + entity.w / 2);
  const y = Math.round(entity.y + entity.h);
  rect(ctx, x - 7, y - 2, 14, 3, "rgba(8,4,8,0.35)");
  // El sol bajo estira las sombras.
  if (!state.scene.visual.outdoor || isNight(state.run)) return;
  for (let i = 1; i <= 5; i += 1) rect(ctx, x - 6 + i * 4, y - 2 + i, 12 - i, 1, "rgba(40,10,20,0.28)");
}

const PIGEONS = [[392, 396], [404, 408], [520, 398], [532, 410], [500, 356], [646, 420]];

// Palomas de la plaza: salen volando cuando alguien se acerca.
function drawPigeons(ctx, state) {
  const { player, time } = state;
  state.fled ??= {};
  PIGEONS.forEach(([x, y], index) => {
    const near = Math.hypot(player.x - x, player.y - y) < 34;
    if (near && state.fled[index] === undefined) state.fled[index] = time;
    const gone = state.fled[index] === undefined ? 0 : time - state.fled[index];
    if (gone > 12) delete state.fled[index];
    if (gone > 1.4) return;
    const px = Math.round(x + gone * (noise(index) - 0.5) * 120);
    const py = Math.round(y - gone * 90);
    const peck = !gone && Math.sin(time * 5 + index * 2) > 0.7 ? 1 : 0;
    rect(ctx, px, py, 6, 3, "#6f6874");
    rect(ctx, px + 5, py - 2 + peck * 2, 2, 2, "#8d8590");
    if (gone) rect(ctx, px + 1, py + (Math.sin(time * 30) > 0 ? -3 : 3), 3, 2, "#8d8590");
  });
}

// Cosas del mundo que van por encima de los personajes.
export function drawAir(ctx, state) {
  const { scene, time, camera } = state;
  if (scene.id === "barrio") {
    drawPigeons(ctx, state);
    for (const [sag, y] of [[14, 40], [20, 52]]) {
      ctx.strokeStyle = "rgba(12,8,12,0.75)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < scene.world.w; x += 224) {
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 112, y + sag * 2, x + 224, y);
      }
      ctx.stroke();
    }
  }
  if (scene.id === "cafeteria") {
    // Vapor de «la vieja», la máquina de café.
    for (let i = 0; i < 4; i += 1) {
      const age = (time * 0.6 + i / 4) % 1;
      rect(ctx, 150 + Math.sin(age * 8 + i) * 3, 94 - age * 22, 2, 2, `rgba(236,227,207,${0.5 * (1 - age)})`);
    }
  }
  if (scene.visual.outdoor && !isNight(state.run)) {
    for (let i = 0; i < 26; i += 1) {
      const fall = (time * (0.04 + noise(i) * 0.05) + noise(i + 9)) % 1;
      const x = camera.x + ((noise(i + 3) * 360 + fall * 60 + Math.sin(time * 2 + i) * 6) % 340) - 10;
      rect(ctx, x, camera.y + fall * 190, 3, 2, i % 2 ? "#d9772e" : "#a8452a");
    }
  }
}

// Destello sobre lo que todavía se puede juntar.
export function drawSparkle(ctx, entity, time) {
  const beat = (time * 0.8 + entity.x * 0.07) % 1;
  if (beat > 0.35) return;
  const x = Math.round(entity.x + 12);
  const y = Math.round(entity.y + 2);
  const size = beat < 0.18 ? 3 : 1;
  rect(ctx, x - size, y, size * 2 + 1, 1, "#ffe9b0");
  rect(ctx, x, y - size, 1, size * 2 + 1, "#ffe9b0");
}

function glow(ctx, state, x, y, radius, color) {
  const sx = (x - state.camera.x) * WORLD_ZOOM;
  const sy = (y - state.camera.y) * WORLD_ZOOM;
  if (sx < -radius || sy < -radius || sx > VIEW.w + radius || sy > VIEW.h + radius) return;
  const gradient = ctx.createRadialGradient(sx, sy, 2, sx, sy, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
}

export function drawSunset(ctx, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  gradient.addColorStop(0, "rgba(255,128,36,0.22)");
  gradient.addColorStop(0.55, "rgba(235,90,48,0.10)");
  gradient.addColorStop(1, "rgba(84,22,70,0.24)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  glow(ctx, state, state.camera.x, state.camera.y, 380, "rgba(150,70,10,0.35)");
  ctx.restore();
}

export function drawNight(ctx, state) {
  const { time, camera } = state;
  // Cielo rojo de afiche arriba, negro abajo.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  sky.addColorStop(0, "rgba(160,20,24,0.24)");
  sky.addColorStop(0.6, "rgba(60,8,20,0.08)");
  sky.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const light of state.scene.visual.lamps) glow(ctx, state, light.x, light.y, light.radius * 1.5, "rgba(196,116,28,0.50)");
  // El violeta es de NORA y de nadie más.
  glow(ctx, state, 662, 188, 90, `rgba(120,50,190,${0.34 + Math.sin(time * 7) * 0.05})`);
  ctx.restore();

  for (let i = 0; i < 90; i += 1) {
    const fall = (time * (1.3 + noise(i) * 0.7) + noise(i + 5)) % 1;
    const x = (noise(i + 2) * (VIEW.w + 80) - camera.x * WORLD_ZOOM - fall * 50) % (VIEW.w + 80);
    rect(ctx, x < 0 ? x + VIEW.w + 80 : x, fall * VIEW.h, 1, 8, "rgba(178,196,226,0.34)");
  }
  const seed = Math.floor(time * 12);
  for (let i = 0; i < 140; i += 1) {
    rect(ctx, noise(i + seed) * VIEW.w, noise(i * 3 + seed) * VIEW.h, 2, 2, "rgba(236,227,207,0.07)");
  }
}
