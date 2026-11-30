// Capítulo 1 · La Cota Vieja. Superficie cálida, comercio chico y las primeras
// grietas: una factura duplicada, una pegatina y un panel que resuelve todo.

import { defineScene } from "../engine/scene.js";
import { lamp, sign, decor, wall, prop, zone, examine, goTo } from "../content/sceneBits.js";

export const barrio = defineScene({
  id: "barrio",
  name: "Cota Vieja",
  chapter: 1,
  world: { w: 960, h: 640 },
  spawn: { x: 700, y: 500, facing: "up" },
  visual: {
    mood: "warm",
    label: "COTA VIEJA · 20:14",
    lamps: [lamp(160, 330), lamp(400, 300), lamp(700, 330), lamp(850, 250)],
    signs: [
      sign("COPIAS DEL ESPEJO", 612, 92, "#f2c879", 11),
      sign("ABIERTO", 372, 132, "#f2c879", 8),
      sign("MOSTRADOR →", 742, 178, "#8fd0c5", 8),
    ],
  },
  zones: [
    zone(0, 0, 960, 640, "floor.asphalt"),
    zone(0, 150, 960, 300, "floor.sidewalk"),
    zone(0, 450, 960, 190, "floor.road"),
    zone(300, 152, 220, 28, "floor.sidewalk2"),
    zone(748, 300, 120, 120, "floor.tile"),
  ],
  walls: [
    wall("edificio-nw", 30, 20, 230, 130, "wall.brick"),
    wall("cafeteria-fachada", 300, 20, 220, 130, "wall.plaster"),
    wall("copias-fachada", 590, 20, 190, 130, "wall.brick"),
    wall("depto-fachada", 810, 20, 130, 130, "wall.plaster"),
    wall("borde-oeste", 0, 0, 20, 640, "wall.brick_dark"),
    wall("borde-este", 940, 0, 20, 640, "wall.brick_dark"),
    wall("borde-norte", 0, 0, 960, 16, "wall.brick_dark"),
    wall("borde-sur", 0, 624, 960, 16, "wall.brick_dark"),
  ],
  decor: [
    decor("wall.window_warm", 60, 50), decor("wall.window_warm", 110, 50),
    decor("wall.window_warm", 160, 50), decor("wall.window_warm", 210, 50),
    decor("wall.window_warm", 330, 50), decor("wall.window_warm", 440, 50),
    decor("prop.poster", 500, 48), decor("wall.window_warm", 620, 50),
    decor("wall.window_warm", 680, 50), decor("prop.poster", 730, 50),
    decor("wall.window_warm", 840, 50), decor("prop.pipe", 880, 100),
    decor("prop.plant", 286, 250), decor("prop.plant", 560, 390),
    decor("prop.plant", 902, 340), decor("fx.spark", 470, 220, 8, 8),
  ],
  props: [
    prop("puerta-cafe", 368, 112, 36, 38, "prop.door_wood", [
      goTo("entrar-cafe", "Entrar al café", "cafeteria", 300, 300, "Empujás la puerta. Huele a café y a papel viejo."),
    ], { interaction: { radius: 58 }, draw: "wide", slice: [7, 7] }),
    prop("puerta-depto", 846, 112, 34, 38, "prop.door_wood", [
      examine("depto", "Timbre sin nombre. Alguien dejó una nota: «El agente ya avisó». Nadie baja."),
    ], { draw: "wide", slice: [7, 7] }),
    prop("kiosco", 90, 236, 96, 60, "prop.kiosk", [
      examine("kiosco", "Revistas, encendedores y una balanza vieja. El agente de Néstor decide qué se expone."),
    ], { interaction: { radius: 66 }, draw: "frame" }),
    prop("barril-kiosco", 64, 320, 22, 26, "prop.barrel", [
      {
        id: "revisar-barril",
        label: "Apoyar la factura en el barril",
        kind: "decision",
        decision: "factura",
        message: "Apoyás la factura sobre el barril para mirarla con otra luz. La segunda carga sigue ahí.",
      },
    ], { draw: "frame" }),
    prop("poste-pegatina", 466, 220, 18, 62, "prop.notice_pole", [
      {
        id: "leer-pegatina",
        label: "Leer la pegatina",
        kind: "examine",
        message: "Una pegatina violeta con un número de expediente. La calcomanía está recién puesta: todavía no la cubrió el agente.",
        effects: [
          { type: "discover", id: "pegatina-leida" },
          { type: "item", id: "pegatina", amount: 1 },
        ],
      },
    ], { draw: "frame" }),
    prop("panel-expedientes", 764, 250, 38, 58, "prop.public_panel", [
      {
        id: "leer-panel",
        label: "Leer la pantalla",
        kind: "examine",
        message: "«Todo resuelto. 0 gestiones pendientes.» La pantalla no muestra de qué se trata nada de lo que resolvió.",
        effects: [{ type: "discover", id: "panel-vacio" }],
      },
      {
        id: "abrir",
        label: "Abrir el expediente",
        kind: "message",
        when: { type: "all", conditions: [
          { type: "discovered", id: "factura-revisada" },
          { type: "discovered", id: "pegatina-leida" },
        ] },
        message: "La ranura acepta la pegatina. El panel muestra una dirección: El Mostrador, patio del Reparto.",
        effects: [
          { type: "discover", id: "expediente-abierto" },
          { type: "action", id: "panel:abrir" },
          { type: "action", id: "panel-expedientes:abrir" },
        ],
      },
      goTo(
        "ir-punto",
        "Ir al Mostrador",
        "patio",
        420,
        500,
        "La dirección del panel todavía sirve. Volvés al patio cuando querés.",
        { type: "discovered", id: "expediente-abierto" },
      ),
      examine("panel-cerrado", "La ranura espera una referencia. Sin factura ni pegatina, el panel no tiene nada que abrir.", {
        when: { type: "not", condition: { type: "discovered", id: "pegatina-leida" } },
      }),
    ], { interaction: { radius: 62 }, draw: "frame" }),
    prop("banco-plaza", 520, 372, 76, 22, "prop.bench", [
      examine("banco", "Alguien rayó una frase en el banco: «No te acostumbres». La pintura es vieja."),
    ], { draw: "wide", slice: [6, 6] }),
    prop("farola-centro", 388, 290, 16, 52, "prop.streetlamp", [
      {
        id: "mirar-farola",
        label: "Mirar la farola",
        kind: "examine",
        message: "La luz parpadea medio segundo antes de encenderse. Como si alguien revisara primero si conviene.",
        effects: [{ type: "discover", id: "sombra-farola" }],
      },
    ], { solid: false, draw: "frame" }),
  ],
  npcs: [
    {
      id: "nestor",
      name: "Néstor",
      portrait: "nestor",
      x: 198,
      y: 300,
      behavior: "idle",
      dialogue: {
        variants: [
          {
            when: { type: "relationship", id: "nestor", min: 1 },
            lines: [
              "«Mirá lo que me mandan ahora: hasta el modo de mirar la factura me lo sugieren».",
              "Se ríe, pero guarda el papel en el bolsillo antes de que el agente lo archive.",
            ],
          },
          {
            when: { type: "all", conditions: [
              { type: "item", id: "factura" },
              { type: "not", condition: { type: "flag", key: "factura_mostrada" } },
            ] },
            lines: [
              "Le mostrás la factura. Néstor la recorre con el dedo hasta la segunda carga.",
              "«Yo lo resolví sin mirar», dice. «Gracias por mirarlo por mí… creo.»",
            ],
            effects: [
              { type: "flag", key: "factura_mostrada", value: true },
              { type: "relationship", id: "nestor", delta: 1 },
            ],
          },
          {
            lines: [
              "«Todo bien, todo resuelto», dice Néstor sin mirarte. «El agente me avisa hasta cuándo respirar, digamos.»",
              "Después baja la voz: «A veces me pregunto cuándo fue la última vez que elegí algo yo. Pero bueno… funciona.»",
            ],
            effects: [{ type: "discover", id: "nestor-duda" }],
          },
        ],
      },
      actions: [{ id: "hablar-nestor", label: "Hablar con Néstor", kind: "talk" }],
    },
    {
      id: "ramiro",
      name: "Ramiro",
      portrait: "ramiro",
      x: 720,
      y: 400,
      behavior: "patrol",
      movement: { enabled: true, speed: 46, wait: 1.4, points: [{ x: 620, y: 402 }, { x: 820, y: 404 }, { x: 720, y: 400 }] },
      dialogue: {
        variants: [
          {
            when: { type: "relationship", id: "ramiro", min: 1 },
            lines: ["«El mapa viejo todavía sirve», dice Ramiro. «Es más largo, pero es mío.»"],
          },
          {
            lines: [
              "«Ruta optimizada, cuota recortada», dice Ramiro sin subirse al transporte. «El Reparto dice que gané tiempo. Yo digo que perdí dos horas.»",
              "«Y lo peor: ya no sé discutirlo. Me da las palabras antes de que las piense.»",
            ],
            effects: [{ type: "discover", id: "ramiro-tarifa" }],
          },
        ],
      },
      actions: [{ id: "hablar-ramiro", label: "Hablar con Ramiro", kind: "talk" }],
    },
  ],
  secrets: [
    { id: "sombra-farola", name: "La luz que duda", description: "La farola espera permiso para encenderse." },
    { id: "panel-vacio", name: "Cero gestiones", description: "El panel dice que todo está resuelto." },
  ],
});
