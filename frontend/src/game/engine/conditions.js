// Condiciones declarativas compartidas por escenarios, diálogos, misiones y
// combate. Los datos nunca ejecutan código: solo eligen un evaluador por tipo.

const CONDITIONS = {
  always: () => true,

  flag: ({ key, value }, ctx) => {
    const actual = ctx?.run?.flags?.[key];
    return value === undefined ? Boolean(actual) : actual === value;
  },

  chapter: ({ min, max, value }, ctx) => {
    const chapter = ctx?.run?.chapter ?? 1;
    if (value !== undefined) return chapter === value;
    return (min === undefined || chapter >= min) && (max === undefined || chapter <= max);
  },

  discovered: ({ id }, ctx) => {
    const ids = Array.isArray(id) ? id : [id];
    return ids.every((item) => ctx?.run?.discovered?.has?.(item));
  },

  action: ({ id, entity, action }, ctx) => {
    if (id) {
      const ids = Array.isArray(id) ? id : [id];
      return ids.every((item) => ctx?.run?.actions?.has?.(item));
    }
    return Boolean(ctx?.run?.actions?.has?.(`${entity}:${action}`));
  },

  item: ({ id, amount = 1 }, ctx) => (ctx?.run?.items?.get?.(id) ?? 0) >= amount,

  command: ({ id }, ctx) => Boolean(ctx?.run?.commands?.has?.(id)),

  quest: ({ id, status, step }, ctx) => {
    const entry = ctx?.run?.quests?.[id];
    if (!entry) return false;
    if (status && entry.status !== status) return false;
    if (step !== undefined && entry.step !== step) return false;
    return true;
  },

  npc: ({ id, key, value, min }, ctx) => {
    const entry = ctx?.run?.npc?.[id];
    if (!entry) return false;
    const actual = key ? (entry.state?.[key] ?? entry[key]) : entry.conversations;
    if (min !== undefined) return Number(actual ?? 0) >= min;
    return value === undefined ? Boolean(actual) : actual === value;
  },

  relationship: ({ id, min = 1 }, ctx) =>
    (ctx?.run?.relationships?.[id] ?? 0) >= min,

  object: ({ entity, key, value }, ctx) => {
    const sceneId = ctx?.scene?.id;
    const state = ctx?.run?.objects?.[sceneId]?.[entity] ?? {};
    return key ? state[key] === value : Boolean(state[value]);
  },

  enemy: ({ key, value }, ctx) => {
    const state = ctx?.combat?.enemyState ?? {};
    return value === undefined ? Boolean(state[key]) : state[key] === value;
  },

  phase: ({ value }, ctx) => ctx?.combat?.phase === value,

  ending: ({ id }, ctx) => ctx?.run?.flags?.ending === id,

  all: ({ conditions = [] }, ctx) => conditions.every((item) => checkCondition(item, ctx)),
  any: ({ conditions = [] }, ctx) => conditions.some((item) => checkCondition(item, ctx)),
  not: ({ condition }, ctx) => !checkCondition(condition, ctx),
};

export function registerCondition(type, evaluate) {
  CONDITIONS[type] = evaluate;
}

export function checkCondition(condition, ctx) {
  if (!condition) return true;
  if (typeof condition === "function") return Boolean(condition(ctx));
  if (typeof condition === "string") return Boolean(ctx?.run?.discovered?.has?.(condition));
  const evaluate = CONDITIONS[condition.type ?? "always"];
  if (!evaluate) {
    console.warn(`Condición desconocida: ${condition.type}`);
    return false;
  }
  return Boolean(evaluate(condition, ctx));
}
