// Un escenario es datos: zonas visuales, sólidos, entidades, NPCs y secretos.
// defineScene normaliza todo para que el bucle no conozca casos especiales.

export function defineScene(raw) {
  const walls = (raw.walls ?? []).map((wall) => ({
    ...wall,
    type: wall.type ?? "wall",
    solid: wall.solid !== false,
  }));
  const props = (raw.props ?? []).map((prop) => ({
    ...prop,
    type: prop.type ?? "prop",
    solid: Boolean(prop.solid),
  }));
  const entities = [...walls, ...props, ...(raw.entities ?? [])].map((entity) => ({
    ...entity,
    state: { ...(entity.state ?? {}) },
    actions: (entity.actions ?? []).map((action, index) => ({
      ...action,
      id: action.id ?? `${entity.id}:${index}`,
      label: action.label ?? "Mirar",
      kind: action.kind ?? "message",
      effects: action.effects ?? [],
    })),
  }));

  return {
    id: raw.id,
    name: raw.name,
    chapter: raw.chapter ?? 1,
    world: raw.world,
    spawn: raw.spawn ?? { x: 120, y: 120 },
    zones: raw.zones ?? [],
    decor: raw.decor ?? [],
    walls,
    props,
    entities,
    secrets: raw.secrets ?? [],
    npcs: raw.npcs ?? [],
    entry: { effects: raw.entry?.effects ?? [] },
    solids: entities.filter((entity) => entity.solid),
    interactables: entities.filter((entity) => entity.actions.length),
    visual: {
      mood: raw.visual?.mood ?? "warm",
      label: raw.visual?.label ?? "",
      lamps: raw.visual?.lamps ?? [],
      outdoor: Boolean(raw.visual?.outdoor),
    },
  };
}
