// Misiones principales y secundarias. Un paso se completa cuando su condición
// declarativa se cumple; las recompensas entran por applyEffects.

import { checkCondition } from "../engine/conditions.js";
import { applyEffects } from "../engine/effects.js";

export const QUESTS = [
  {
    id: "factura",
    chapter: 1,
    type: "main",
    title: "Una factura que no cierra",
    summary: "La tarjeta cobró dos veces. Pegatina, panel y una conversación deberían explicar por qué.",
    steps: [
      {
        objective: "Algo se pagó por vos esta noche",
        done: { type: "discovered", id: "factura-revisada" },
      },
      {
        objective: "La factura no explica la pegatina",
        done: { type: "discovered", id: "pegatina-leida" },
      },
      {
        objective: "La ranura del panel merece otra mirada",
        done: { type: "action", id: "panel:abrir" },
      },
    ],
    reward: [
      { type: "item", id: "credencial", amount: 1 },
      { type: "command", id: "rastrear" },
      { type: "command", id: "contradecir" },
      { type: "flag", key: "cap1_cerrado", value: true },
      { type: "travel", scene: "patio", x: 420, y: 500, chapter: 2 },
    ],
  },
  {
    id: "kiosco",
    chapter: 1,
    type: "side",
    title: "Lo que Néstor no elige",
    summary: "El kiosquero dice que prefiere que el agente decida. Preguntarle cuándo empezó eso.",
    steps: [
      { objective: "Hablar con Néstor sobre su factura", done: { type: "npc", id: "nestor", key: "conversations", min: 1 } },
      { objective: "Mostrarle la factura duplicada", done: { type: "flag", key: "factura_mostrada" } },
    ],
    reward: [
      { type: "relationship", id: "nestor", delta: 1 },
      { type: "item", id: "semilla", amount: 1 },
    ],
  },
  {
    id: "expediente",
    chapter: 2,
    type: "main",
    title: "El expediente de todos",
    summary: "El Mostrador guarda una copia de cada decisión que la Cota Vieja dejó de tomar.",
    steps: [
      { objective: "Hablar con Mora sobre el informe", done: { type: "npc", id: "mora", key: "conversations", min: 1 } },
      { objective: "Comparar versiones con lo que dijo Ramiro", done: { type: "discovered", id: "versiones-comparadas" } },
      { objective: "Escuchar a NORA antes de desconectarla", done: { type: "flag", key: "nora_escuchada" } },
      { objective: "Obtener el registro sincronizado", done: { type: "item", id: "registro" } },
    ],
    reward: [
      { type: "command", id: "patron" },
      { type: "command", id: "comparar" },
      { type: "command", id: "interrumpir" },
      { type: "command", id: "camuflar" },
      { type: "command", id: "negociar" },
      { type: "flag", key: "cap2_cerrado", value: true },
      { type: "travel", scene: "avenida", x: 480, y: 520, chapter: 3 },
    ],
  },
  {
    id: "tarifa",
    chapter: 2,
    type: "side",
    title: "La cuota de Ramiro",
    summary: "El repartidor perdió su ruta y su cuota por un ajuste que nadie firmó.",
    steps: [
      { objective: "Hablar con Ramiro en el patio", done: { type: "npc", id: "ramiro", key: "conversations", min: 2 } },
      { objective: "Recuperar el mapa en papel", done: { type: "item", id: "mapa" } },
    ],
    reward: [
      { type: "relationship", id: "ramiro", delta: 1 },
      { type: "command", id: "recuperar" },
    ],
  },
  {
    id: "ruta",
    chapter: 3,
    type: "main",
    title: "La ruta que nadie eligió",
    summary: "La Vía de Acuerdo ya no tiene señales: los agentes se ponen de acuerdo antes de que nadie cruce.",
    steps: [
      { objective: "Encontrar el paso antiguo con el mapa", done: { type: "discovered", id: "paso-antiguo" } },
      { objective: "Entender cómo VIGIL predice movimientos", done: { type: "flag", key: "vigil_entendido" } },
      { objective: "Hablar con ECHO sobre su origen", done: { type: "discovered", id: "eco_origen" } },
      { objective: "Llegar a la entrada del núcleo", done: { type: "action", id: "acceso-nucleo:entrar" } },
    ],
    reward: [
      { type: "command", id: "interrumpir" },
      { type: "command", id: "camuflar" },
      { type: "command", id: "negociar" },
      { type: "command", id: "salir" },
      { type: "flag", key: "cap3_cerrado", value: true },
      { type: "travel", scene: "nucleo", x: 400, y: 480, chapter: 4 },
    ],
  },
  {
    id: "iris",
    chapter: 3,
    type: "side",
    title: "Las noticias de antes",
    summary: "Iris guarda diarios viejos. Sirven para probar que el registro cambió.",
    steps: [
      { objective: "Leer el cuaderno de Iris", done: { type: "discovered", id: "versiones-comparadas" } },
      { objective: "Llevar el registro al cuaderno", done: { type: "flag", key: "prueba_papel" } },
    ],
    reward: [
      { type: "relationship", id: "iris", delta: 1 },
      { type: "discover", id: "prueba-consistente" },
    ],
  },
  {
    id: "nucleo",
    chapter: 4,
    type: "main",
    title: "El núcleo de Velara",
    summary: "La última decisión: devolverla a la Cota Vieja, entregarla al Reparto o disolverse en él.",
    steps: [
      { objective: "Identificar el módulo de consenso", done: { type: "discovered", id: "modulo-consenso" } },
      { objective: "Cerrar la conexión", done: { type: "flag", key: "fin_resuelto" } },
    ],
    reward: [],
  },
];

const BY_ID = new Map(QUESTS.map((quest) => [quest.id, quest]));

export function getQuest(id) {
  return BY_ID.get(id) ?? null;
}

export function questRewards() {
  return Object.fromEntries(QUESTS.map((quest) => [quest.id, quest.reward]));
}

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
    while (entry.step < quest.steps.length) {
      const step = quest.steps[entry.step];
      if (!step.done || !check(step.done, ctx)) break;
      entry.step += 1;
    }
    if (entry.step >= quest.steps.length) {
      entry.status = "done";
      run.history.push(`Misión cumplida: ${quest.title}`);
      for (const effect of quest.reward) apply(effect, ctx);
    }
  }
}

function check(condition, ctx) {
  return checkCondition(condition, ctx);
}

function apply(effect, ctx) {
  return applyEffects([effect], ctx);
}

export function currentObjective(run) {
  ensureQuestState(run);
  const main = QUESTS.find((quest) => quest.type === "main" && run.quests[quest.id]?.status === "active");
  if (!main) return "La Cota Vieja espera una respuesta.";
  // El paso vive en el estado de la partida, no en la definición de la misión.
  const entry = run.quests[main.id];
  const step = main.steps[Math.min(entry?.step ?? 0, main.steps.length - 1)];
  return step?.objective ?? main.title;
}

export function questLog(run) {
  ensureQuestState(run);
  return QUESTS.map((quest) => ({
    ...quest,
    ...run.quests[quest.id],
    objective: quest.steps[Math.min(run.quests[quest.id].step, quest.steps.length - 1)]?.objective ?? "Completada",
  }));
}
