// Definicion, evaluacion y registro de descubrimientos.
// Las condiciones son funciones registradas por tipo: los escenarios solo
// describen datos y el motor no conoce secretos concretos.

const CONDITIONS = {
  always: () => true,

  state: ({ entity, key, value }, ctx) => {
    const stored = ctx.state?.objects?.get(entity);
    const initial = ctx.scene?.entities?.find((item) => item.id === entity)?.state;
    return matchesValue(stored?.[key] ?? initial?.[key], value);
  },

  action: ({ entity, action }, ctx) =>
    Boolean(ctx.discovery?.actions?.has(`${entity}:${action}`)),

  found: ({ id }, ctx) => {
    const ids = Array.isArray(id) ? id : [id];
    return ids.every((item) => ctx.discovery?.found?.has(item));
  },

  proximity: ({ area }, ctx) => {
    const p = ctx.player;
    if (!p || !area) return false;
    return (
      p.x < area.x + area.w &&
      p.x + p.w > area.x &&
      p.y < area.y + area.h &&
      p.y + p.h > area.y
    );
  },

  all: ({ conditions }, ctx) => conditions.every((item) => checkCondition(item, ctx)),
  any: ({ conditions }, ctx) => conditions.some((item) => checkCondition(item, ctx)),
  not: ({ condition }, ctx) => !checkCondition(condition, ctx),
};

export function matchesValue(actual, expected) {
  if (Array.isArray(expected)) return expected.includes(actual);
  return actual === expected;
}

export function registerCondition(type, evaluate) {
  CONDITIONS[type] = evaluate;
}

export function checkCondition(condition, ctx) {
  if (!condition) return true;
  const type = condition.type ?? "state";
  const evaluate = CONDITIONS[type];
  if (!evaluate) return false;
  return Boolean(evaluate(condition, ctx));
}

export function createDiscoveryState() {
  return { found: new Set(), revealed: new Set(), actions: new Set() };
}

export function recordAction(discovery, target, action) {
  discovery?.actions?.add(`${target.id}:${action.id}`);
}

export function hasDiscovery(discovery, id) {
  return Boolean(discovery?.found?.has(id));
}

export function discoveredList(discovery) {
  return [...(discovery?.found ?? [])];
}

export function isVisible(entity, discovery) {
  return !entity.hidden || Boolean(discovery?.revealed?.has(entity.id));
}

// Un secreto se registra una sola vez. `require` decide si ya puede aparecer y
// `trigger` decide cuando se encuentra; `reveal` muestra entidades ocultas.
export function evaluateSecrets(scene, ctx) {
  const foundNow = [];
  for (const secret of scene.secrets ?? []) {
    if (ctx.discovery.found.has(secret.id)) continue;
    if (secret.require && !checkCondition(secret.require, ctx)) continue;
    if (!checkCondition(secret.trigger, ctx)) continue;
    ctx.discovery.found.add(secret.id);
    for (const id of secret.reveal ?? []) ctx.discovery.revealed.add(id);
    foundNow.push(secret);
  }
  return foundNow;
}
