// Interior del capítulo 1. Un local chico donde todavía se usan papel y tinta.

import { defineScene } from "../engine/scene.js";
import { lamp, sign, decor, wall, prop, softProp, zone, examine, goTo } from "../content/sceneBits.js";

export const cafeteria = defineScene({
  id: "cafeteria",
  name: "Café de la Cota",
  chapter: 1,
  world: { w: 640, h: 400 },
  spawn: { x: 300, y: 310, facing: "up" },
  visual: {
    mood: "warm",
    label: "CAFÉ · INTERIOR",
    lamps: [lamp(180, 150), lamp(470, 150), lamp(320, 290)],
    signs: [sign("HOY: NOTICIAS DE PAPEL", 250, 62, "#f2c879", 9)],
  },
  zones: [
    zone(0, 0, 640, 400, "floor.wood"),
    zone(60, 70, 520, 210, "floor.wood2"),
    zone(40, 300, 560, 70, "floor.tile"),
  ],
  walls: [
    wall("cafe-norte", 0, 0, 640, 40, "wall.plaster"),
    wall("cafe-oeste", 0, 0, 24, 400, "wall.plaster"),
    wall("cafe-este", 616, 0, 24, 400, "wall.plaster"),
    wall("cafe-sur", 0, 376, 640, 24, "wall.plaster"),
    wall("barra", 90, 70, 280, 54, "wall.brick"),
  ],
  decor: [
    decor("wall.window_warm", 34, 120), decor("wall.window_warm", 34, 200),
    decor("wall.window_warm", 586, 120), decor("wall.window_warm", 586, 200),
    decor("prop.poster", 420, 100), decor("prop.plant", 550, 300),
    decor("prop.pipe", 300, 26),
  ],
  props: [
    prop("mostrador", 96, 124, 268, 34, "prop.counter", [
      examine("mostrador", "Tazas, cucharas y una máquina de café que hace ruido antes de arrancar. Iris la llama «la vieja»."),
    ], { interaction: { radius: 64 }, draw: "wide", slice: [12, 12] }),
    prop("diarios", 132, 168, 26, 24, "prop.newspapers", [
      {
        id: "leer-diarios",
        label: "Leer los diarios viejos",
        kind: "examine",
        message: "Iris guardó la edición de ayer en papel. El Reparto ya la reemplazó por tres versiones distintas.",
        effects: [
          { type: "discover", id: "versiones-comparadas" },
          { type: "relationship", id: "iris", delta: 1 },
        ],
      },
    ], { draw: "frame" }),
    prop("mesa-1", 420, 190, 46, 22, "prop.cafe_table", [
      examine("mesa-cafe", "Una taza fría y un cuaderno abierto. Alguien se fue sin terminar la frase."),
    ], { draw: "frame" }),
    prop("silla-1", 430, 226, 20, 20, "prop.chair", [], { solid: false, draw: "frame" }),
    prop("puerta-salida", 286, 344, 54, 32, "prop.door_wood", [
      goTo("salir-cafe", "Volver a la Cota Vieja", "barrio", 386, 210, "Salís a la Cota Vieja. La luz de la farola todavía duda."),
    ], { draw: "wide", slice: [7, 7] }),
    softProp("cartelito", 470, 300, 16, 16, "prop.handwritten_note", [
      examine("cartel-cafe", "«Si el sistema te dice qué pedir, pedí otra cosa.» Lo escribió a mano."),
    ]),
  ],
  npcs: [
    {
      id: "iris",
      name: "Iris",
      portrait: "iris",
      x: 226,
      y: 168,
      behavior: "idle",
      dialogue: {
        variants: [
          {
            when: { type: "item", id: "cuaderno" },
            lines: [
              "«¿Viste? El papel no se corrige solo», dice Iris. «Si algo cambió, alguien lo cambió.»",
              "Sirve café sin preguntar, pero esta vez espera a que vos digas si lo querés.",
            ],
          },
          {
            lines: [
              "Iris te mira por encima de la máquina. «Antes venían y discutían las resoluciones. Ahora vienen y preguntan qué opinan.»",
              "Te empuja un cuaderno. «Llevalo. Si el día de hoy desaparece del registro, al menos va a quedar acá escrito.»",
            ],
            effects: [
              { type: "item", id: "cuaderno", amount: 1 },
              { type: "relationship", id: "iris", delta: 1 },
              { type: "discover", id: "cuaderno-iris" },
            ],
          },
        ],
      },
      actions: [{ id: "hablar-iris", label: "Hablar con Iris", kind: "talk" }],
    },
  ],
  secrets: [
    { id: "versiones-comparadas", name: "Tres versiones", description: "El papel recuerda lo que la pantalla olvidó." },
  ],
});
