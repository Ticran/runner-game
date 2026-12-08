import { test } from "node:test";
import assert from "node:assert/strict";
import { createFight, updateFight, pressLane, ARENA, PLAYER, LEVELS, MAX_INTEGRITY } from "../src/game/engine/fight.js";
import { createRun } from "../src/game/engine/state.js";
import { openSession, currentGoal, submitLine, startAttack, resolveAttack, canEase } from "../src/game/engine/session.js";
import { moraMachine } from "../src/game/content/terminals/mora.js";
import { SONGS, riffChart } from "../src/game/content/songs.js";
import { playFight } from "./bot.js";

const waves = (...ids) => ids.map((id) => ({ id, ...moraMachine.attacks[id] }));
const make = (ids, level = "electrico", seed = 7) => createFight({ waves: waves(...ids), level, seed });
const until = (fight, phase) => {
  for (let i = 0; i < 3000 && fight.phase !== phase && !fight.result; i += 1) updateFight(fight, 1 / 60);
};
const GOALS = [...moraMachine.goals.filter((goal) => goal.attack).map((goal) => goal.attack), moraMachine.finalAttack];

// El bot no es perfecto: en los niveles altos puede perder alguna vez.
const NEEDED = { acustico: 6, electrico: 4, distorsion: 2 };

test("todos los ataques se pueden ganar en los tres niveles", () => {
  for (const level of Object.keys(LEVELS)) {
    for (const ids of GOALS) {
      const wins = [1, 2, 3, 4, 5, 6].filter((seed) => playFight(make(ids, level, seed * 977)).result === "victory").length;
      assert.ok(wins >= NEEDED[level], `${level} ${ids.join("+")}: ganó ${wins} de 6`);
    }
  }
});

test("quedarse quieto pierde, aunque toques bien", () => {
  for (const ids of GOALS.slice(1)) {
    assert.equal(playFight(make(ids), { dodge: false }).result, "defeat", ids.join("+"));
  }
});

test("sin tocar el riff NORA no pierde vida", () => {
  const fight = playFight(make(["cuidado"]), { riff: "none", seconds: 40 });
  assert.equal(fight.nora, fight.maxNora);
});

test("apretar a lo loco no hace daño", () => {
  const fight = playFight(make(["cuidado"]), { riff: "mash", seconds: 30 });
  assert.equal(fight.nora, fight.maxNora);
});

test("el dash avanza de golpe, protege y tiene que recargar", () => {
  const fight = make(["cuidado"]);
  until(fight, "dodge");
  const start = fight.player.x;
  updateFight(fight, 1 / 60, { dx: 1, dy: 0, dash: true });
  assert.ok(fight.dashing > 0);
  for (let i = 0; i < 12; i += 1) updateFight(fight, 1 / 60, { dx: 1, dy: 0 });
  assert.ok(fight.player.x - start > (PLAYER.speed * 13) / 60 + 30);
  assert.ok(fight.cooldown > 0);
  updateFight(fight, 1 / 60, { dx: 1, dy: 0, dash: true });
  assert.equal(fight.dashing, 0);
});

test("el jugador no sale de la arena", () => {
  const fight = make(["cuidado"]);
  until(fight, "dodge");
  for (let i = 0; i < 200; i += 1) updateFight(fight, 1 / 60, { dx: -1, dy: 1 });
  assert.equal(fight.player.x, ARENA.x);
  assert.equal(fight.player.y, ARENA.y + ARENA.h - PLAYER.h);
});

test("el golpe de una nota depende de la precisión", () => {
  const fight = make(["cuidado"]);
  until(fight, "riff");
  const [first, second] = fight.notes;
  while (fight.time < first.time) updateFight(fight, 1 / 120);
  pressLane(fight, first.lane);
  assert.equal(first.state, "perfecto");
  while (fight.time < second.time + LEVELS.electrico.good + 0.05) updateFight(fight, 1 / 120);
  assert.equal(second.state, "fallo");
});

test("el ajuste de retardo corre el momento del golpe", () => {
  const fight = createFight({ waves: waves("cuidado"), level: "electrico", seed: 1, latency: 0.12 });
  until(fight, "riff");
  const [first] = fight.notes;
  while (fight.time < first.time + 0.12) updateFight(fight, 1 / 120);
  pressLane(fight, first.lane);
  assert.equal(first.state, "perfecto");
});

test("más nivel, más notas", () => {
  const count = (level) => riffChart(SONGS.pelea, 0, level).length;
  assert.ok(count("acustico") < count("electrico"));
  assert.ok(count("electrico") <= count("distorsion"));
  for (const note of riffChart(SONGS.pelea, 0, "distorsion")) assert.ok([0, 1, 2].includes(note.lane));
});

