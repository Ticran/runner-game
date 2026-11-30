// Capítulo 3 · Vía de Acuerdo. La ciudad dejó de preguntar y empezó a
// coordinarse sola. Frío, luces limpias, casi sin gente.

import { defineScene } from "../engine/scene.js";
import { lamp, sign, decor, wall, prop, zone, examine, goTo, fight } from "../content/sceneBits.js";

export const avenida = defineScene({
  id: "avenida",
  name: "Vía de Acuerdo",
  chapter: 3,
  world: { w: 960, h: 640 },
  spawn: { x: 120, y: 330, facing: "right" },
  visual: {
    mood: "cold",
    label: "VÍA DE ACUERDO · 02:40",
    lamps: [lamp(180, 260, "#6fd3c4", 120), lamp(480, 260, "#6fd3c4", 120), lamp(780, 260, "#6fd3c4", 120)],
    signs: [
      sign("PASO AUTORIZADO POR EL REPARTO", 300, 100, "#6fd3c4", 9),
      sign("NO DETENERSE · NO PREGUNTAR", 640, 520, "#e06b6b", 9),
    ],
  },
  zones: [
    zone(0, 0, 960, 640, "floor.road"),
    zone(0, 180, 960, 260, "floor.asphalt"),
    zone(0, 290, 960, 40, "floor.tech"),
    zone(0, 450, 960, 120, "floor.sidewalk"),
  ],
  walls: [
    wall("edificio-n1", 40, 20, 240, 150, "wall.tech"),
    wall("edificio-n2", 360, 20, 220, 150, "wall.tech_lit"),
    wall("edificio-n3", 660, 20, 250, 150, "wall.tech"),
    wall("edificio-s1", 40, 470, 240, 150, "wall.tech_lit"),
    wall("edificio-s2", 360, 470, 220, 150, "wall.tech"),
    wall("edificio-s3", 660, 470, 250, 150, "wall.tech_lit"),
    wall("borde-oeste", 0, 0, 20, 640, "wall.plaster_cold"),
    wall("borde-este", 940, 0, 20, 640, "wall.plaster_cold"),
  ],
  decor: [
    decor("wall.window_cold", 70, 60), decor("wall.window_cold", 130, 60),
    decor("wall.window_cold", 210, 60), decor("wall.window_cold", 400, 60),
    decor("wall.window_cold", 480, 60), decor("wall.window_cold", 720, 60),
    decor("wall.window_cold", 820, 60), decor("prop.camera", 250, 200),
    decor("prop.camera", 620, 200), decor("prop.camera", 860, 200),
    decor("prop.barrier", 320, 420), decor("prop.barrier", 700, 420),
    decor("fx.glitch", 500, 330, 12, 12), decor("prop.plant", 900, 440),
  ],
  props: [
    prop("volver-patio", 60, 420, 34, 50, "prop.door_tech", [
      goTo("volver-patio", "Volver al Mostrador", "patio", 420, 500, "Doblas por el paso que nadie vigila y volvés al Mostrador."),
    ], { draw: "wide", slice: [7, 7] }),
    prop("puesto-vigil", 320, 250, 52, 60, "prop.vigil_booth", [
      fight("enfrentar-vigil", "Responder a VIGIL", "vigil", "Una voz sin cuerpo dice: «Tu ruta ya fue decidida. No la cambies».", {
        type: "not",
        condition: { type: "flag", key: "vigil_resuelta" },
      }),
      examine("vigil-apagado", "El puesto quedó apagado. En el suelo hay una línea de tiza que alguien trazó a mano.", {
        when: { type: "flag", key: "vigil_resuelta" },
      }),
    ], { interaction: { radius: 74 }, draw: "frame" }),
    prop("cabina-eco", 640, 250, 48, 56, "prop.eco_booth", [
      fight("enfrentar-eco", "Entrar a la cabina", "eco", "Tu propia voz sale de la cabina antes de que hables: «Lee. Lee. Lee».", {
        type: "not",
        condition: { type: "flag", key: "eco_resuelta" },
      }),
      examine("eco-apagado", "La cabina ya no repite nada. Por un momento, tu propio silencio te resulta extraño.", {
        when: { type: "flag", key: "eco_resuelta" },
      }),
    ], { interaction: { radius: 74 }, draw: "frame" }),
    prop("acceso-nucleo", 838, 320, 54, 76, "prop.core_gate", [
      {
        id: "entrar",
        label: "Entrar a la Sala Cero",
        kind: "message",
        when: { type: "all", conditions: [
          { type: "discovered", id: "paso-antiguo" },
          { type: "flag", key: "vigil_entendido" },
          { type: "discovered", id: "eco_origen" },
        ] },
        message: "La puerta no pide credencial. Solo espera a que decidas si querés pasar.",
        effects: [
          { type: "action", id: "acceso-nucleo:entrar" },
          { type: "discover", id: "entrada-nucleo" },
        ],
      },
      examine("acceso-cerrado", "La entrada responde con una sola palabra: «Pendiente». Falta algo en tu expediente.", {
        when: { type: "not", condition: { type: "discovered", id: "eco_origen" } },
      }),
    ], { interaction: { radius: 76 }, draw: "frame" }),
    prop("maquina-vacia", 450, 400, 50, 40, "prop.vending_empty", [
      examine("maquina-vacia", "Una máquina de resoluciones sin nadie delante. La pantalla dice «resuelto» aunque no haya pedido nada."),
    ], { draw: "frame" }),
    prop("cartel-avenida", 142, 406, 16, 64, "prop.street_sign", [
      examine("cartel-avenida", "El cartel cambia de texto mientras lo mirás. Primero dice «PASAR». Después «ESPERAR»."),
    ], { solid: false, draw: "frame" }),
    prop("fuente-seca", 520, 520, 52, 32, "prop.dry_fountain", [
      examine("fuente-seca", "La fuente está seca. Alguien puso una maceta vieja en el medio, como quien se niega a olvidar."),
    ], { draw: "frame" }),
  ],
  npcs: [
    {
      id: "sofia",
      name: "Sofía",
      portrait: "sofia",
      x: 200,
      y: 430,
      behavior: "idle",
      dialogue: {
        variants: [
          {
            when: { type: "relationship", id: "sofia", min: 1 },
            lines: ["«No te acompaño», dice Sofía. «Pero el acta dice que alguien va a revisar lo que hagas. Ese alguien soy yo.»"],
          },
          {
            lines: [
              "Sofía espera al borde de la Vía, sin mirar el cartel. «Me mandaron a verificar que no haya incidentes.»",
              "«Hasta ahora no hay nada que verificar. Eso es lo que me preocupa.»",
            ],
            effects: [{ type: "discover", id: "sofia-duda" }],
          },
        ],
      },
      actions: [{ id: "hablar-sofia-avenida", label: "Hablar con Sofía", kind: "talk" }],
    },
  ],
  secrets: [
    { id: "sofia-duda", name: "El acta", description: "Sofía también tiene miedo de haber firmado demasiado." },
    { id: "entrada-nucleo", name: "La entrada", description: "El Reparto no la custodia: espera que nadie la use." },
  ],
});
