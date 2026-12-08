import { test } from "node:test";
import assert from "node:assert/strict";
import { createRun, serializeRun, hydrateRun } from "../src/game/engine/state.js";
import { openSession, currentGoal, submitLine, isLocked, resolveAttack } from "../src/game/engine/session.js";
import { moraMachine } from "../src/game/content/terminals/mora.js";

function setup() {
  const ctx = { run: createRun(), pending: { messages: [] } };
  for (const id of ["pwd", "ls", "cd", "cat", "grep", "ls-a", "history", "rm"]) ctx.run.commands.add(id);
  const session = openSession(moraMachine, ctx);
  // Estos tests miran la investigación: cada ataque se da por ganado.
  const type = (...lines) => lines.map((line) => {
    const result = submitLine(moraMachine, session, ctx, line);
    while (session.attack) resolveAttack(moraMachine, session, ctx, { result: "victory", integrity: session.integrity });
    return result;
  }).at(-1);
  const goal = () => currentGoal(moraMachine, session)?.id;
  const log = () => session.log.map((line) => line.text).join("\n");
  return { ctx, session, type, goal, log };
}

const FIRST = ["pwd", "ls", "cd notas", "cat para-lee.txt"];
const SECOND = [
  "cd ~/chats",
  'grep "no te acostumbres" lee.log',
  "ls -a ~/notas",
  "cat ~/notas/.borrador",
  "history",
];

test("recorrido completo sin NORA termina con dependencia 0", () => {
  const { ctx, type, goal } = setup();
  type(...FIRST);
  assert.equal(ctx.run.flags.pista_leida, true);
  ctx.run.discovered.add("frase-banco");
  type(...SECOND);
  assert.equal(goal(), "decidir");
  assert.equal(ctx.run.flags.investigacion_completa, true);
  type("rm ~/permisos/mensajes.permiso", "s");
  assert.equal(ctx.run.flags.nora_destino, "cortar");
  assert.equal(ctx.pending.ending, "cortar");
  assert.equal(ctx.run.dependency, 0);
  assert.deepEqual(type(""), { close: true });
});

test("aceptar siempre a NORA avanza y topa la dependencia en 5", () => {
  const { ctx, type, goal } = setup();
  type("si", "si", "si", "si");
  ctx.run.discovered.add("frase-banco");
  type("si", "si", "si", "si", "si");
  assert.equal(goal(), "decidir");
  assert.equal(ctx.run.dependency, 5);
  type("dejar");
  assert.equal(ctx.run.flags.nora_destino, "dejar");
  assert.equal(ctx.pending.ending, "dejar");
});

test("sin la frase del banco NORA no ofrece nada y el objetivo queda trabado", () => {
  const { ctx, session, type } = setup();
  type(...FIRST);
  assert.equal(isLocked(currentGoal(moraMachine, session), ctx), true);
  type("si");
  assert.equal(ctx.run.dependency, 0);
});

test("hacer las cosas en otro orden no traba la partida", () => {
  const { ctx, type, goal } = setup();
  type("history", "ls -a notas", "cat notas/.borrador", "cat notas/para-lee.txt");
  assert.equal(goal(), "pwd");
  type("pwd", "ls", "cd notas");
  ctx.run.discovered.add("frase-banco");
  type('grep "no te acostumbres" ~/chats/lee.log');
  assert.equal(goal(), "decidir");
});

test("rm antes de terminar se rechaza", () => {
  const { ctx, type, log } = setup();
  type("rm permisos/mensajes.permiso", "s");
  assert.equal(ctx.run.flags.nora_destino, undefined);
  assert.match(log(), /todavía no/i);
});

test("cat del chat largo no resuelve la búsqueda: hay que usar grep", () => {
  const { ctx, type, goal } = setup();
  type(...FIRST);
  ctx.run.discovered.add("frase-banco");
  type("cd ~/chats", "cat lee.log");
  assert.equal(goal(), "grep");
});

test("guardar y cargar conserva la investigación", () => {
  const { ctx, type } = setup();
  type("si", "ls", "cd notas");
  const loaded = hydrateRun(JSON.parse(JSON.stringify(serializeRun(ctx.run))));
  assert.equal(loaded.dependency, 1);
  const session = openSession(moraMachine, { run: loaded });
  assert.equal(session.shell.cwd, "/home/mora/notas");
  assert.equal(currentGoal(moraMachine, session).id, "cat");
  assert.ok(loaded.commands.has("cd"));
});
