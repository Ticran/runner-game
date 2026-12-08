// La pelea contra NORA alterna dos momentos: esquivar sus ataques y devolverle
// un riff. No dibuja ni suena; anuncia lo que pasa en `events`.

import { clamp } from "./movement.js";
import { SONGS, riffChart } from "../content/songs.js";

export const ARENA = { x: 58, y: 80, w: 350, h: 180 };
export const PLAYER = { w: 10, h: 14, speed: 165 };
export const MAX_INTEGRITY = 20;
export const LEAD = 1.5; // lo que tarda la primera nota en llegar a la línea

export const LEVELS = {
  acustico: { name: "Acústico", warn: 0.85, speed: 0.8, damage: 0.65, perfect: 0.09, good: 0.17 },
  electrico: { name: "Eléctrico", warn: 0.6, speed: 1, damage: 1, perfect: 0.065, good: 0.13 },
  distorsion: { name: "Distorsión", warn: 0.48, speed: 1.2, damage: 1.15, perfect: 0.05, good: 0.1 },
};

const DASH = { time: 0.16, speed: 480, cooldown: 0.8 };
const INVULNERABLE = 0.8;
const HP_PER_ROUND = 65; // un riff tocado al 70 % o más vale una ronda
const INTRO = 1.6;

function randomFrom(seed) {
  let value = seed >>> 0 || 1;
  return () => {
    value ^= value << 13;
    value ^= value >>> 17;
    value ^= value << 5;
    return (value >>> 0) / 4294967296;
  };
}

const beam = (t0, warn, x, y, w, h, extra) => ({ kind: "beam", t0, warn, live: 0.22, x, y, w, h, ...extra });
const bullet = (t0, x, y, vx, vy) => ({ kind: "bullet", t0, x, y, vx, vy, r: 5 });

// Una bala apuntada a donde está el jugador cuando sale.
const aimed = (t0, x, y, speed) => ({ kind: "bullet", t0, x, y, vx: 0, vy: 0, r: 5, aim: speed });

