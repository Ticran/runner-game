// Escenario 2: mapa pequeno de prueba. Usa exactamente el mismo motor;
// solo cambian los datos y la configuracion visual.
import { defineScene } from "../scene.js";

const walls = [
  { id: "borde-n", x: 0, y: 0, w: 960, h: 40 },
  { id: "borde-s", x: 0, y: 600, w: 960, h: 40 },
  { id: "borde-o", x: 0, y: 0, w: 40, h: 640 },
  { id: "borde-e", x: 920, y: 0, w: 40, h: 640 },
  { id: "muro-oeste", x: 360, y: 40, w: 32, h: 220 },
  { id: "muro-este", x: 600, y: 380, w: 32, h: 220 },
  { id: "columna", x: 196, y: 300, w: 40, h: 40 },
];

const props = [
  {
    id: "lampara-oeste",
    type: "lamp",
    x: 180,
    y: 140,
    w: 20,
    h: 64,
    lit: true,
    interaction: { kind: "lamp", label: "Lámpara", message: "Lámpara apagada." },
  },
  {
    id: "lampara-este",
    type: "lamp",
    x: 760,
    y: 470,
    w: 20,
    h: 64,
    lit: true,
    interaction: { kind: "lamp", label: "Lámpara", message: "Lámpara apagada." },
  },
  {
    id: "caja-patio",
    type: "crate",
    x: 180,
    y: 430,
    w: 48,
    h: 48,
    solid: true,
    state: { abierta: false },
    interaction: {
      kind: "message",
      label: "Caja",
      message: "Una caja vacía.",
    },
    actions: [
      {
        id: "examinar",
        label: "Examinar",
        kind: "examine",
        descriptions: [
          { when: { abierta: true }, text: "La caja está abierta y vacía." },
          {
            when: { abierta: false },
            text: "Caja del patio con una etiqueta provisional de mudanza. Adentro no queda nada: solo el papel que nadie se animó a tirar y una tapa que todavía se abre con facilidad.",
          },
        ],
      },
      {
        id: "abrir",
        label: "Abrir",
        kind: "toggle",
        stateKey: "abierta",
        when: { abierta: false },
        messages: { true: "Levantas la tapa. No hay nada dentro." },
      },
      {
        id: "cerrar",
        label: "Cerrar",
        kind: "toggle",
        stateKey: "abierta",
        when: { abierta: true },
        messages: { false: "Cierras la caja." },
      },
    ],
  },
  {
    id: "pila-patio",
    type: "fountain",
    x: 720,
    y: 170,
    w: 72,
    h: 52,
    solid: true,
    interaction: {
      kind: "fountain",
      label: "Pila pequeña",
      message: "El agua está fría.",
    },
  },
  {
    id: "banco-patio",
    type: "bench",
    x: 420,
    y: 512,
    w: 96,
    h: 36,
    solid: true,
    interaction: { kind: "message", label: "Banco", message: "El banco está libre." },
  },
  {
    id: "piedra-patio",
    type: "rock",
    x: 520,
    y: 300,
    w: 30,
    h: 18,
    actions: [
      {
        id: "examinar",
        label: "Examinar",
        kind: "examine",
        description: "Piedra regular, con una veta mas clara en un lado.",
      },
    ],
  },
];

