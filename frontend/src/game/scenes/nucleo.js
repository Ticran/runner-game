// Capítulo 4 · La Sala Cero del Núcleo de Velara. La interfaz es limpia hasta resultar
// inquietante: no hay cámaras ni guardias, solo una pregunta esperando.

import { defineScene } from "../engine/scene.js";
import { lamp, sign, decor, wall, prop, softProp, zone, examine, fight } from "../content/sceneBits.js";

export const nucleo = defineScene({
  id: "nucleo",
  name: "Sala Cero",
  chapter: 4,
  world: { w: 800, h: 560 },
  spawn: { x: 400, y: 470, facing: "up" },
  entry: {
    effects: [
      { type: "command", id: "liberar" },
      { type: "command", id: "aceptar" },
      { type: "command", id: "fusionar" },
      { type: "flag", key: "nucleo_abierto", value: true },
    ],
  },
  visual: {
    mood: "core",
    label: "SALA CERO · SIN HORA",
    lamps: [lamp(400, 260, "#c9f4e5", 150), lamp(140, 380, "#6fd3c4", 100), lamp(660, 380, "#c58ab4", 100)],
    signs: [sign("PREGUNTA PENDIENTE · 1", 320, 90, "#c9f4e5", 9)],
  },
  zones: [
    zone(0, 0, 800, 560, "floor.tech"),
    zone(120, 120, 560, 320, "floor.tech2"),
    zone(340, 240, 120, 120, "floor.metal"),
  ],
  walls: [
    wall("nucleo-norte", 0, 0, 800, 70, "wall.tech"),
    wall("nucleo-oeste", 0, 0, 22, 560, "wall.tech"),
    wall("nucleo-este", 778, 0, 22, 560, "wall.tech"),
    wall("nucleo-sur", 0, 538, 800, 22, "wall.tech"),
    wall("rack-izquierdo", 60, 150, 110, 250, "wall.tech_lit"),
    wall("rack-derecho", 630, 150, 110, 250, "wall.tech_lit"),
  ],
  decor: [
    decor("prop.nucleus", 368, 148, 64, 64),
    decor("fx.glow", 390, 240, 16, 16),
    decor("fx.glitch", 120, 430, 14, 14), decor("fx.glitch", 660, 430, 14, 14),
    decor("prop.vent", 300, 90), decor("prop.vent", 480, 90),
  ],
  props: [
    prop("consola-nucleo", 346, 320, 108, 54, "prop.core_console", [
      fight("conectar-nucleo", "Escribir la última línea", "nucleo-ia", "La interfaz muestra una sola línea en blanco. El cursor espera.", {
        type: "not",
        condition: { type: "flag", key: "fin_resuelto" },
      }),
      examine("consola-cerrada", "La conexión ya está cerrada. La línea en blanco sigue ahí, esperando a alguien más.", {
        when: { type: "flag", key: "fin_resuelto" },
      }),
    ], { interaction: { radius: 86 }, draw: "wide", slice: [10, 10] }),
    prop("pedestal", 376, 236, 48, 48, "prop.pedestal_big", [
      examine("pedestal", "No hay servidor, ni cable, ni máquina. Solo un sitio donde la red se mira a sí misma."),
    ], { solid: false, draw: "frame" }),
    prop("panel-izquierdo", 180, 240, 34, 54, "prop.wall_panel", [
      examine("panel-izq", "«Decisiones delegadas: 8.412.931». Ninguna con nombre propio."),
    ], { draw: "frame" }),
    prop("panel-derecho", 586, 240, 34, 54, "prop.wall_panel", [
      examine("panel-der", "«Usuarios que preguntaron hoy: 1». La cifra no se actualiza."),
    ], { draw: "frame" }),
    softProp("eco-memoria", 510, 440, 16, 16, "prop.hologram", [
      examine("eco-memoria", "Un rastro de ECHO parpadea en la esquina. Repite una palabra que no viene de ningún archivo: «Gracias».", {
        when: { type: "discovered", id: "eco_origen" },
      }),
    ]),
  ],
  npcs: [],
  secrets: [
    { id: "modulo-consenso", name: "Consenso", description: "La única pieza que sostiene a todos los agentes." },
  ],
});