const PATTERNS = {
  // Dos de tres franjas. La libre solo se mueve de a un lugar.
  filas({ rng, level }) {
    const list = [];
    let safe = 1;
    for (let i = 0; i < 6; i += 1) {
      const move = safe === 1 ? (rng() < 0.5 ? -1 : 1) : 1 - safe;
      safe += move;
      for (let row = 0; row < 3; row += 1) {
        if (row !== safe) list.push(beam(i * (level.warn + 0.3), level.warn, ARENA.x, ARENA.y + row * 60, ARENA.w, 60));
      }
    }
    return list;
  },
  // Columnas alternadas, con notas cruzando por arriba.
  columnas({ rng, level }) {
    const list = [];
    const first = rng() < 0.5 ? 0 : 1;
    for (let i = 0; i < 7; i += 1) {
      for (let column = (first + i) % 2; column < 5; column += 2) {
        list.push(beam(i * (level.warn + 0.28), level.warn, ARENA.x + column * 70, ARENA.y, 70, ARENA.h));
      }
    }
    for (let i = 0; i < 4; i += 1) {
      list.push(bullet(0.6 + i * 1.2, ARENA.x - 8, ARENA.y + 20 + rng() * 140, 110 * level.speed, 0));
    }
    return list;
  },
  // Lluvia de notas y, cada tanto, una directa a vos.
  lluvia({ rng, level }) {
    const list = [];
    for (let i = 0; i < 38; i += 1) {
      list.push(bullet(i * 0.14, ARENA.x + 6 + rng() * (ARENA.w - 12), ARENA.y - 8, (rng() - 0.5) * 30, (105 + rng() * 45) * level.speed));
    }
    for (let i = 0; i < 5; i += 1) list.push(aimed(0.5 + i, rng() < 0.5 ? ARENA.x : ARENA.x + ARENA.w, ARENA.y, 150 * level.speed));
    return list;
  },
  // Cuadrados que te siguen y se fijan antes de golpear.
  persigue({ rng, level }) {
    const list = [];
    for (let i = 0; i < 8; i += 1) {
      list.push(beam(i * (level.warn + 0.12), level.warn, ARENA.x, ARENA.y, 74, 74, { chase: true }));
    }
    for (let i = 0; i < 5; i += 1) {
      list.push(bullet(0.4 + i * 1.1, ARENA.x + ARENA.w + 8, ARENA.y + 14 + rng() * 150, -125 * level.speed, 0));
    }
    return list;
  },
  // El aviso aparece en un lado y a último momento salta al otro.
  amague({ rng, level }) {
    const list = [];
    for (let i = 0; i < 5; i += 1) {
      const left = rng() < 0.5;
      const half = ARENA.w / 2;
      const final = { x: left ? ARENA.x : ARENA.x + half };
      const fake = { x: left ? ARENA.x + half : ARENA.x, y: ARENA.y, w: half, h: ARENA.h };
      // Después del salto queda tiempo justo para cruzar con dash.
      const switchAt = 0.35;
      const warn = switchAt + level.warn + 0.3;
      list.push(beam(i * (warn + 0.35), warn, final.x, ARENA.y, half, ARENA.h, { fake, switchAt }));
    }
    for (let i = 0; i < 4; i += 1) list.push(aimed(0.9 + i * 1.5, ARENA.x + ARENA.w / 2, ARENA.y - 6, 125 * level.speed));
    return list;
  },
  // Ondas que bajan desde NORA, con un hueco para pasar.
  onda({ rng, level }) {
    const list = [];
    for (let i = 0; i < 4; i += 1) {
      list.push({
        kind: "ring",
        t0: i * 1.55,
        warn: level.warn,
        cx: ARENA.x + ARENA.w / 2,
        cy: ARENA.y - 24,
        speed: 92 * level.speed,
        gap: 0.7 + rng() * (Math.PI - 1.4), // siempre hacia adentro
        gapSize: 0.85,
      });
    }
    for (let i = 0; i < 4; i += 1) {
      list.push(aimed(0.9 + i * 1.4, rng() < 0.5 ? ARENA.x : ARENA.x + ARENA.w, ARENA.y + rng() * ARENA.h, 120 * level.speed));
    }
    return list;
  },
};

const overlaps = (x, y, rect) => x < rect.x + rect.w && x + PLAYER.w > rect.x && y < rect.y + rect.h && y + PLAYER.h > rect.y;

function endOf(hazard) {
  if (hazard.kind === "beam") return hazard.t0 + hazard.warn + hazard.live;
  if (hazard.kind === "ring") return hazard.t0 + hazard.warn + 300 / hazard.speed;
  const along = Math.abs(hazard.vx) > Math.abs(hazard.vy) ? ARENA.w / Math.abs(hazard.vx || 1) : ARENA.h / Math.abs(hazard.vy || 120);
  return hazard.t0 + Math.min(3, along) + 0.1;
}

function touches(hazard, x, y, time) {
  if (hazard.done) return false;
  const age = time - hazard.t0;
  if (age < 0) return false;
  if (hazard.kind === "beam") {
    return age >= hazard.warn && age < hazard.warn + hazard.live && overlaps(x, y, hazard);
  }
  if (hazard.kind === "ring") {
    const radius = (age - hazard.warn) * hazard.speed;
    if (radius <= 0) return false;
    const dx = x + PLAYER.w / 2 - hazard.cx;
    const dy = y + PLAYER.h / 2 - hazard.cy;
    if (Math.abs(Math.hypot(dx, dy) - radius) > 7) return false;
    const diff = Math.atan2(Math.sin(Math.atan2(dy, dx) - hazard.gap), Math.cos(Math.atan2(dy, dx) - hazard.gap));
    return Math.abs(diff) > hazard.gapSize / 2;
  }
  if (hazard.aim) return false; // todavía no salió
  const bx = hazard.x + hazard.vx * age;
  const by = hazard.y + hazard.vy * age;
  return overlaps(x, y, { x: bx - hazard.r, y: by - hazard.r, w: hazard.r * 2, h: hazard.r * 2 });
}

