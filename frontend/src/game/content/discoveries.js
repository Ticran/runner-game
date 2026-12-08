// Registro de descubrimientos: toda entrada mostrada tiene nombre y
// descripción propios; nunca se exponen ids internos.

import { FINDS, COLLECTIBLES } from "./collectibles.js";

export { COLLECTIBLES };

const DISCOVERIES = {
  ...FINDS,
  "chat-raro": { name: "El lago", description: "Mora recordó un viaje que nunca hicieron." },
  "iris-sabe": { name: "Tres meses", description: "Mora dejó de ir al café, pero sigue contestando en un segundo." },
  "nota-mora": { name: "La nota", description: "Mora dejó que NORA contestara por cansancio. Después, siempre." },
  "frase-banco": { name: "La frase de Mora", description: "«no te acostumbres», rayado en el banco de la plaza." },
  "ultima-frase": { name: "12 de septiembre", description: "La última vez que Mora escribió ella misma." },
  borrador: { name: "Sin enviar", description: "Mora se fue a un lugar sin red y esperaba que la buscaras." },
  "pedido-lee": { name: "Tu teléfono", description: "NORA se activó con una sesión remota desde tu teléfono." },
  "sombra-farola": { name: "La luz que duda", description: "La farola espera permiso para encenderse." },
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
      name: secret.name ?? getDiscovery(secret.id)?.name ?? "Sin nombre",
      description: secret.description ?? getDiscovery(secret.id)?.description ?? "Registrado durante la partida.",
      found: discovered.has(secret.id),
    });
  }
  for (const id of discovered) {
    if (listed.has(id)) continue;
    const def = getDiscovery(id);
    if (!def) continue;
    entries.push({ id, name: def.name, description: def.description, found: true });
  }
  return entries;
}
