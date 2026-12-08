// Registro de escenarios. El orden de CAMPAIGN define el recorrido completo.

import { barrio } from "./barrio.js";
import { cafeteria } from "./cafeteria.js";
import { depto } from "./depto.js";

export const CAMPAIGN_SCENES = [barrio, cafeteria, depto];

const BY_ID = new Map(CAMPAIGN_SCENES.map((scene) => [scene.id, scene]));

export function getScene(id) {
  return BY_ID.get(id) ?? barrio;
}

export function sceneExists(id) {
  return BY_ID.has(id);
}