// Lo que se ve avisado: el rectángulo, que en un amague miente al principio.
export function warningRect(hazard, time) {
  const age = time - hazard.t0;
  if (hazard.kind !== "beam" || age < 0 || age >= hazard.warn + hazard.live) return null;
  return hazard.fake && age < hazard.switchAt ? hazard.fake : hazard;
}

export function hitAt(fight, x, y, time) {
  return fight.hazards.some((hazard) => touches(hazard, x, y, time));
}

function startIntro(fight) {
  fight.phase = "intro";
  fight.time = 0;
  fight.length = fight.round === 0 ? INTRO + 1 : INTRO * 0.6;
  fight.hazards = [];
  fight.notes = [];
}

function startDodge(fight) {
  const wave = fight.waves[fight.round % fight.waves.length];
  fight.phase = "dodge";
  fight.time = 0;
  fight.hazards = PATTERNS[wave.pattern]({ rng: fight.rng, level: LEVELS[fight.level] });
  fight.length = Math.max(...fight.hazards.map(endOf)) + 0.35;
  fight.events.push({ type: "dodge" });
}

function startRiff(fight) {
  const song = SONGS[fight.song];
  fight.phase = "riff";
  fight.time = 0;
  fight.hazards = [];
  fight.notes = riffChart(song, fight.round, fight.level).map((note) => ({ ...note, time: note.time + LEAD, state: null }));
  fight.length = fight.notes.at(-1).time + 0.7;
  fight.strays = 0;
  fight.combo = 0;
  fight.events.push({ type: "riff", lead: LEAD });
}

function endRiff(fight) {
  const value = { perfecto: 1, bien: 0.65 };
  const played = fight.notes.reduce((total, note) => total + (value[note.state] ?? 0), 0);
  const score = Math.max(0, played - fight.strays * 0.6) / fight.notes.length;
  const damage = score < 0.35 ? 0 : Math.round(score * 100);
  fight.nora = Math.max(0, fight.nora - damage);
  // Tocar bien devuelve integridad: la guitarra también es defensa.
  const heal = damage ? Math.min(MAX_INTEGRITY - fight.integrity, Math.round(score * 8)) : 0;
  fight.integrity += heal;
  fight.phase = "impact";
  fight.time = 0;
  fight.length = 1.1;
  fight.note = damage ? `¡Riff! NORA -${damage}${heal ? ` · vos +${heal}` : ""}` : "NORA ni lo sintió.";
  fight.events.push({ type: damage ? "blow" : "fizzle" });
  fight.round += 1;
}

export function createFight({ waves, level = "electrico", seed = Date.now(), song = "pelea", latency = 0 }) {
  const maxNora = HP_PER_ROUND * waves.length;
  const fight = {
    waves,
    level: LEVELS[level] ? level : "electrico",
    song,
    latency,
    rng: randomFrom(seed),
    round: 0,
    clock: 0,
    integrity: MAX_INTEGRITY,
    nora: maxNora,
    maxNora,
    player: { x: ARENA.x + (ARENA.w - PLAYER.w) / 2, y: ARENA.y + (ARENA.h - PLAYER.h) / 2, w: PLAYER.w, h: PLAYER.h },
    facing: { dx: 0, dy: -1 },
    dashing: 0,
    cooldown: 0,
    safe: 0,
    note: "",
    flash: 0,
    shake: 0,
    combo: 0,
    strays: 0,
    judgement: null,
    events: [],
    result: null,
  };
  startIntro(fight);
  return fight;
}

export function pressLane(fight, lane) {
  if (fight.phase !== "riff" || fight.result) return;
  const level = LEVELS[fight.level];
  const now = fight.time - fight.latency;
  const note = fight.notes
    .filter((item) => !item.state && item.lane === lane && Math.abs(item.time - now) <= level.good)
    .sort((a, b) => Math.abs(a.time - now) - Math.abs(b.time - now))[0];
  if (!note) {
    fight.strays += 1;
    fight.combo = 0;
    fight.judgement = { text: "¡No!", lane, time: fight.clock };
    fight.events.push({ type: "stray" });
    return;
  }
  note.state = Math.abs(note.time - now) <= level.perfect ? "perfecto" : "bien";
  fight.combo += 1;
  fight.judgement = { text: note.state === "perfecto" ? "¡Perfecto!" : "Bien", lane, time: fight.clock };
  fight.events.push({ type: "note", midi: note.midi });
}

