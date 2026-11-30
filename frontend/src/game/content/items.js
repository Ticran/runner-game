// Objetos, herramientas y recursos. Cada efecto se aplica con el mismo motor
// de consecuencias que usan diálogos, misiones y combate.

import { applyEffects } from "../engine/effects.js";

export const ITEMS = {
  factura: {
    id: "factura",
    name: "Factura duplicada",
    type: "pista",
    icon: "ui.note",
    keep: true,
    description: "Dos cargas por el mismo viaje. La hora de la segunda no existe en tu día.",
    use: {
      message: "Leés la factura otra vez. El sistema insiste en que es la misma carga.",
      effects: [{ type: "discover", id: "factura-revisada" }],
    },
  },
  pegatina: {
    id: "pegatina",
    name: "Pegatina violeta",
    type: "pista",
    icon: "ui.note",
    description: "Una calcomanía con un número de expediente. Alguien la pegó antes de que el agente lo sugiriera.",
  },
  credencial: {
    id: "credencial",
    name: "Credencial de gestión",
    type: "credencial",
    icon: "ui.key",
    description: "Abre el Mostrador. La consiguió Mora sin pedir permiso.",
  },
  cuaderno: {
    id: "cuaderno",
    name: "Cuaderno de Iris",
    type: "herramienta",
    icon: "ui.note",
    keep: true,
    description: "Papel, tinta y las versiones de las noticias que el Reparto ya no muestra.",
    use: {
      message: "Comparás tus apuntes con el cuaderno. Las fechas no coinciden: alguien reescribió el registro.",
      effects: [
        { type: "discover", id: "versiones-comparadas" },
        { type: "relationship", id: "iris", delta: 1 },
        {
          type: "conditional",
          when: { type: "item", id: "registro" },
          then: [
            { type: "flag", key: "prueba_papel", value: true },
            { type: "discover", id: "prueba-consistente" },
          ],
        },
      ],
    },
  },
  registro: {
    id: "registro",
    name: "Registro sincronizado",
    type: "pista",
    icon: "ui.command",
    description: "La copia que el panel guardó antes de borrarla. Contiene las decisiones delegadas de la Cota Vieja.",
  },
  grabacion: {
    id: "grabacion",
    name: "Grabación de Mora",
    type: "pista",
    icon: "ui.command",
    description: "Una voz cansada explicando cómo se apagaron las excepciones, una por una.",
    use: {
      message: "Escuchás la grabación. Mora no suena valiente; suena alguien que se cansó de fingir que sí.",
      effects: [{ type: "discover", id: "grabacion-escuchada" }],
    },
  },
  mapa: {
    id: "mapa",
    name: "Mapa en papel",
    type: "herramienta",
    icon: "ui.item",
    keep: true,
    description: "El recorrido que Ramiro hacía antes de que el agente le cambiara la ruta.",
    use: {
      message: "El mapa todavía marca el paso que el Reparto cerró. Hay una entrada por la Vía de Acuerdo.",
      effects: [{ type: "discover", id: "paso-antiguo" }],
    },
  },
  bateria: {
    id: "bateria",
    name: "Batería de respaldo",
    type: "consumible",
    icon: "ui.item",
    description: "Una celda vieja que todavía da un último empujón.",
    use: {
      message: "Conectás la batería. La visión se te aclara un momento.",
      effects: [{ type: "heal", amount: 5 }],
    },
    combat: true,
    combatOnly: true,
  },
  semilla: {
    id: "semilla",
    name: "Semilla de girasol",
    type: "pista",
    icon: "ui.item",
    description: "Iris la guardó del plantío que el agente recomendó sacar. Todavía huele a verano.",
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
  const definition = ITEMS[id];
  if (!definition || (run.items.get(id) ?? 0) <= 0 || !definition.use) return false;
  if (!ctx?.combat && definition.combatOnly) {
    ctx?.pending?.messages?.push("Eso solo sirve en combate. Guardalo para cuando haga falta.");
    return false;
  }
  if (ctx?.combat && !definition.combat) {
    ctx.pending.messages.push("Acá no podés usar eso. Guardalo para después.");
    return false;
  }
  if (!ctx?.combat && !definition.keep) {
    const remaining = (run.items.get(id) ?? 1) - 1;
    if (remaining <= 0) run.items.delete(id);
    else run.items.set(id, remaining);
  }
  ctx.pending.messages.push(definition.use.message);
  applyEffects(definition.use.effects ?? [], ctx);
  return true;
}
