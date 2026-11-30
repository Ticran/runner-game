// Registro de escenarios. El orden de CAMPAIGN define el recorrido completo;
// no hay atajos de QA en la experiencia de jugador.

import { barrio } from "./barrio.js";
import { cafeteria } from "./cafeteria.js";
import { patio } from "./patio.js";
import { oficina } from "./oficina.js";
import { avenida } from "./avenida.js";
import { nucleo } from "./nucleo.js";

export const CAMPAIGN_SCENES = [barrio, cafeteria, patio, oficina, avenida, nucleo];

const BY_ID = new Map(CAMPAIGN_SCENES.map((scene) => [scene.id, scene]));

export function getScene(id) {
  return BY_ID.get(id) ?? barrio;
}

export function sceneExists(id) {
  return BY_ID.has(id);
}
