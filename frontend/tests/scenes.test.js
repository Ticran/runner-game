import { test } from "node:test";
import assert from "node:assert/strict";
import { barrio } from "../src/game/scenes/barrio.js";
import { cafeteria } from "../src/game/scenes/cafeteria.js";
import { depto } from "../src/game/scenes/depto.js";
import { QUESTS } from "../src/game/content/quests.js";
import { getDiscovery, COLLECTIBLES } from "../src/game/content/discoveries.js";
import { findInteractable, overlaps } from "../src/game/engine/movement.js";
import { GAME_ART } from "../src/game/art/gameArt.js";

const SCENES = [barrio, cafeteria, depto];
const SIZE = { w: 14, h: 20 };
const STEP = 4;

const free = (scene, x, y) => x >= 0 && y >= 0 && x + SIZE.w <= scene.world.w && y + SIZE.h <= scene.world.h
  && !scene.solids.some((solid) => overlaps({ x, y, ...SIZE }, solid));

// Todos los lugares adonde se puede llegar caminando desde la entrada.
function reachable(scene) {
  const start = { x: Math.round(scene.spawn.x / STEP) * STEP, y: Math.round(scene.spawn.y / STEP) * STEP };
  const seen = new Set([`${start.x},${start.y}`]);
  const queue = [start];
  while (queue.length) {
    const { x, y } = queue.pop();
    for (const [dx, dy] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]]) {
      const key = `${x + dx},${y + dy}`;
      if (seen.has(key) || !free(scene, x + dx, y + dy)) continue;
      seen.add(key);
      queue.push({ x: x + dx, y: y + dy });
    }
  }
  return [...seen].map((key) => key.split(",").map(Number));
}

test("la entrada de cada escena está libre", () => {
  for (const scene of SCENES) assert.ok(free(scene, scene.spawn.x, scene.spawn.y), scene.id);
});

test("todo lo que se puede usar se alcanza caminando y se elige solo", () => {
  for (const scene of SCENES) {
    const spots = reachable(scene);
    const targets = [...scene.interactables, ...scene.npcs.filter((npc) => !npc.movement).map((npc) => ({ w: 14, h: 20, ...npc }))];
    for (const target of targets) {
      const ok = spots.some(([x, y]) => findInteractable({ x, y, ...SIZE }, targets, 40) === target);
      assert.ok(ok, `${scene.id}: ${target.id}`);
    }
  }
});

test("viajar nunca deja dentro de un obstáculo", () => {
  for (const scene of SCENES) {
    for (const entity of scene.entities) {
      for (const action of entity.actions) {
        for (const effect of action.effects.filter((item) => item.type === "travel")) {
          const destination = SCENES.find((item) => item.id === effect.scene);
          assert.ok(free(destination, effect.x, effect.y), `${scene.id}:${entity.id}`);
        }
      }
    }
  }
});

test("la flecha guía apunta a cosas que existen", () => {
  for (const quest of QUESTS) {
    for (const step of quest.steps) {
      for (const [sceneId, id] of Object.entries(step.targets)) {
        const scene = SCENES.find((item) => item.id === sceneId);
        assert.ok([...scene.entities, ...scene.npcs].some((item) => item.id === id), `${sceneId}: ${id}`);
      }
    }
  }
});

test("los diez hallazgos están en el mapa y tienen su ficha", () => {
  assert.equal(COLLECTIBLES.length, 10);
  for (const id of COLLECTIBLES) {
    assert.ok(getDiscovery(id), id);
    assert.ok(SCENES.some((scene) => scene.entities.some((entity) => entity.id === id)), `${id} sin lugar`);
  }
});

test("todo lo que se dibuja existe en el atlas", () => {
  for (const scene of SCENES) {
    const names = [
      ...scene.zones.map((item) => item.tile),
      ...scene.decor.map((item) => item.tile),
      ...scene.entities.filter((item) => item.draw !== "none").map((item) => item.tile),
      ...scene.npcs.map((npc) => (npc.animal ? `${npc.variant}.0` : `hero.${npc.variant ?? npc.id}.down.0`)),
    ];
    for (const name of names) assert.ok(GAME_ART[name], `${scene.id}: ${name}`);
  }
});
