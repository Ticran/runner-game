// Capa de orientacion del HUD. Solo lee estado ya existente: descubrimientos,
// decisiones, acciones registradas, locks y estado del encuentro. No guarda
// partida, no crea progresion nueva y no conoce dibujos de objetos.

import { checkCondition } from "./discovery.js";
import { isLocked } from "./decisions.js";

// Etiquetas cortas de los secretos narrativos ya definidos en el escenario.
// Se usan solo para que el registro quepa en pantallas pequenas.
const REGISTRO = [
  { id: "detalle-barril", label: "Factura" },
  { id: "sombra-lampara", label: "Pegatina" },
  { id: "pista-panel", label: "Ranura" },
  { id: "mecanismo-panel", label: "Historial" },
  { id: "detalle-alfombra", label: "Cable" },
  { id: "charla-tecnico", label: "Informe" },
];

const hasFound = (ctx, id) => Boolean(ctx?.discovery?.found?.has(id));
const hasAction = (ctx, entity, action) =>
  Boolean(ctx?.discovery?.actions?.has(`${entity}:${action}`));
const hasDecision = (ctx, id) => Boolean(ctx?.decisions?.decisions?.has(id));
const hasFlag = (ctx, key, value) => ctx?.decisions?.flags?.[key] === value;

export function hasDireccion(ctx) {
  return hasFlag(ctx, "informe", "detallado") || hasAction(ctx, "banco-se", "usar-ranura");
}

function findAction(ctx, entityId, actionId) {
  return ctx?.scene?.interactables
    ?.find((entity) => entity.id === entityId)
    ?.actions?.find((action) => action.id === actionId) ?? null;
}

function canOpenNucleus(ctx) {
  const action = findAction(ctx, "banco-so", "nucleo");
  return action?.when ? checkCondition(action.when, ctx) : true;
}

// Objetivo de una sola linea. Cada rama exige evidencia real: cambia por lo
// que el jugador miró o decidió, nunca por la zona del mapa donde camina.
export function currentObjective(ctx) {
  if (!ctx?.scene || hasFlag(ctx, "fin_resuelto", true)) return "";

  // Una direccion ya leida manda sobre el orden de pistas: el jugador pudo
  // llegar por el expediente sin seguir la cadena de descubrimientos.
  if (hasDireccion(ctx)) {
    return canOpenNucleus(ctx)
      ? "El mostrador guarda algo más"
      : "El cuaderno todavía tiene huecos";
  }
  if (hasDecision(ctx, "informe-tecnico")) {
    return "Falta una dirección en tus propios registros";
  }

  if (!hasFound(ctx, "detalle-barril")) return "Algo se pagó por vos esta noche";
  if (!hasFound(ctx, "sombra-lampara")) return "La factura no explica la pegatina";
  if (!hasFound(ctx, "pista-panel") && !hasFound(ctx, "mecanismo-panel")) {
    return "La pegatina apunta al panel";
  }
  if (!hasFound(ctx, "mecanismo-panel")) return "La ranura del panel merece otra mirada";
  return "Hay algo que Mora debería saber";
}

export function discoveryRegister(ctx) {
  return REGISTRO
    .filter((entry) => hasFound(ctx, entry.id))
    .map((entry) => entry.label);
}

export function buildHudState(ctx) {
  return { objective: currentObjective(ctx), register: discoveryRegister(ctx) };
}

const targeted = (actionId) =>
  !actionId || ["examinar", "interactuar", "consultar", "reconsiderar"].includes(actionId);

// Explicaciones breves para acciones importantes que el motor oculta. Se
// entregan como mensaje una sola vez por partida; el texto nunca nombra IDs ni
// senala todos los objetos que faltan.
export function explorationHints(target, ctx, actionId = null, shown = new Map()) {
  if (!target || !ctx?.scene || hasFlag(ctx, "fin_resuelto", true) || !targeted(actionId)) {
    return [];
  }

  const candidates = [];
  const add = (id, text, applies) => {
    if (applies && !shown.has(id) && !candidates.some((entry) => entry.id === id)) {
      candidates.push({ id, text });
    }
  };

  if (target.id === "panel-se") {
    const press = findAction(ctx, "panel-se", "presionar");
    add(
      "panel-se:presionar",
      "La ranura todavía no cede: primero entendé qué muestra la pantalla.",
      Boolean(press?.when && !checkCondition(press.when, ctx)),
    );
  }

  if (target.id === "banco-so") {
    const nucleus = findAction(ctx, "banco-so", "nucleo");
    const unavailable = Boolean(nucleus?.when && !checkCondition(nucleus.when, ctx));
    add(
      "banco-so:sin-direccion",
      "La libreta tiene nombres, todavía no una dirección.",
      unavailable && !hasDireccion(ctx),
    );
    add(
      "banco-so:huecos",
      "La dirección está anotada, pero el cuaderno todavía tiene huecos.",
      unavailable && hasDireccion(ctx),
    );
  }

  if (target.id === "banco-se" && isLocked(ctx.decisions, "banco-se", "usar-ranura")) {
    add(
      "banco-se:ranura-cerrada",
      "La ranura sigue cerrada: podés revisar el expediente otra vez.",
      actionId === "consultar" || actionId === "reconsiderar",
    );
  }

  return candidates;
}

// La opcion «Mostrar las pruebas» se oculta cuando falta evidencia. El aviso
// va en el panel de combate, nunca en la caja de mensajes, para no competir con
// el turno del jugador ni revelar que objeto concreto falta.
export function combatHint(encounter, runtime, ctx) {
  if (encounter?.id !== "nucleo-ia" || runtime?.phase !== "player") return "";
  if (runtime.usedActions?.has("comparar")) return "";

  const compare = runtime.enemy?.actions?.find((action) => action.id === "comparar");
  if (!compare) return "";
  const full = { ...ctx, combat: runtime };
  if (!compare.when || checkCondition(compare.when, full)) return "";

  const sinVersion = ["hablado", "observado", "confia"]
    .some((key) => !runtime.enemyState?.[key]);
  if (sinVersion) return "La terminal todavía no te devolvió su versión.";
  return "Tenés parte del historial. Pero estás dejando afuera algo que ocurrió antes.";
}
