import { PALETTE } from "./config.js";
import { normalizeDecision } from "./decisions.js";
import { normalizeNpc } from "./npcs.js";

// Un escenario es solo datos. defineScene normaliza esos datos para que el
// motor siempre reciba las mismas listas, sin importar cuantos mapas haya.
const DEFAULT_VISUAL = {
  ambient: 0.62,
  lampRadius: 156,
  lampStrength: 0.95,
  playerLightRadius: 96,
  dust: 46,
};

// Los escenarios antiguos usaban `interaction` (una sola accion). Sigue
// funcionando: se convierte a la lista `actions` del sistema de interaccion.
function normalizeActions(entity) {
  const raw = entity.actions ?? (entity.interaction ? [entity.interaction] : []);
  return raw.map((action, index) => ({
    ...action,
    id: action.id ?? `${entity.id}-${index}`,
    label: action.label ?? "Interactuar",
    kind: action.kind ?? "message",
  }));
}

export function defineScene(raw) {
  const walls = (raw.walls ?? []).map((wall) => ({
    ...wall,
    type: wall.type ?? "wall",
    solid: wall.solid ?? true,
  }));
  const props = (raw.props ?? []).map((prop) => ({
    ...prop,
    solid: prop.solid ?? false,
  }));
  const entities = [...walls, ...props, ...(raw.entities ?? [])].map((entity) => ({
    ...entity,
    state: { ...(entity.state ?? {}) },
    actions: normalizeActions(entity),
  }));

  return {
    id: raw.id,
    name: raw.name,
    world: raw.world,
    spawn: raw.spawn,
    sectors: raw.sectors ?? [],
    paths: raw.paths ?? [],
    decor: raw.decor ?? [],
    secrets: raw.secrets ?? [],
    decisions: (raw.decisions ?? []).map(normalizeDecision),
    lockedInteractions: raw.lockedInteractions ?? [],
    npcs: (raw.npcs ?? []).map(normalizeNpc),
    walls: entities.filter((entity) => entity.type === "wall"),
    props: entities.filter((entity) => entity.type !== "wall"),
    entities,
    solids: entities.filter((entity) => entity.solid),
    interactables: entities
      .filter((entity) => entity.actions.length)
      .map((entity) => ({
        ...entity,
        ...entity.interaction,
        id: entity.id,
        label: entity.label ?? entity.interaction?.label ?? entity.actions[0].label,
      })),
    visual: {
      ...DEFAULT_VISUAL,
      ...raw.visual,
      palette: { ...PALETTE, ...raw.visual?.palette },
    },
  };
}
