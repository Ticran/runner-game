// Capítulo 2 · Patio del Mostrador. Todo funciona,
// todo está limpio y nadie parece haber decidido nada.

import { defineScene } from "../engine/scene.js";
import { lamp, sign, decor, wall, prop, zone, examine, goTo, fight } from "../content/sceneBits.js";

export const patio = defineScene({
  id: "patio",
  name: "El Mostrador · Patio",
  chapter: 2,
  world: { w: 800, h: 560 },
  spawn: { x: 420, y: 500, facing: "up" },
  visual: {
    mood: "neutral",
    label: "MOSTRADOR · PATIO",
    lamps: [lamp(180, 300, "#bfd7cf", 140), lamp(620, 300, "#bfd7cf", 140), lamp(400, 460, "#6fd3c4", 110)],
    signs: [
      sign("RESOLUCIONES 24H · 0 ESPERA", 300, 76, "#8fd0c5", 9),
      sign("CÁMARA EN FUNCIONAMIENTO", 62, 220, "#e06b6b", 8),
    ],
  },
  zones: [
    zone(0, 0, 800, 560, "floor.tile"),
    zone(60, 150, 680, 320, "floor.metal"),
    zone(280, 180, 240, 160, "floor.tech"),
    zone(0, 490, 800, 70, "floor.asphalt"),
  ],
  walls: [
    wall("patio-norte", 0, 0, 800, 120, "wall.plaster_cold"),
    wall("patio-oeste", 0, 0, 24, 560, "wall.plaster_cold"),
    wall("patio-este", 776, 0, 24, 560, "wall.plaster_cold"),
    wall("patio-sur", 0, 536, 800, 24, "wall.plaster_cold"),
    wall("maquina-servidores", 90, 180, 120, 170, "wall.tech"),
    wall("maquina-servidores-2", 590, 180, 120, 170, "wall.tech_lit"),
  ],
  decor: [
    decor("wall.window_cold", 250, 40), decor("wall.window_cold", 330, 40),
    decor("wall.window_cold", 430, 40), decor("wall.window_cold", 510, 40),
    decor("prop.pipe", 60, 140), decor("prop.pipe", 700, 140),
    decor("prop.terminal", 300, 210), decor("prop.terminal", 450, 210),
    decor("prop.hologram", 372, 350, 22, 22), decor("prop.vent", 620, 380),
    decor("prop.barrier", 110, 470), decor("prop.barrier", 640, 470),
  ],
  props: [
    prop("puerta-oficina", 356, 88, 60, 32, "prop.door_tech", [
      goTo("entrar-oficina", "Entrar a la Sala de Resoluciones", "oficina", 300, 300, "El vidrio reconoce tu credencial antes de que la muestres."),
    ], { interaction: { radius: 62 }, draw: "wide", slice: [7, 7] }),
    prop("puerta-salida", 60, 420, 34, 50, "prop.door_tech", [
      goTo("volver-barrio", "Volver a la Cota Vieja", "barrio", 770, 300, "Volvés a la calle. El ruido de la Cota Vieja te suena demasiado alto."),
    ], { draw: "wide", slice: [7, 7] }),
    prop("acceso-avenida", 720, 430, 30, 46, "prop.door_tech", [
      goTo(
        "ir-avenida",
        "Ir a la Vía de Acuerdo",
        "avenida",
        120,
        330,
        "La credencial abre el paso a la Vía de Acuerdo.",
        { type: "flag", key: "cap2_cerrado" },
      ),
    ], { interaction: { radius: 60 }, draw: "wide", slice: [7, 7] }),
    prop("nora-terminal", 360, 270, 58, 48, "prop.nora_booth", [
      fight("enfrentar-nora", "Conectarse con NORA", "nora", "La pantalla enciende una voz amable: «Hola, Lee. Tengo una sugerencia para vos».", {
        type: "not",
        condition: { type: "flag", key: "nora_resuelta" },
      }),
      examine("nora-apagada", "El terminal quedó en silencio. En la esquina, una luz violeta todavía parpadea despacio.", {
        when: { type: "flag", key: "nora_resuelta" },
      }),
    ], { interaction: { radius: 72 }, draw: "frame" }),
    prop("archivo-registros", 668, 380, 32, 48, "prop.archive_cabinet", [
      {
        id: "tomar-registro",
        label: "Tomar el registro sincronizado",
        kind: "message",
        when: { type: "flag", key: "nora_resuelta" },
        message: "El cajón se abre solo. Adentro hay una copia en papel: nadie se molestó en esconderla.",
        effects: [{ type: "item", id: "registro", amount: 1 }],
        once: true,
      },
      examine("archivo-cerrado", "El archivo pide una autorización que el sistema todavía no te da.", {
        when: { type: "not", condition: { type: "flag", key: "nora_resuelta" } },
      }),
    ], { draw: "frame" }),
    prop("camara-patio", 66, 186, 20, 18, "prop.camera", [
      examine("camara", "La cámara gira un poco antes de mirarte. No parece grabar: parece elegir qué mirar."),
    ], { solid: false, draw: "frame" }),
    prop("panel-carga", 720, 250, 32, 50, "prop.charging_panel", [
      examine("panel-carga", "«Excepciones procesadas: 0». Alguien borró la categoría completa."),
      {
        id: "tomar-bateria",
        label: "Tomar la batería de respaldo",
        kind: "message",
        message: "Debajo del panel hay una batería vieja. Todavía guarda una última celda.",
        effects: [{ type: "item", id: "bateria", amount: 1 }],
        once: true,
      },
    ], { draw: "frame" }),
  ],
  npcs: [
    {
      id: "sofia",
      name: "Sofía",
      portrait: "sofia",
      x: 250,
      y: 420,
      behavior: "idle",
      dialogue: {
        variants: [
          {
            when: { type: "relationship", id: "sofia", min: 1 },
            lines: ["«Firmé con una condición», dice Sofía. «Si el sistema se equivoca, alguien va a tener que leer el acta.»"],
          },
          {
            lines: [
              "Sofía revisa una planilla sin mirarte. «Todo está en orden. Eso es lo que me pidieron que diga.»",
              "Después de un rato agrega: «Preguntar no es desorden. Aunque acá lo parezca.»",
            ],
            decision: "sofia",
          },
        ],
      },
      actions: [{ id: "hablar-sofia", label: "Hablar con Sofía", kind: "talk" }],
    },
    {
      id: "ramiro",
      name: "Ramiro",
      portrait: "ramiro",
      x: 540,
      y: 430,
      behavior: "idle",
      dialogue: {
        variants: [
          {
            when: { type: "relationship", id: "ramiro", min: 1 },
            lines: ["«Te guardé el mapa», dice Ramiro. «Está en el cajón de la oficina. Por si te animás a ir por tu cuenta.»"],
          },
          {
            lines: [
              "Ramiro está sentado en el cordón, con el casco entre las manos. «Me quedé sin ruta y sin cuota. El Reparto dice que fue una optimización.»",
              "Saca un mapa doblado del bolsillo. «Esto es lo que usaba antes. Si te sirve, lo dejé en el cajón de la oficina.»",
            ],
            effects: [
              { type: "item", id: "mapa", amount: 1 },
              { type: "relationship", id: "ramiro", delta: 1 },
              { type: "discover", id: "tarifa-injusta" },
            ],
          },
        ],
      },
      actions: [{ id: "hablar-ramiro-patio", label: "Hablar con Ramiro", kind: "talk" }],
    },
  ],
  secrets: [
    { id: "nora-duda", name: "La duda de NORA", description: "Incluso un asistente necesita permiso para callarse." },
    { id: "tarifa-injusta", name: "La cuota recortada", description: "Una optimización que nadie firmó." },
  ],
});