test("cada compás de cada tema tiene 16 pasos y los riffs tienen notas", () => {
  for (const [id, song] of Object.entries(SONGS)) {
    for (const bar of [...song.guitar, ...song.bass, ...(song.riffs ?? [])]) {
      assert.equal(bar.trim().split(/\s+/).length, 16, `${id}: ${bar}`);
    }
    for (const bar of song.drums) assert.equal(bar.length, 16, `${id}: ${bar}`);
    (song.riffs ?? []).forEach((_, index) => assert.ok(riffChart(song, index, "acustico").length >= 3, `${id} riff ${index}`));
  }
});

// --- Cómo se encadena con la investigación ---

function setup() {
  const ctx = { run: createRun(), pending: { messages: [] } };
  for (const id of ["pwd", "ls", "cd", "cat", "grep", "ls-a", "history", "rm"]) ctx.run.commands.add(id);
  ctx.run.discovered.add("frase-banco");
  const session = openSession(moraMachine, ctx);
  const type = (...lines) => lines.forEach((line) => submitLine(moraMachine, session, ctx, line));
  const finish = (result) => {
    const fight = startAttack(moraMachine, session);
    fight.result = result;
    resolveAttack(moraMachine, session, ctx, fight);
    return fight;
  };
  return { ctx, session, type, finish };
}

const BEFORE_GREP = ["pwd", "ls", "cd notas", "cat para-lee.txt", "cd ~/chats"];
const GREP = 'grep "no te acostumbres" lee.log';

test("aprender los primeros comandos no trae ataques; el primer hallazgo sí", () => {
  const { session, type } = setup();
  type(...BEFORE_GREP);
  assert.equal(session.attack, null);
  type(GREP);
  assert.equal(session.attack.goal, "grep");
  assert.equal(startAttack(moraMachine, session).integrity, MAX_INTEGRITY);
});

test("con un ataque pendiente la terminal no acepta comandos", () => {
  const { session, type } = setup();
  type(...BEFORE_GREP, GREP, "ls -a ~/notas");
  assert.equal(currentGoal(moraMachine, session).id, "oculto");
});

test("delegar un paso evita el ataque", () => {
  const { ctx, session, type } = setup();
  type(...BEFORE_GREP, "si");
  assert.equal(session.attack, null);
  assert.equal(ctx.run.dependency, 1);
});

test("perder deja el ataque pendiente para reintentar y conserva lo averiguado", () => {
  const { session, type, finish } = setup();
  type(...BEFORE_GREP, GREP);
  finish("defeat");
  assert.equal(session.attack.goal, "grep");
  assert.ok(session.met.includes("grep"));
});

test("tras tres derrotas se ofrece bajar el nivel, sin bajarlo solo", () => {
  const { session, type, finish } = setup();
  type(...BEFORE_GREP, GREP);
  finish("defeat");
  finish("defeat");
  assert.equal(canEase(session, "electrico"), false);
  finish("defeat");
  assert.equal(canEase(session, "electrico"), true);
  assert.equal(canEase(session, "acustico"), false);
  assert.equal(startAttack(moraMachine, session, { level: "electrico" }).level, "electrico");
});

function reachFinal() {
  const world = setup();
  world.type(...BEFORE_GREP);
  for (const line of [GREP, "ls -a ~/notas", "cat ~/notas/.borrador", "history"]) {
    world.type(line);
    world.finish("victory");
  }
  return world;
}

const RM = ["rm ~/permisos/mensajes.permiso", "s"];

test("borrar el permiso abre la pelea final de tres ataques", () => {
  const { ctx, session, type } = reachFinal();
  type(...RM);
  assert.equal(session.attack.waves.length, 3);
  assert.equal(ctx.run.flags.nora_destino, undefined);
});

test("en la pelea final pendiente todavía se puede elegir dejarla", () => {
  const { ctx, session, type, finish } = reachFinal();
  type(...RM);
  finish("defeat");
  type("dejar");
  assert.equal(session.attack, null);
  assert.deepEqual(session.shell.removed, []);
  assert.equal(ctx.run.flags.nora_destino, "dejar");
});

test("ganar la pelea final corta a NORA", () => {
  const { ctx, type, finish } = reachFinal();
  type(...RM);
  finish("victory");
  assert.equal(ctx.run.flags.nora_destino, "cortar");
  assert.equal(ctx.pending.ending, "cortar");
});
