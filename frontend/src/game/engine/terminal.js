// Parser de la terminal ficticia. Solo reconoce comandos declarados en datos y
// acciones del encuentro actual. Nunca interpreta código ni instrucciones reales.

import { findCommand, normalizeInput } from "../content/commands.js";
import { checkCondition } from "./conditions.js";

const MAX_LENGTH = 32;
const SAFE = /^[a-z0-9 ?]+$/;

export function parseCommand(input, ctx) {
  const raw = normalizeInput(input);
  if (!raw) return { ok: false, error: "Escribí un comando." };
  if (raw.length > MAX_LENGTH) return { ok: false, error: "Comando demasiado largo." };
  if (!SAFE.test(raw)) return { ok: false, error: "Carácter no reconocido por esta terminal." };

  const [token, ...rest] = raw.split(" ");
  const command = findCommand(token);
  if (!command) return { ok: false, error: `Comando no reconocido: ${token}` };
  if (!ctx.run.commands.has(command.id)) {
    return { ok: false, error: `Todavía no aprendiste «${command.id}».` };
  }

  const target = rest.join(" ");
  const actions = ctx.encounter?.actions ?? [];
  const candidates = actions.filter((action) => action.command === command.id);
  const action = candidates.find((candidate) =>
    (!candidate.when || checkCondition(candidate.when, ctx)) &&
    (!candidate.target || candidate.target === target));

  return {
    ok: true,
    command,
    target,
    action: action ?? null,
    error: action ? null : "El comando es válido, pero este agente no responde a ese uso.",
  };
}

export function commandHelp(run, ctx = {}) {
  const ids = [...(run?.commands ?? [])].sort();
  const lines = ids.map((id) => {
    const command = findCommand(id);
    return `${command?.syntax ?? id.padEnd(12)}  ${command?.help ?? "Sin descripción."}`;
  });
  if (ctx.encounter) {
    const extra = ctx.encounter.actions
      .filter((action) => action.command && !run.commands.has(action.command) && action.hintWhen && checkCondition(action.hintWhen, ctx))
      .map((action) => `${action.command}  ${action.hint ?? "Disponible en este encuentro."}`);
    lines.push(...extra);
  }
  return lines;
}