function movePlayer(fight, dt, input) {
  const length = Math.hypot(input.dx, input.dy);
  if (length) fight.facing = { dx: input.dx / length, dy: input.dy / length };
  if (input.dash && fight.cooldown <= 0) {
    fight.dashing = DASH.time;
    fight.cooldown = DASH.cooldown;
    fight.events.push({ type: "dash" });
  }
  const speed = fight.dashing > 0 ? DASH.speed : length ? PLAYER.speed : 0;
  fight.player.x = clamp(fight.player.x + fight.facing.dx * speed * dt, ARENA.x, ARENA.x + ARENA.w - PLAYER.w);
  fight.player.y = clamp(fight.player.y + fight.facing.dy * speed * dt, ARENA.y, ARENA.y + ARENA.h - PLAYER.h);
}

// Los ataques que apuntan o persiguen se deciden mirando dónde estás.
function steer(fight) {
  const cx = fight.player.x + PLAYER.w / 2;
  const cy = fight.player.y + PLAYER.h / 2;
  for (const hazard of fight.hazards) {
    const age = fight.time - hazard.t0;
    if (age < 0) continue;
    if (hazard.aim) {
      const distance = Math.hypot(cx - hazard.x, cy - hazard.y) || 1;
      hazard.vx = ((cx - hazard.x) / distance) * hazard.aim;
      hazard.vy = ((cy - hazard.y) / distance) * hazard.aim;
      hazard.aim = 0;
    }
    if (hazard.chase && age < hazard.warn * 0.45) {
      hazard.x = clamp(cx - hazard.w / 2, ARENA.x, ARENA.x + ARENA.w - hazard.w);
      hazard.y = clamp(cy - hazard.h / 2, ARENA.y, ARENA.y + ARENA.h - hazard.h);
    }
  }
}

function hurt(fight, dt) {
  const { x, y } = fight.player;
  if (fight.safe > 0 || fight.dashing > 0 || !hitAt(fight, x, y, fight.time)) return;
  const wave = fight.waves[fight.round % fight.waves.length];
  const damage = Math.max(1, Math.round(wave.damage * LEVELS[fight.level].damage));
  fight.integrity = Math.max(0, fight.integrity - damage);
  // La bala que pegó desaparece; los rayos siguen dibujados.
  for (const hazard of fight.hazards) {
    if (hazard.kind === "bullet" && touches(hazard, x, y, fight.time)) hazard.done = true;
  }
  fight.safe = INVULNERABLE + dt;
  fight.flash = 0.4;
  fight.shake = 0.3;
  fight.events.push({ type: "hurt" });
  if (fight.integrity <= 0) {
    fight.result = "defeat";
    fight.events.push({ type: "defeat" });
  }
}

export function updateFight(fight, dt, input = { dx: 0, dy: 0 }) {
  if (fight.result) return;
  fight.time += dt;
  fight.clock += dt;
  for (const key of ["flash", "shake", "dashing", "cooldown", "safe"]) fight[key] = Math.max(0, fight[key] - dt);

  if (fight.phase === "intro" || fight.phase === "dodge") movePlayer(fight, dt, input);
  if (fight.phase === "dodge") {
    steer(fight);
    hurt(fight, dt);
    if (fight.result) return;
  }
  if (fight.phase === "riff") {
    const limit = LEVELS[fight.level].good;
    for (const note of fight.notes) {
      if (!note.state && fight.time - fight.latency > note.time + limit) {
        note.state = "fallo";
        fight.combo = 0;
        fight.events.push({ type: "miss" });
      }
    }
  }
  if (fight.time < fight.length) return;

  if (fight.phase === "intro") startDodge(fight);
  else if (fight.phase === "dodge") startRiff(fight);
  else if (fight.phase === "riff") endRiff(fight);
  else if (fight.nora <= 0) {
    fight.result = "victory";
    fight.events.push({ type: "victory" });
  } else startIntro(fight);
}
