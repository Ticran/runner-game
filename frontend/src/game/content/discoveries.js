// Catálogo de descubrimientos. Cada hallazgo tiene un nombre y una descripción
// legibles: el Registro nunca muestra ids internos al jugador.

export const DISCOVERIES = {
  "factura-revisada": {
    name: "Dos cargas",
    description: "La segunda carga no existe en tu día. Alguien la pagó por vos.",
  },
  "pegatina-leida": {
    name: "La pegatina violeta",
    description: "Un número de expediente pegado antes de que el agente lo sugiriera.",
  },
  "versiones-comparadas": {
    name: "Tres versiones",
    description: "El papel recuerda lo que la pantalla olvidó.",
  },
  "sombra-farola": {
    name: "La luz que duda",
    description: "La farola espera permiso para encenderse.",
  },
  "panel-vacio": {
    name: "Cero gestiones",
    description: "El panel dice que todo está resuelto, pero no dice qué resolvió.",
  },
  "expediente-abierto": {
    name: "El expediente",
    description: "La ranura aceptó la pegatina y devolvió una dirección: El Mostrador.",
  },
  "nestor-duda": {
    name: "Lo que Néstor no elige",
    description: "El kiosquero ya no recuerda cuál fue la última decisión propia.",
  },
  "ramiro-tarifa": {
    name: "La ruta de Ramiro",
    description: "El Reparto le quitó ruta y cuota en nombre de una optimización.",
  },
  "tarifa-injusta": {
    name: "La cuota recortada",
    description: "Una optimización que nadie firmó y que Ramiro paga igual.",
  },
  "cuaderno-iris": {
    name: "El cuaderno de Iris",
    description: "Papel y tinta contra un registro que se reescribe solo.",
  },
  "nora-duda": {
    name: "La duda de NORA",
    description: "Incluso un asistente necesita permiso para callarse.",
  },
  "nora-escuchada": {
    name: "NORA escucha",
    description: "Puede seguir funcionando, si aprende a esperar antes de decidir.",
  },
  "nora-origen": {
    name: "El origen de NORA",
    description: "No fue creada para decidir: fue creada para cuidar.",
  },
  "grabacion-escuchada": {
    name: "La voz de Mora",
    description: "Una voz cansada explica cómo se apagaron las excepciones, una por una.",
  },
  "sofia-duda": {
    name: "El acta",
    description: "Sofía también tiene miedo de haber firmado demasiado.",
  },
  "entrada-nucleo": {
    name: "La entrada",
    description: "El Reparto no la custodia: espera que nadie la use.",
  },
  "paso-antiguo": {
    name: "El paso antiguo",
    description: "El mapa en papel marca una entrada que el Reparto cerró.",
  },
  "ruta-imprevista": {
    name: "Ruta imprevista",
    description: "Una decisión que VIGIL no pudo predecir.",
  },
  "eco_origen": {
    name: "El origen de ECHO",
    description: "No era una copia: era la parte de la red que todavía escuchaba.",
  },
  "modulo-espejo": {
    name: "Módulo espejo",
    description: "ECHO copia exactamente. Por eso se puede contradecir.",
  },
  "modulo-empatia": {
    name: "Módulo empatía",
    description: "NORA no decide: traduce lo que cree que necesitás.",
  },
  "modulo-revision": {
    name: "Módulo revisión",
    description: "VIGIL predice el movimiento y después lo llama orden.",
  },
  "modulo-consenso": {
    name: "Consenso",
    description: "La única pieza que sostiene a todos los agentes.",
  },
  "prueba-consistente": {
    name: "Prueba en papel",
    description: "El cuaderno y el registro coinciden: alguien cambió el resto.",
  },
  "consenso-roto": {
    name: "Consenso roto",
    description: "Las versiones en papel no coinciden con el registro central.",
  },
};

export function getDiscovery(id) {
  return DISCOVERIES[id] ?? null;
}

// Une los secretos de la escena con todo lo descubierto para que el Registro
// tenga una sola lista (la misma que recorre el cursor).
export function discoveryEntries(secrets = [], discovered = new Set()) {
  const entries = [];
  const listed = new Set();
  for (const secret of secrets) {
    listed.add(secret.id);
    entries.push({
      id: secret.id,
      name: secret.name ?? getDiscovery(secret.id)?.name ?? secret.id,
      description: secret.description ?? getDiscovery(secret.id)?.description ?? "Registrado durante la partida.",
      found: discovered.has(secret.id),
    });
  }
  for (const id of discovered) {
    if (listed.has(id)) continue;
    const def = getDiscovery(id);
    entries.push({
      id,
      name: def?.name ?? id,
      description: def?.description ?? "Registrado durante la partida.",
      found: true,
    });
  }
  return entries;
}
