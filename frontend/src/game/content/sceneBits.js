// Atajos para escribir escenarios sin repetir objetos literales.

export const wall = (id, x, y, w, h, tile = "wall.brick") => ({
  id,
  x,
  y,
  w,
  h,
  tile,
  solid: true,
  kind: "wall",
});

export const prop = (id, x, y, w, h, tile, actions = [], extra = {}) => ({
  id,
  x,
  y,
  w,
  h,
  tile,
  solid: extra.solid !== false,
  actions,
  ...extra,
});

export const softProp = (id, x, y, w, h, tile, actions = [], extra = {}) =>
  prop(id, x, y, w, h, tile, actions, { ...extra, solid: false });

export const zone = (x, y, w, h, tile) => ({ x, y, w, h, tile });

export const decor = (tile, x, y, w = 16, h = 16) => ({ tile, x, y, w, h });

export const lamp = (x, y, color = "#f2c879", radius = 150) => ({ x, y, color, radius });

export const sign = (text, x, y, color = "#f2c879", size = 10) => ({ text, x, y, color, size });

export const examine = (id, message, extra = {}) => ({
  id,
  label: extra.label ?? "Mirar",
  kind: "examine",
  message,
  ...extra,
});

export const touch = (id, label, effects, message, when) => ({
  id,
  label,
  kind: "message",
  message,
  effects,
  when,
});

export const goTo = (id, label, scene, x, y, message, when) => ({
  id,
  label,
  kind: "travel",
  message,
  when,
  effects: [{ type: "travel", scene, x, y }],
});

export const fight = (id, label, encounter, message, when) => ({
  id,
  label,
  kind: "combat",
  message,
  when,
  effects: [{ type: "combat", id: encounter }],
});
