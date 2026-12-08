import { test } from "node:test";
import assert from "node:assert/strict";
import { createRun } from "../src/game/engine/state.js";
import { openSession, currentGoal, submitLine, isLocked, resolveAttack } from "../src/game/engine/session.js";
import { applyEffects } from "../src/game/engine/effects.js";
import { moraMachine } from "../src/game/content/terminals/mora.js";

function setup(...memories) {
  const ctx = { run: createRun(), pending: { messages: [] } };
  for (const id of memories) applyEffects([{ type: "memory", id }], ctx);
  ctx.pending.memory = null;
  // En el juego, grep vuelve al encontrar la frase en el banco.
  if (memories.includes("buscar")) ctx.run.discovered.add("frase-banco");
  const session = openSession(moraMachine, ctx);
  const type = (...lines) => lines.forEach((line) => {
    submitLine(moraMachine, session, ctx, line);
    while (session.attack) resolveAttack(moraMachine, session, ctx, { result: "victory", integrity: session.integrity });
  });
  const log = () => session.log.map((line) => line.text).join("\n");
  const goal = () => currentGoal(moraMachine, session)?.id;
  // Enter hasta cerrar las tarjetas abiertas o en espera.
  const readCards = () => { while (session.card || session.queue.length) type(""); };
  return { ctx, session, type, log, goal, readCards };
}

const FIRST = ["pwd", "ls", "cd notas", "cat para-lee.txt"];

test("un comando que no se recordó no funciona y dice dónde buscar", () => {
  const { type, log, session } = setup("basicos");
  type("grep hola chats/lee.log");
  assert.match(log(), /no recordás.*grep.*plaza/i);
  assert.doesNotMatch(log(), /sin coincidencias/);
  type("ls -a");
  assert.match(log(), /no recordás.*ls -a/i);
  assert.equal(session.shell.cwd, "/home/mora");
});

test("al abrir la terminal aparece la lección del primer comando", () => {
  const { session, type } = setup("basicos");
  assert.deepEqual(session.card, { type: "lesson", id: "pwd" });
  type("");
  assert.equal(session.card, null);
});

test("cada objetivo nuevo se anuncia en la salida y su lección espera un Enter", () => {
  const { session, type, log, readCards } = setup("basicos");
  readCards();
  type("pwd");
  assert.match(log(), /NUEVO OBJETIVO: .*carpeta de Mora/);
  assert.equal(session.card, null);
  assert.deepEqual(session.queue, [{ type: "lesson", id: "ls" }]);
  type("");
  assert.deepEqual(session.card, { type: "lesson", id: "ls" });
});

test("la nota de Mora despierta ls -a y history", () => {
  const { ctx, session, type, readCards } = setup("basicos");
  readCards();
  type(...FIRST);
  assert.ok(ctx.run.commands.has("ls-a"));
  assert.ok(ctx.run.commands.has("history"));
  assert.ok(session.queue.some((card) => card.type === "memory" && card.id === "ocultos"));
});

test("grep se practica en archivos de mentira antes de usarlo", () => {
  const { session, type, goal, readCards } = setup("basicos", "buscar");
  readCards();
  type(...FIRST, "cd ~/chats");
  readCards();
  assert.equal(session.practice.id, "grep");
  type("cat diario.log");
  assert.ok(session.practice, "leer el archivo entero no cuenta");
  type('grep "luz" diario.log');
  assert.equal(session.practice, null);
  assert.equal(goal(), "grep");
  assert.equal(session.attack, null);
});

test("saltar omite la práctica", () => {
  const { session, type, readCards } = setup("basicos", "buscar");
  readCards();
  type(...FIRST, "cd ~/chats");
  readCards();
  type("saltar");
  assert.equal(session.practice, null);
});

test("pista ayuda de a poco y no sube la dependencia", () => {
  const { ctx, type, log, readCards } = setup("basicos");
  readCards();
  type("pista");
  assert.match(log(), /PISTA 1\/3/);
  type("pista", "pista", "pista");
  assert.match(log(), /PISTA 3\/3: .*pwd/);
  assert.equal(ctx.run.dependency, 0);
});

test("rm queda trabado hasta contarle a Iris, y dice qué hacer", () => {
  const { ctx, session, type, log, readCards } = setup("basicos", "buscar");
  readCards();
  type(...FIRST, "cd ~/chats", 'grep "no te acostumbres" lee.log', "ls -a ~/notas", "cat ~/notas/.borrador", "history");
  assert.equal(ctx.run.flags.investigacion_completa, true);
  assert.equal(isLocked(moraMachine.goals.at(-1), ctx), true);
  type("rm ~/permisos/mensajes.permiso", "dejar");
  assert.match(log(), /no recordás.*rm.*Iris/i);
  assert.equal(ctx.run.flags.nora_destino, undefined);

  readCards();
  applyEffects([{ type: "memory", id: "borrar" }], ctx);
  ctx.pending.memory = null; // la escena ya se vio en el café
  openSession(moraMachine, ctx);
  assert.match(moraMachine.goals.at(-1).objective, /mensajes\.permiso.*carpeta permisos/);
  assert.deepEqual(session.card, { type: "lesson", id: "rm" });
  type("");
  assert.equal(session.practice.id, "rm");
  type("rm lista-vieja.txt", "s");
  assert.equal(session.practice, null);
  type("rm ~/permisos/mensajes.permiso", "s");
  assert.equal(ctx.run.flags.nora_destino, "cortar");
});

test("pedirle a NORA durante la práctica la corta y hace el paso real", () => {
  const { ctx, session, type, goal, readCards } = setup("basicos", "buscar");
  readCards();
  type(...FIRST, "cd ~/chats");
  readCards();
  type("si");
  assert.equal(session.practice, null);
  assert.equal(ctx.run.dependency, 1);
  assert.equal(goal(), "oculto");
});

test("se puede dejar a NORA sin hacer la práctica de rm", () => {
  const { ctx, session, type, readCards } = setup("basicos", "buscar");
  readCards();
  type(...FIRST, "cd ~/chats", 'grep "no te acostumbres" lee.log', "ls -a ~/notas", "cat ~/notas/.borrador", "history");
  readCards();
  applyEffects([{ type: "memory", id: "borrar" }], ctx);
  ctx.pending.memory = null;
  openSession(moraMachine, ctx);
  type("");
  assert.equal(session.practice.id, "rm");
  type("dejar");
  assert.equal(ctx.run.flags.nora_destino, "dejar");
});