const npcs = [
  {
    id: "npc-vigilante",
    name: "Vigilante del patio",
    x: 110,
    y: 500,
    w: 16,
    h: 24,
    behavior: "static",
    facePlayer: true,
    appearance: { body: "#4f7189", accent: "#e2b56f", mark: "cruz" },
    interaction: { radius: 60 },
    dialogue: {
      variants: [
        {
          when: { type: "decision", id: "informe-tecnico", option: "detallado" },
          lines: [
            "El técnico ya me contó tu respuesta antes de que llegaras.",
            "Tu informe también llegó hasta este patio.",
          ],
        },
        {
          when: { type: "decision", id: "informe-tecnico", option: "breve" },
          lines: ["El técnico solo me pasó un aviso corto. Acá también se nota la diferencia."],
        },
        {
          when: { type: "flag", key: "puenteAbierto", value: true },
          lines: ["Tu informe abierto también llegó hasta el patio."],
        },
        {
          when: { type: "found", id: "pista-piedra" },
          lines: ["¿La piedra? Sí, tiene una veta clara. Es solo una marca más."],
        },
        {
          when: { type: "npc", entity: "npc-vigilante", key: "conversations", value: 0 },
          lines: ["Primera charla. Si volvés, puede que te responda otra cosa."],
        },
        {
          lines: ["Ya te conozco: volvés con la misma pregunta."],
        },
      ],
    },
  },
  {
    id: "npc-paseante",
    name: "Paseante del patio",
    x: 700,
    y: 560,
    w: 16,
    h: 24,
    behavior: "patrol",
    appearance: { body: "#8c627d", accent: "#a8d7c2", mark: "punto" },
    movement: {
      points: [{ x: 700, y: 560 }, { x: 860, y: 560 }],
      speed: 58,
      wait: 0.6,
      loop: true,
    },
    interaction: { radius: 56 },
    dialogue: {
      lines: ["Hago este trecho una y otra vez. No me importa si te detenés."],
    },
  },
];

export const courtyardScene = defineScene({
  id: "patio",
  name: "Patio de la Cota Vieja",
  world: { w: 960, h: 640 },
  spawn: { x: 480, y: 420 },
  sectors: [
    { x: 40, y: 40, w: 320, h: 560, color: "rgba(18, 28, 32, 0.20)" },
    { x: 392, y: 40, w: 528, h: 560, color: "rgba(24, 34, 39, 0.10)" },
    { x: 632, y: 400, w: 288, h: 200, color: "rgba(20, 30, 34, 0.14)" },
  ],
  paths: [
    { x: 304, y: 40, w: 64, h: 560 },
    { x: 40, y: 296, w: 880, h: 56 },
    { x: 632, y: 296, w: 288, h: 56 },
    { x: 720, y: 296, w: 56, h: 220 },
  ],
  decor: [
    { type: "rug", x: 150, y: 540, w: 96, h: 46 },
    { type: "puddle", x: 700, y: 290, rx: 22, ry: 8 },
    { type: "rubble", x: 470, y: 180, w: 40, h: 18 },
  ],
  walls,
  props,
  entities: [
    { id: "brillo-fuente", type: "sigil", x: 730, y: 186, w: 48, h: 12, hidden: true },
    { id: "marca-vigilante", type: "sigil", x: 90, y: 470, w: 40, h: 12, hidden: true },
  ],
  secrets: [
    {
      id: "pista-piedra",
      name: "Veta de la piedra",
      trigger: { type: "action", entity: "piedra-patio", action: "examinar" },
      message: "La veta clara de la piedra parece seguir el borde de la pila.",
    },
    {
      id: "brillo-patio",
      name: "Brillo junto a la pila",
      require: { type: "found", id: "pista-piedra" },
      trigger: { type: "proximity", area: { x: 700, y: 150, w: 120, h: 100 } },
      message: "La pista lleva hasta una marca apenas visible junto a la pila.",
      reveal: ["brillo-fuente"],
    },
    {
      id: "charla-vigilante",
      name: "Registro de charla",
      trigger: { type: "action", entity: "npc-vigilante", action: "hablar" },
      message: "El vigilante anota la conversación y aparece una marca cerca de él.",
      reveal: ["marca-vigilante"],
    },
  ],
  npcs,
  visual: {
    ambient: 0.55,
    lampRadius: 132,
    lampStrength: 0.9,
    playerLightRadius: 112,
    dust: 22,
    palette: {
      floor: "#26343a",
      floorAlt: "#2b3940",
      grout: "#212d33",
      path: "#41484a",
      pathAlt: "#394146",
      pathGrout: "#30383d",
      stoneTop: "#6b7678",
      stoneBody: "#414d52",
      stoneDark: "#243034",
      mortar: "#2b373c",
      lamp: "#ffc978",
      water: "#365c5c",
      waterLight: "#80a8a0",
      cloth: "#437c76",
      clothDark: "#27534f",
      scarf: "#b8745a",
    },
  },
});
