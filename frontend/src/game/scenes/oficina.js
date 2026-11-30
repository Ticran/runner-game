// Interior del capítulo 2. La Sala de Resoluciones donde Mora intenta escribir un informe
// que el sistema no quiere leer.

import { defineScene } from "../engine/scene.js";
import { lamp, sign, decor, wall, prop, softProp, zone, examine, goTo } from "../content/sceneBits.js";

export const oficina = defineScene({
  id: "oficina",
  name: "Sala de Resoluciones",
  chapter: 2,
  world: { w: 640, h: 400 },
  spawn: { x: 300, y: 300, facing: "up" },
  visual: {
    mood: "neutral",
    label: "RESOLUCIONES · INTERIOR",
    lamps: [lamp(150, 140, "#bfd7cf", 130), lamp(490, 140, "#bfd7cf", 130)],
    signs: [sign("INFORME DIARIO · PENDIENTE", 240, 62, "#8fd0c5", 9)],
  },
  zones: [
    zone(0, 0, 640, 400, "floor.tile"),
    zone(50, 60, 540, 260, "floor.tech"),
    zone(0, 330, 640, 70, "floor.metal"),
  ],
  walls: [
    wall("oficina-norte", 0, 0, 640, 36, "wall.plaster_cold"),
    wall("oficina-oeste", 0, 0, 22, 400, "wall.plaster_cold"),
    wall("oficina-este", 618, 0, 22, 400, "wall.plaster_cold"),
    wall("oficina-sur", 0, 378, 640, 22, "wall.plaster_cold"),
    wall("mesa-larga", 120, 130, 240, 46, "wall.tech"),
  ],
  decor: [
    decor("wall.window_cold", 40, 90), decor("wall.window_cold", 584, 90),
    decor("prop.vent", 300, 20), decor("prop.poster", 470, 200),
    decor("prop.server_rack", 520, 110, 32, 32),
  ],
  props: [
    prop("terminal-mora", 150, 176, 46, 36, "prop.mora_desk", [
      examine("terminal-mora", "En la pantalla: «Redactar informe: [resolver automáticamente]». Mora dejó el cursor parpadeando."),
    ], { draw: "frame" }),
    prop("cajon-mapa", 329, 194, 32, 16, "prop.drawer", [
      {
        id: "tomar-mapa",
        label: "Tomar el mapa de Ramiro",
        kind: "message",
        when: { type: "npc", id: "ramiro", key: "conversations", min: 1 },
        message: "El mapa en papel está donde dijo Ramiro. Las rutas viejas todavía están marcadas.",
        effects: [{ type: "item", id: "mapa", amount: 1 }],
        once: true,
      },
      examine("cajon-vacio", "Un cajón vacío con olor a naftalina.", {
        when: { type: "not", condition: { type: "npc", id: "ramiro", key: "conversations", min: 1 } },
      }),
    ], { draw: "frame" }),
    prop("archivo-oficina", 504, 292, 32, 48, "prop.archive_cabinet", [
      {
        id: "tomar-registro-oficina",
        label: "Buscar el registro",
        kind: "message",
        when: { type: "flag", key: "nora_resuelta" },
        message: "Encontrás una copia del registro sincronizado. La guardás antes de que el Reparto sepa que la viste.",
        effects: [{ type: "item", id: "registro", amount: 1 }],
        once: true,
      },
      examine("archivo-oficina-cerrado", "Cajones cerrados. Mora dice que la clave cambia sola cada hora."),
    ], { draw: "frame" }),
    prop("puerta-salida", 286, 344, 54, 32, "prop.door_tech", [
      goTo("salir-oficina", "Volver al Mostrador", "patio", 390, 160, "Salís al Mostrador. El aire afuera se siente más limpio y más frío."),
    ], { draw: "wide", slice: [7, 7] }),
    softProp("silla-mora", 220, 210, 20, 20, "prop.chair", [], { draw: "frame" }),
  ],
  npcs: [
    {
      id: "mora",
      name: "Mora",
      portrait: "mora",
      x: 240,
      y: 196,
      behavior: "idle",
      dialogue: {
        variants: [
          {
            when: { type: "flag", key: "informe" },
            lines: [
              "Mora señala la pantalla con la cabeza. «El informe ya está. Lo que no sé es si alguien lo va a leer.»",
              "Tiene ojos de no haber dormido. «Vos hacé lo que quieras con las pruebas. Yo ya escribí lo que pude.»",
            ],
          },
          {
            lines: [
              "«¿Viste el informe?», pregunta Mora. «Lo escribo, lo firmo y desaparece. O aparece con otro nombre.»",
              "Apaga la pantalla y te mira recién ahí. «Decime qué pusiste vos. Yo ya no sé distinguir lo que escribí de lo que me sugirieron.»",
            ],
            decision: "informe",
          },
        ],
      },
      actions: [{ id: "hablar-mora", label: "Hablar con Mora", kind: "talk" }],
    },
  ],
  secrets: [
    { id: "grabacion-escuchada", name: "La voz de Mora", description: "Una grabación que nadie pidió." },
  ],
});
