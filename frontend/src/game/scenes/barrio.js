// Capítulo 1 · La Cota Vieja. Arriba las fachadas (café, kiosco, disquería, el
// edificio de Mora), la vereda, la calle y abajo la plaza donde Mora dejó su
// frase. El día se va apagando a medida que él recuerda.

import { defineScene } from "../engine/scene.js";
import { lamp, decor, wall, prop, softProp, zone, hotspot, find, examine, goTo } from "../content/sceneBits.js";

const front = (tile, x, w) => decor(tile, x, 32, w, 96);
const streetLamp = (id, x, y, actions = []) => prop(id, x, y, 16, 16, "o.lamp", actions, { draw: "frame" });

const LAMPS = [[196, 216], [470, 216], [716, 216], [980, 216], [300, 396], [760, 396]];
const TREES = [[348, 326], [668, 330], [150, 340], [862, 344], [1040, 330]];

export const barrio = defineScene({
  id: "barrio",
  name: "Cota Vieja",
  chapter: 1,
  world: { w: 1120, h: 448 },
  spawn: { x: 424, y: 144, facing: "left" },
  visual: {
    mood: "warm",
    outdoor: true,
    // Faroles y vidrieras que se encienden de noche.
    lamps: [
      ...LAMPS.map(([x, y]) => lamp(x + 8, y - 42, "#fabe5a", 74)),
      lamp(290, 108, "#fabe5a", 56), lamp(152, 100, "#fabe5a", 56), lamp(520, 108, "#fabe5a", 52),
    ],
  },
  zones: [
    zone(0, 0, 1120, 128, "g.road"),
    zone(0, 128, 1120, 128, "g.walk"),
    zone(0, 256, 1120, 64, "g.road"),
    zone(0, 272, 1120, 32, "g.road_line"),
    zone(0, 320, 1120, 128, "g.plaza"),
    zone(96, 352, 224, 96, "g.grass"),
    zone(800, 352, 192, 96, "g.grass"),
  ],
  walls: [
    wall("fachadas", 0, 0, 1120, 128, null),
    wall("borde-oeste", 0, 128, 8, 320, null),
    wall("borde-este", 1112, 128, 8, 320, null),
    wall("borde-sur", 0, 440, 1120, 8, null),
  ],
  decor: [
    front("f.house", 8, 80), front("f.kiosk", 104, 96), front("f.cafe", 232, 112), front("f.posters", 352, 96),
    front("f.records", 472, 112), front("f.house", 600, 80), front("f.depto", 728, 96), front("f.posters", 840, 96),
    front("f.house", 952, 80), front("f.house", 1032, 80),
    ...Array.from({ length: 35 }, (_, i) => decor("g.curb", i * 32, 254, 32, 16)),
    ...Array.from({ length: 35 }, (_, i) => decor("g.curb", i * 32, 318, 32, 16)),
  ],
  props: [
    hotspot("puerta-cafe", 304, 98, 28, 30, [
      goTo("entrar-cafe", "Entrar al café", "cafeteria", 200, 200, "Empujás la puerta. Huele a café y a papel viejo."),
    ], { interaction: { radius: 44 } }),
    hotspot("puerta-depto", 764, 98, 24, 30, [
      goTo("entrar-depto", "Entrar al departamento de Mora", "depto", 184, 196,
        "La llave de Iris gira sin esfuerzo.", { type: "discovered", id: "iris-sabe" }),
      examine("portero", "Tocás el portero de Mora. Contesta al instante: «¡Ahora no puedo! Te escribo después 😊».", {
        label: "Tocar el portero",
        when: { type: "not", condition: { type: "discovered", id: "iris-sabe" } },
      }),
    ], { interaction: { radius: 44 } }),
    hotspot("kiosco", 112, 108, 78, 20, [
      examine("kiosco", "Revistas, encendedores y una balanza vieja. El asistente de Néstor decide qué se expone."),
    ]),
    hotspot("vidriera", 484, 108, 52, 20, [
      examine("vidriera", "Vinilos en la vidriera. Un cartelito: «Se reservan discos. Pasar a buscarlos en persona»."),
    ]),
    hotspot("afiches", 362, 108, 76, 20, [
      examine("afiches", "LOBO DE CHAPA, hoy a las 23. Abajo, en letra chica: «temas nuevos asistidos por NORA»."),
    ]),
    prop("barril-kiosco", 90, 130, 18, 22, "o.barrel", [], { draw: "frame" }),
    prop("tacho-1", 590, 130, 14, 20, "o.trash", [], { draw: "frame" }),
    prop("maceta-1", 216, 132, 16, 22, "o.plant", [], { draw: "frame" }),
    prop("maceta-2", 340, 132, 16, 22, "o.plant", [], { draw: "frame" }),
    softProp("poste-pegatina", 652, 192, 20, 30, "o.nora_post", [
      examine("pegatina", "«¿Cansado de contestar? Dejá que NORA lo haga por vos.» Alguien le dibujó bigotes."),
    ], { draw: "frame" }),
    prop("parada", 1040, 176, 40, 36, "o.stop", [
      examine("parada", "Parada del 212. La pantalla dice cuándo llega; nadie levanta la vista para ver si viene."),
    ], { draw: "frame" }),
    prop("auto-1", 330, 262, 66, 30, "o.car", [], { draw: "frame" }),
    prop("auto-2", 884, 278, 66, 30, "o.car", [], { draw: "frame" }),
    prop("fuente", 440, 368, 52, 28, "o.fountain", [
      examine("fuente", "La fuente funciona de 18 a 18:05. El municipio lo decidió «según el uso»."),
    ], { draw: "frame" }),
    prop("banco-plaza", 552, 372, 64, 18, "o.bench", [
      {
        id: "leer-banco",
        label: "Leer lo rayado en el banco",
        kind: "examine",
        message: "Rayado en la madera: «no te acostumbres». Es la letra de Mora. Lo decía cada vez que te hacía un favor.",
        effects: [{ type: "discover", id: "frase-banco" }, { type: "memory", id: "buscar" }],
      },
    ], { draw: "frame" }),
    prop("banco-2", 236, 380, 64, 18, "o.bench", [], { draw: "frame" }),
    ...TREES.flatMap(([x, y], i) => [
      softProp(`copa-${i}`, x, y, 48, 56, "o.tree", [], { draw: "frame" }),
      wall(`tronco-${i}`, x + 20, y + 46, 8, 10, null),
    ]),
    ...LAMPS.map(([x, y], i) => streetLamp(i === 1 ? "farola-centro" : `farola-${i}`, x, y, i === 1 ? [
      {
        id: "mirar-farola",
        label: "Mirar la farola",
        kind: "examine",
        message: "La luz parpadea medio segundo antes de encenderse. Como si alguien revisara primero si conviene.",
        effects: [{ type: "discover", id: "sombra-farola" }],
      },
    ] : [])),
    find("volante-primero", 372, 136),
    find("casete-ensayo", 210, 160),
    find("disco-sabbath", 560, 134),
    find("pua-hueso", 62, 300),
    find("cuerda-rota", 1086, 232),
    find("libro-lobo", 120, 420),
    find("casete-hermetica", 1000, 420),
  ],
  npcs: [
    {
      id: "nestor",
      name: "Néstor",
      portrait: "nestor",
      x: 196,
      y: 136,
      behavior: "idle",
      dialogue: {
        variants: [
          {
            when: { type: "discovered", id: "iris-sabe" },
            lines: ["«¿Mora? Me manda saludos todas las mañanas», dice Néstor. «Siempre los mismos. Qué educada.»"],
          },
          {
            lines: [
              "«Todo resuelto», dice Néstor sin mirarte. «El asistente me avisa hasta cuándo respirar.»",
              "«Si buscás a alguien, preguntale a Iris, en el café. Es la única que todavía mira a la gente.»",
            ],
          },
        ],
      },
      actions: [{ id: "hablar-nestor", label: "Hablar con Néstor", kind: "talk" }],
    },
    {
      id: "pato",
      name: "Pato (disquería)",
      portrait: "pato",
      x: 550,
      y: 150,
      behavior: "idle",
      dialogue: {
        variants: [
          { lines: [
            "«¡Eh! Hoy tocan, ¿no?» Pato baja la voz. «El último disco de ustedes está... prolijo.»",
            "«Antes entraban tarde, desafinaban un poco y te partían la cabeza. Yo compraba eso.»",
          ] },
        ],
      },
      actions: [{ id: "hablar-pato", label: "Hablar con Pato", kind: "talk" }],
    },
    {
      id: "vecina",
      name: "Vecina",
      portrait: "vecina",
      x: 800,
      y: 180,
      behavior: "patrol",
      movement: { speed: 28, wait: 1.5, points: [{ x: 800, y: 180 }, { x: 960, y: 170 }, { x: 700, y: 226 }] },
      dialogue: { variants: [{ lines: ["«Perdón, no tengo tiempo de pensar qué contestarte. Ahora le pido a NORA.»"] }] },
      actions: [{ id: "hablar-vecina", label: "Hablar", kind: "talk" }],
    },
    {
      id: "vecino",
      name: "Pibe de la plaza",
      portrait: "vecino",
      x: 706,
      y: 400,
      behavior: "idle",
      dialogue: { variants: [{ lines: ["«¿Esa viola es de verdad? Pensé que ya nadie tocaba. Mi playlist se arma sola.»"] }] },
      actions: [{ id: "hablar-vecino", label: "Hablar", kind: "talk" }],
    },
    {
      id: "perro",
      name: "Perro",
      animal: true,
      variant: "dog",
      x: 400,
      y: 334,
      behavior: "patrol",
      movement: { speed: 40, wait: 2, points: [{ x: 400, y: 334 }, { x: 490, y: 420 }, { x: 370, y: 416 }, { x: 250, y: 334 }] },
      dialogue: { variants: [{ lines: ["El perro huele la funda de la guitarra, estornuda y mueve la cola."] }] },
      actions: [{ id: "acariciar", label: "Acariciar al perro", kind: "talk" }],
    },
  ],
  secrets: [
    { id: "sombra-farola", name: "La luz que duda", description: "La farola espera permiso para encenderse." },
    { id: "frase-banco", name: "La frase de Mora", description: "«no te acostumbres», rayado en el banco de la plaza." },
  ],
});
