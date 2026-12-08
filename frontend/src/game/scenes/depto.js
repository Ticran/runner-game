// Capítulo 1 · El departamento de Mora. Ordenado, frío y con una sola cosa
// encendida: la computadora.

import { defineScene } from "../engine/scene.js";
import { lamp, decor, wall, prop, softProp, zone, find, examine, goTo, openComputer } from "../content/sceneBits.js";

export const depto = defineScene({
  id: "depto",
  name: "Departamento de Mora",
  chapter: 1,
  world: { w: 384, h: 256 },
  spawn: { x: 184, y: 196, facing: "up" },
  visual: {
    mood: "cold",
    lamps: [lamp(104, 86, "#c58cff", 90), lamp(260, 160, "#bfd7cf", 100)],
  },
  zones: [zone(0, 0, 384, 256, "g.boards"), zone(192, 128, 128, 96, "g.rug")],
  walls: [
    wall("depto-norte", 0, 0, 384, 64, "w.depto"),
    wall("depto-oeste", 0, 0, 10, 256, null),
    wall("depto-este", 374, 0, 10, 256, null),
    wall("depto-sur", 0, 246, 384, 10, null),
  ],
  decor: [
    decor("w.window", 24, 10, 48, 40), decor("w.window", 300, 10, 48, 40),
    decor("o.drawing", 140, 16, 24, 30), decor("o.drawing", 170, 22, 24, 30),
    decor("o.mat", 172, 228, 40, 18),
  ],
  props: [
    prop("computadora", 80, 62, 48, 36, "o.desk", [
      openComputer("usar-computadora", "Usar la computadora de Mora", "mora",
        "La pantalla está prendida. Esperándote.", { type: "not", condition: { type: "flag", key: "nora_destino" } }),
      examine("computadora-quieta", "La pantalla está apagada.", { when: { type: "flag", key: "nora_destino" } }),
    ], { interaction: { radius: 46 }, draw: "frame" }),
    softProp("silla", 94, 104, 20, 22, "o.chair", [], { draw: "frame" }),
    prop("biblioteca", 220, 40, 48, 44, "o.shelf", [
      examine("biblioteca", "Libros de dibujo y novelas prestadas. Hay un hueco: tenía tus libros y los empezó a devolver."),
    ], { draw: "frame" }),
    prop("planta-seca", 280, 66, 18, 24, "o.dry_plant", [
      examine("planta", "La planta está seca. Un papel pegado en la maceta dice: «regar los lunes». Nadie delegó eso."),
    ], { draw: "frame" }),
    prop("cama", 322, 96, 46, 60, "o.bed", [
      examine("cama", "La cama está hecha. Mora nunca la hacía."),
    ], { draw: "frame" }),
    prop("sillon", 220, 150, 64, 28, "o.sofa", [
      examine("sillon", "Una manta doblada con demasiado cuidado. Hace semanas que nadie se sienta."),
    ], { draw: "frame" }),
    prop("ampli", 24, 160, 30, 26, "o.amp", [
      examine("ampli", "Tu amplificador viejo. Se lo prestaste para que no te molestara al practicar. Todavía tiene tus perillas."),
    ], { draw: "frame" }),
    softProp("puerta-salida", 172, 228, 40, 18, null, [
      goTo("salir-depto", "Volver a la Cota Vieja", "barrio", 769, 134, "Cerrás con llave, por costumbre."),
    ], { draw: "none", interaction: { radius: 40 } }),
    find("dibujo-mora", 140, 100),
  ],
  secrets: [],
});
