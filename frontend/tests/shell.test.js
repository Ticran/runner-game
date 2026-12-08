import { test } from "node:test";
import assert from "node:assert/strict";
import { createShellState, execute, complete } from "../src/game/engine/shell.js";

const machine = {
  home: "/home/mora",
  history: ["ls"],
  removable: ["/home/mora/permisos/x.permiso"],
  files: {
    home: {
      mora: {
        "uno.txt": "hola\nNo te acostumbres\nchau",
        notas: { "para-lee.txt": "leeme", ".borrador": "secreto" },
        permisos: { "x.permiso": "activo" },
      },
    },
  },
};

const setup = () => createShellState(machine);
const run = (state, input) => execute(machine, state, input);
const output = (result) => result.lines.map((line) => line.text).join("\n");

test("pwd muestra la carpeta actual", () => {
  assert.equal(output(run(setup(), "pwd")), "/home/mora");
});

test("ls oculta los archivos con punto y ls -a los muestra", () => {
  const state = setup();
  run(state, "cd notas");
  assert.doesNotMatch(output(run(state, "ls")), /borrador/);
  assert.match(output(run(state, "ls -a")), /\.borrador/);
});

test("cd entra, vuelve y avisa si es un archivo o no existe", () => {
  const state = setup();
  run(state, "cd notas");
  assert.equal(state.cwd, "/home/mora/notas");
  run(state, "cd ..");
  assert.equal(state.cwd, "/home/mora");
  assert.match(output(run(state, "cd uno.txt")), /es un archivo.*cat/);
  assert.match(output(run(state, "cd nada")), /no existe.*ls/i);
});

test("las rutas no salen del sistema virtual", () => {
  const state = setup();
  run(state, "cd ../../../../..");
  assert.equal(state.cwd, "/");
  assert.match(output(run(state, "cat /etc/passwd")), /no existe/i);
  assert.match(output(run(state, "cat __proto__")), /no existe/i);
  assert.match(output(run(state, "cat constructor")), /no existe/i);
});

test("cat de una carpeta explica qué hacer", () => {
  assert.match(output(run(setup(), "cat notas")), /es una carpeta.*cd notas/);
});

test("grep encuentra la línea, con comillas y -i", () => {
  const state = setup();
  assert.match(output(run(state, 'grep "te acostumbres" uno.txt')), /No te acostumbres/);
  assert.equal(output(run(state, "grep -i NO uno.txt")), "No te acostumbres");
  assert.match(output(run(state, "grep zzz uno.txt")), /sin coincidencias/);
  assert.match(output(run(state, "grep no te acostumbres uno.txt")), /comillas/);
});

test("grep emite un evento por cada línea vista", () => {
  const events = run(setup(), 'grep "No te" uno.txt').events.filter((e) => e.type === "see");
  assert.deepEqual(events, [{ type: "see", path: "/home/mora/uno.txt", line: "No te acostumbres" }]);
});

test("rm solo borra lo permitido y pide confirmación", () => {
  const state = setup();
  assert.match(output(run(state, "rm uno.txt")), /permiso denegado/i);
  assert.match(output(run(state, "rm permisos/x.permiso")), /\(s\/n\)/);
  run(state, "n");
  assert.match(output(run(state, "cat permisos/x.permiso")), /activo/);
  run(state, "rm permisos/x.permiso");
  run(state, "s");
  assert.match(output(run(state, "cat permisos/x.permiso")), /no existe/i);
});

test("history incluye lo anterior y lo escrito ahora", () => {
  const state = setup();
  run(state, "pwd");
  assert.match(output(run(state, "history")), /ls[\s\S]*pwd[\s\S]*history/);
});

test("man explica y un comando desconocido sugiere ayuda", () => {
  assert.match(output(run(setup(), "man grep")), /Ejemplo/);
  assert.match(output(run(setup(), "foo")), /no encontrado.*ayuda/);
  assert.match(output(run(setup(), "LS")), /minúsculas/);
});

test("Tab completa comandos y nombres", () => {
  const state = setup();
  assert.equal(complete(machine, state, "gr").value, "grep ");
  assert.equal(complete(machine, state, "cd no").value, "cd notas/");
  assert.equal(complete(machine, state, "cat u").value, "cat uno.txt ");
});
