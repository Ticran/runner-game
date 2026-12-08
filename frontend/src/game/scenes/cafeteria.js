// Interior del capítulo 1. Un local chico donde todavía se usan papel y tinta.

import { defineScene } from "../engine/scene.js";
import { lamp, decor, wall, prop, softProp, zone, find, examine, goTo } from "../content/sceneBits.js";

export const cafeteria = defineScene({
  id: "cafeteria",
  name: "Café de la Cota",
  chapter: 1,
  world: { w: 416, h: 272 },
  spawn: { x: 200, y: 200, facing: "up" },
  visual: {
    mood: "warm",
    lamps: [lamp(120, 110, "#fabe5a", 96), lamp(300, 140, "#fabe5a", 90)],
  },
  zones: [zone(0, 0, 416, 272, "g.planks"), zone(232, 96, 160, 128, "g.checker")],
  walls: [
    wall("cafe-norte", 0, 0, 416, 64, "w.cafe"),
    wall("cafe-oeste", 0, 0, 10, 272, null),
    wall("cafe-este", 406, 0, 10, 272, null),
    wall("cafe-sur", 0, 262, 416, 10, null),
  ],
  decor: [
    decor("w.window", 192, 10, 48, 40), decor("w.window", 340, 10, 48, 40),
    decor("o.drawing", 306, 18, 24, 30), decor("o.mat", 188, 244, 40, 18),
  ],
  props: [
    // La barra es un objeto, no una pared: así tapa a quien se pone detrás.
    prop("barra", 40, 36, 128, 32, "o.bottles", [], { draw: "frame" }),
    prop("mostrador", 40, 96, 128, 28, "o.counter", [
      examine("mostrador", "Tazas, cucharas y una máquina de café que hace ruido antes de arrancar. Iris la llama «la vieja»."),
    ], { draw: "frame" }),
    prop("diarios", 18, 150, 30, 20, "o.newspapers", [
      examine("diarios", "Iris guarda las ediciones en papel. La pantalla de la plaza ya cambió tres veces la noticia de ayer."),
    ], { draw: "frame" }),
    prop("rocola", 264, 40, 34, 42, "o.jukebox", [
      examine("rocola", "La rocola de Iris: Hermética, Black Sabbath y un casete sin etiqueta que dice «LOBO, no borrar»."),
    ], { draw: "frame" }),
    prop("mesa-1", 268, 128, 32, 26, "o.table", [
      examine("mesa-cafe", "La mesa de siempre. Dos marcas de taza y un rectángulo gastado del tamaño de una laptop."),
    ], { draw: "frame" }),
    prop("silla-1", 246, 130, 20, 22, "o.chair", [], { draw: "frame" }),
    prop("silla-1b", 304, 130, 20, 22, "o.chair", [], { draw: "frame" }),
    prop("mesa-2", 340, 196, 32, 26, "o.table", [], { draw: "frame" }),
    prop("silla-2", 374, 200, 20, 22, "o.chair", [], { draw: "frame" }),
    prop("mesa-3", 72, 200, 32, 26, "o.table", [], { draw: "frame" }),
    prop("silla-3", 50, 202, 20, 22, "o.chair", [], { draw: "frame" }),
    prop("planta-cafe", 380, 62, 18, 24, "o.plant", [], { draw: "frame" }),
    softProp("puerta-salida", 188, 244, 40, 18, null, [
      goTo("salir-cafe", "Volver a la Cota Vieja", "barrio", 310, 134, "Salís a la Cota Vieja."),
    ], { draw: "none", interaction: { radius: 40 } }),
    softProp("cartelito", 214, 70, 16, 16, "o.note", [
      examine("cartel-cafe", "«Si el sistema te dice qué pedir, pedí otra cosa.» Escrito a mano."),
    ], { draw: "frame" }),
    find("foto-banda", 384, 120),
    find("libro-metamorfosis", 112, 216),
  ],
  npcs: [
    {
      id: "iris",
      name: "Iris",
      portrait: "iris",
      x: 186,
      y: 104,
      behavior: "idle",
      dialogue: {
        variants: [
          {
            when: { type: "all", conditions: [{ type: "flag", key: "investigacion_completa" }, { type: "not", condition: { type: "command", id: "rm" } }] },
            lines: [
              "Le contás todo. Iris no parece sorprendida; parece cansada.",
              "«Hace años, en esa mesa, decías que ningún programa se queda con una llave que no le puedas sacar.»",
              "«La de NORA es un archivo, en la carpeta permisos. Vos sabías qué hacer con eso.»",
            ],
            effects: [{ type: "memory", id: "borrar" }],
          },
          {
            when: { type: "flag", key: "investigacion_completa" },
            lines: ["Iris te mira un rato largo. «Lo que decidas, decidilo vos. Es lo único que ella pedía.»"],
          },
          {
            when: { type: "flag", key: "pista_leida" },
            lines: ["«¿Una frase de Mora? Se pasaba las tardes en el banco de la plaza, rayando la madera con una llave.»"],
          },
          {
            when: { type: "discovered", id: "iris-sabe" },
            lines: [
              "«Su edificio es el de la derecha, cruzando la calle. Andá.»",
              "«Y si te trabás frente a la computadora, escribí pista. El cuaderno repasa lo que te vayas acordando.»",
            ],
          },
          {
            lines: [
              "«¿Mora?» Iris deja la taza. «Hace tres meses que no entra acá. Me contesta los mensajes en un segundo, eso sí.»",
              "«Mora nunca contestaba rápido.» Saca una llave del delantal. «Me la dejó por las dudas. Creo que esto es la duda.»",
              "Antes de que te vayas te sirve un café sin preguntar. «Lo de siempre.» Y deja un cuaderno al lado de la taza.",
              "«Lo olvidaste acá hace mucho. La letra es tuya.»",
            ],
            effects: [
              { type: "discover", id: "iris-sabe" },
              { type: "item", id: "llave", amount: 1 },
              { type: "item", id: "cuaderno", amount: 1 },
              { type: "memory", id: "basicos" },
            ],
          },
        ],
      },
      actions: [{ id: "hablar-iris", label: "Hablar con Iris", kind: "talk" }],
    },
  ],
  secrets: [
    { id: "iris-sabe", name: "Tres meses", description: "Mora dejó de ir al café, pero sigue contestando en un segundo." },
  ],
});
