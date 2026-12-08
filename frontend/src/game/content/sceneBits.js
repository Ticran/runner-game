// Atajos para escribir escenarios sin repetir objetos literales.

import { FINDS } from "./collectibles.js";

export const wall = (id, x, y, w, h, tile = null) => ({
  id,
  draw: tile ? undefined : "none",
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

// Un hallazgo: chico, no estorba y desaparece al agarrarlo.
export const find = (id, x, y) => softProp(id, x, y, 16, 16, FINDS[id].tile, [
  {
    id: `juntar-${id}`,
    label: "Agarrar",
    kind: "message",
    message: `Encontraste: ${FINDS[id].name}. ${FINDS[id].description}`,
    effects: [{ type: "discover", id }, { type: "object", entity: id, key: "hidden", value: true }],
    when: { type: "not", condition: { type: "discovered", id } },
  },
], { draw: "frame", interaction: { radius: 30 } });

// Algo sólido que ya está dibujado en la fachada.
export const hotspot = (id, x, y, w, h, actions, extra = {}) =>
  prop(id, x, y, w, h, null, actions, { ...extra, draw: "none" });

export const openComputer = (id, label, machine, message, when) => ({
  id,
  label,
  kind: "terminal",
  message,
  when,
  effects: [{ type: "terminal", id: machine }],
});
