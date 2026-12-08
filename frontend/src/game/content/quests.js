// La misión del capítulo. Cada paso dice qué hacer y dónde, y marca en cada
// escena qué persona u objeto lleva hacia ahí.

import { checkCondition } from "../engine/conditions.js";
import { applyEffects } from "../engine/effects.js";

const flag = (key) => ({ type: "flag", key });
const found = (id) => ({ type: "discovered", id });
const toDesk = { depto: "computadora", barrio: "puerta-depto", cafeteria: "puerta-salida" };

export const QUESTS = [
  {
    id: "mora",
    chapter: 1,
    type: "main",
    title: "¿Dónde está Mora?",
    steps: [
      {
        objective: "Escribile a Mora: usá el teléfono desde tu inventario.",
        done: { type: "any", conditions: [found("chat-raro"), found("iris-sabe")] },
        targets: {},
      },
      {
        objective: "Preguntale a Iris por Mora, en el café de la Cota.",
        done: found("iris-sabe"),
        targets: { barrio: "puerta-cafe", cafeteria: "iris" },
      },
      {
        objective: "Entrá al departamento de Mora, arriba a la derecha.",
        done: flag("entry:depto"),
        targets: { barrio: "puerta-depto", cafeteria: "puerta-salida" },
      },
      { objective: "Usá la computadora de Mora.", done: flag("pista_leida"), targets: toDesk },
      {
        objective: "Buscá la frase de Mora en el banco de la plaza.",
        done: found("frase-banco"),
        targets: { barrio: "banco-plaza", depto: "puerta-salida", cafeteria: "puerta-salida" },
      },
      { objective: "Volvé a la computadora y averiguá qué pasó.", done: flag("investigacion_completa"), targets: toDesk },
      {
        objective: "Contale a Iris lo que encontraste, en el café.",
        done: { type: "any", conditions: [{ type: "command", id: "rm" }, flag("nora_destino")] },
        targets: { barrio: "puerta-cafe", depto: "puerta-salida", cafeteria: "iris" },
      },
      { objective: "Decidí qué hacer con NORA, en la computadora.", done: flag("nora_destino"), targets: toDesk },
    ],
    reward: [],
  },
];

export function ensureQuestState(run) {
  for (const quest of QUESTS) {
    if (!run.quests[quest.id]) run.quests[quest.id] = { status: "active", step: 0 };
  }
  return run.quests;
}

export function updateQuests(ctx) {
  const { run } = ctx;
  ensureQuestState(run);
  for (const quest of QUESTS) {
    const entry = run.quests[quest.id];
    if (entry.status !== "active") continue;
    while (entry.step < quest.steps.length && checkCondition(quest.steps[entry.step].done, ctx)) {
      entry.step += 1;
    }
    if (entry.step >= quest.steps.length) {
      entry.status = "done";
      run.history.push(`Misión cumplida: ${quest.title}`);
      applyEffects(quest.reward, ctx);
    }
  }
}

function currentStep(run) {
  ensureQuestState(run);
  const main = QUESTS.find((quest) => quest.type === "main" && run.quests[quest.id]?.status === "active");
  // El paso vive en el estado de la partida, no en la definición de la misión.
  return main?.steps[Math.min(run.quests[main.id].step, main.steps.length - 1)] ?? null;
}

export function currentObjective(run) {
  return currentStep(run)?.objective ?? "La Cota Vieja espera una respuesta.";
}

export function currentTarget(run, sceneId) {
  return currentStep(run)?.targets?.[sceneId] ?? null;
}
