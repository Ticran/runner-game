// Objetos. Cada efecto se aplica con el mismo motor de consecuencias que usan
// diálogos, misiones y terminal.

import { applyEffects } from "../engine/effects.js";

export const ITEMS = {
  telefono: {
    id: "telefono",
    name: "Teléfono",
    type: "herramienta",
    description: "Tu chat con Mora. Hablan todos los días desde hace meses.",
    use: {
      message: "Abrís el chat con Mora y le preguntás si viene el domingo.",
      effects: [
        {
          type: "conditional",
          when: { type: "not", condition: { type: "discovered", id: "chat-raro" } },
          then: [
            {
              type: "message",
              text: [
                "La respuesta llega antes de que sueltes la pantalla: «¡Claro! Como el verano pasado en el lago, ¿te acordás? 😊»",
                "Nunca fueron al lago. Ni el verano pasado ni ninguno.",
              ],
            },
            { type: "discover", id: "chat-raro" },
          ],
          otherwise: [{ type: "message", text: "«¡Me encantaría!», en menos de un segundo. Otra vez." }],
        },
      ],
      decision: "respuesta",
    },
  },
  llave: {
    id: "llave",
    name: "Llave de Mora",
    type: "pista",
    description: "Iris la guardaba por las dudas.",
  },
  cuaderno: {
    id: "cuaderno",
    name: "Cuaderno de Iris",
    type: "herramienta",
    description: "Un cuaderno viejo con tu letra. Iris lo guardó.",
    use: {
      message: "Es tu letra: «Que me lo expliquen, no que lo hagan por mí.» Apretá J (o ☰ → Cuaderno) para repasar lo que recordaste.",
      effects: [],
    },
  },
};

export function getItem(id) {
  return ITEMS[id] ?? null;
}

export function inventoryList(run) {
  return [...(run?.items?.entries() ?? [])]
    .map(([id, amount]) => ({ ...ITEMS[id], amount }))
    .filter((item) => item.id && item.amount > 0);
}

export function useItem(run, id, ctx) {
  const use = ITEMS[id]?.use;
  if (!use || (run.items.get(id) ?? 0) <= 0) return false;
  ctx.pending.messages.push(use.message);
  applyEffects(use.effects, ctx);
  if (use.decision) ctx.pending.decision = use.decision;
  return true;
}
