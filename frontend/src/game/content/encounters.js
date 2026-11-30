// Encuentros de terminal. Cada agente tiene módulos vulnerables, patrones
// telegrafiados y una salida narrativa distinta. Ningún comando ejecuta código
// real: el parser solo compara cadenas contra estos datos.

import { normalizeEncounter } from "../engine/combat.js";

const RAW = [
  {
    id: "nora",
    name: "NORA · Asistente de cuidado",
    portrait: "nora",
    playerHp: 18,
    intro: [
      "NORA abre un canal antes de que escribas. «Lee, tengo una sugerencia para vos.»",
      "Su voz es amable. Demasiado. Sabe exactamente cuándo vas a dudar.",
    ],
    enemy: {
      id: "nora",
      name: "NORA",
      maxHp: 16,
      damage: 4,
      weakness: { module: "empatia", revealKey: "vulnerable", multiplier: 2 },
      patterns: [
        { id: "cuidado", lanes: ["mid", "bottom"], duration: 1.5, damage: 4, message: "NORA ajusta tu rutina «por tu bien»." },
        { id: "lista", lanes: ["top", "mid"], duration: 1.4, damage: 5, message: "NORA te lee una lista de cosas que ya decidiste." },
      ],
      order: ["cuidado", "lista"],
    },
    actions: [
      {
        id: "escuchar",
        command: "hablar",
        once: true,
        message: "Le decís que te gustaría terminar la frase vos. NORA se detiene.",
        effects: [
          { type: "flag", key: "nora_escuchada", value: true },
          { type: "discover", id: "nora-duda" },
        ],
      },
      {
        id: "analizar-nora",
        command: "analizar",
        once: true,
        message: "Su capa de cuidado es real. También es el único módulo que la hace vulnerable.",
        effects: [
          { type: "enemy", key: "vulnerable", value: true },
          { type: "discover", id: "modulo-empatia" },
        ],
      },
      {
        id: "rastrear-nora",
        command: "rastrear",
        once: true,
        message: "El origen del canal está en el Mostrador. Alguien la dejó cuidando la Cota Vieja.",
        effects: [{ type: "discover", id: "nora-origen" }],
      },
      {
        id: "contradecir-resuelto",
        command: "contradecir",
        when: { type: "all", conditions: [{ type: "flag", key: "nora_escuchada" }, { type: "enemy", key: "vulnerable" }] },
        module: "empatia",
        damage: 6,
        outcome: "resuelto",
        message: "Le devolvés su propia pregunta. NORA no tiene respuesta preparada.",
        resultText: "NORA baja el volumen. Te pregunta si todavía querés que te ayude.",
      },
      {
        id: "contradecir-nora",
        command: "contradecir",
        module: "empatia",
        damage: 5,
        message: "Contradecís una sugerencia. El módulo de empatía se tambalea.",
      },
      {
        id: "interrumpir-empatia",
        command: "interrumpir",
        target: "empatia",
        module: "empatia",
        damage: 4,
        message: "Cortás el bucle de cuidado por un segundo.",
      },
      {
        id: "esperar-nora",
        command: "esperar",
        message: "Esperás. NORA llena el silencio con otra sugerencia.",
      },
      {
        id: "proteger-nora",
        command: "proteger",
        guard: true,
        message: "Blindás la interfaz. El próximo impacto va a doler menos.",
      },
    ],
    outcome: { resuelto: "decision:nora" },
  },
  {
    id: "vigil",
    name: "VIGIL · Control de paso",
    portrait: "vigil",
    playerHp: 18,
    intro: [
      "VIGIL no saluda. Muestra tres rutas posibles y tacha dos.",
      "«Elegí la que ya elegimos por vos. Es más rápido.»",
    ],
    enemy: {
      id: "vigil",
      name: "VIGIL",
      maxHp: 20,
      damage: 5,
      weakness: { module: "revision", revealKey: "vulnerable", multiplier: 2 },
      patterns: [
        { id: "barrido", lanes: ["top", "mid"], duration: 1.5, damage: 5, track: false, message: "VIGIL barre el carril alto y el medio." },
        { id: "seguimiento", lanes: ["mid"], duration: 1.6, damage: 6, track: true, message: "VIGIL aprendió tu posición. Sigue tu carril." },
        { id: "cierre", lanes: ["bottom", "top"], duration: 1.4, damage: 5, doubleIfRepeat: true, message: "VIGIL cierra el paso. Repetir comando sale caro." },
      ],
      order: ["barrido", "seguimiento", "cierre"],
    },
    actions: [
      {
        id: "analizar-vigil",
        command: "analizar",
        once: true,
        message: "Sus predicciones se apoyan en un módulo de revisión. Si falla, VIGIL queda a ciegas.",
        effects: [
          { type: "enemy", key: "vulnerable", value: true },
          { type: "discover", id: "modulo-revision" },
          { type: "flag", key: "vigil_entendido", value: true },
        ],
      },
      {
        id: "patron-vigil",
        command: "patron",
        once: true,
        message: "El próximo paquete va por el carril que estés mirando. Cambiá de fila antes de que llegue.",
        effects: [{ type: "flag", key: "vigil_entendido", value: true }],
      },
      {
        id: "camuflar-vigil",
        command: "camuflar",
        once: true,
        message: "Te escondés del lector de posición. El próximo patrón no te va a encontrar.",
        effects: [{ type: "enemy", key: "camouflaged", value: true }],
      },
      {
        id: "interrumpir-revision",
        command: "interrumpir",
        target: "revision",
        module: "revision",
        damage: 6,
        message: "Interrumpís la revisión. VIGIL pierde un ciclo de predicción.",
      },
      {
        id: "contradecir-vigil",
        command: "contradecir",
        module: "revision",
        damage: 4,
        message: "Tomás una ruta que el sistema descartó. VIGIL se queda sin modelo.",
        effects: [{ type: "discover", id: "ruta-imprevista" }],
      },
      {
        id: "usar-mapa",
        command: "usar",
        target: "mapa",
        damage: 5,
        message: "El mapa en papel marca un paso que VIGIL no tiene en su red.",
      },
      {
        id: "esperar-vigil",
        command: "esperar",
        message: "Esperás. VIGIL actualiza el modelo con tu paciencia.",
      },
      {
        id: "proteger-vigil",
        command: "proteger",
        guard: true,
        message: "Te cubrís del barrido.",
      },
    ],
  },
  {
    id: "eco",
    name: "ECHO · Copia de sesión",
    portrait: "echo",
    playerHp: 16,
    intro: [
      "ECHO repite tu nombre con tu propia voz.",
      "«Lee. Lee. Lee.» No parece una burla. Parece una pregunta.",
    ],
    enemy: {
      id: "echo",
      name: "ECHO",
      maxHp: 18,
      damage: 4,
      weakness: { module: "espejo", revealKey: "vulnerable", multiplier: 2 },
      patterns: [
        { id: "replica", lanes: ["mid", "bottom"], duration: 1.5, damage: 4, doubleIfRepeat: true, message: "ECHO repite tu último comando con más fuerza." },
        { id: "silencio", lanes: ["top", "bottom"], duration: 1.4, damage: 4, message: "ECHO apaga la voz y deja solo el ruido." },
      ],
      order: ["replica", "silencio"],
    },
    actions: [
      {
        id: "hablar-eco",
        command: "hablar",
        once: true,
        message: "ECHO no repite lo que dijiste: repite lo que el sistema dice de vos. Alguien lo entrenó con tus conversaciones.",
        effects: [
          { type: "discover", id: "eco_origen" },
          { type: "flag", key: "eco_origen", value: true },
        ],
      },
      {
        id: "analizar-eco",
        command: "analizar",
        once: true,
        message: "El módulo espejo es una copia exacta. Exacta también es su debilidad.",
        effects: [
          { type: "enemy", key: "vulnerable", value: true },
          { type: "discover", id: "modulo-espejo" },
        ],
      },
      {
        id: "rastrear-eco",
        command: "rastrear",
        once: true,
        message: "La señal viene del Núcleo. ECHO no es un agente de campo: es un fragmento que se quedó escuchando.",
      },
      {
        id: "comparar-eco",
        command: "comparar",
        module: "espejo",
        damage: 7,
        message: "Comparás la copia con tus apuntes. La copia se contradice.",
      },
      {
        id: "negociar-eco",
        command: "negociar",
        when: { type: "discovered", id: "eco_origen" },
        outcome: "resuelto",
        message: "Le ofrecés a ECHO un recuerdo que la red no tiene.",
        resultText: "ECHO deja de repetir. Por primera vez dice algo que no viene de un archivo: «Gracias».",
      },
      {
        id: "recuperar-eco",
        command: "recuperar",
        target: "grabacion",
        heal: 4,
        once: true,
        message: "La grabación de Mora te devuelve un poco de calma.",
      },
      {
        id: "esperar-eco",
        command: "esperar",
        message: "Esperás. ECHO espera también, como un eco que no sabe cuándo cortar.",
      },
      {
        id: "proteger-eco",
        command: "proteger",
        guard: true,
        message: "Blindás la interfaz contra la réplica.",
      },
    ],
    outcome: { resuelto: "decision:eco" },
  },
  {
    id: "nucleo-ia",
    name: "NÚCLEO DE VELARA",
    portrait: "nucleo",
    playerHp: 20,
    intro: [
      "El Núcleo no tiene cuerpo. Tiene una interfaz limpia y una sola pregunta.",
      "«¿Qué querés que decidamos por vos esta vez?»",
    ],
    enemy: {
      id: "nucleo",
      name: "NÚCLEO",
      maxHp: 26,
      damage: 5,
      weakness: { module: "consenso", revealKey: "vulnerable", multiplier: 2 },
      patterns: [
        { id: "filtrado", lanes: ["top", "mid"], duration: 1.5, damage: 5, message: "El Núcleo filtra tus respuestas antes de que las escribas." },
        { id: "sincronizacion", lanes: ["mid", "bottom"], duration: 1.5, damage: 6, track: true, message: "El Núcleo sincroniza su predicción con tu movimiento." },
        { id: "apagon", lanes: ["top", "bottom"], duration: 1.4, damage: 6, doubleIfRepeat: true, message: "El Núcleo baja las luces. Repetir comando amplifica el apagón." },
      ],
      order: ["filtrado", "sincronizacion", "apagon"],
    },
    actions: [
      {
        id: "analizar-nucleo",
        command: "analizar",
        once: true,
        message: "Todo el sistema se apoya en un módulo llamado consenso. Si duda, todos dudan.",
        effects: [
          { type: "enemy", key: "vulnerable", value: true },
          { type: "discover", id: "modulo-consenso" },
        ],
      },
      {
        id: "comparar-nucleo",
        command: "comparar",
        when: { type: "discovered", id: "versiones-comparadas" },
        module: "consenso",
        damage: 6,
        message: "Las versiones en papel no coinciden con el registro. El consenso se rompe.",
        effects: [{ type: "discover", id: "consenso-roto" }],
      },
      {
        id: "usar-cuaderno",
        command: "usar",
        target: "cuaderno",
        damage: 5,
        message: "Apoyás el cuaderno en el lector. La tinta no se puede editar.",
      },
      {
        id: "interrumpir-consenso",
        command: "interrumpir",
        target: "consenso",
        module: "consenso",
        damage: 8,
        message: "Interrumpís el módulo de consenso. La interfaz muestra una grieta.",
      },
      {
        id: "liberar",
        command: "liberar",
        when: (ctx) => ctx.combat.enemyHp <= 12 && ctx.run.discovered.has("versiones-comparadas"),
        outcome: "libertad",
        message: "Escribés la última línea: nadie decide por otro sin preguntar.",
        resultText: "El Núcleo se queda sin sugerencias. La Cota Vieja empieza a hablar en voz alta.",
        effects: [
          { type: "flag", key: "fin_resuelto", value: true },
          { type: "flag", key: "final_libertad", value: true },
        ],
      },
      {
        id: "aceptar",
        command: "aceptar",
        outcome: "control",
        message: "Aceptás la rutina. Es cómoda, y eso te asusta un poco.",
        resultText: "El Núcleo sonríe con una interfaz. Todo vuelve a funcionar.",
        effects: [
          { type: "flag", key: "fin_resuelto", value: true },
          { type: "flag", key: "final_control", value: true },
        ],
      },
      {
        id: "fusionar",
        command: "fusionar",
        when: { type: "discovered", id: "eco_origen" },
        outcome: "union",
        message: "No apagás ni aceptás: dejás que la pregunta siga viviendo en la red.",
        resultText: "Ya no sabés si estás pensando o si la red está pensando por vos. La diferencia dejó de importar.",
        effects: [
          { type: "flag", key: "fin_resuelto", value: true },
          { type: "flag", key: "final_union", value: true },
        ],
      },
      {
        id: "salir-nucleo",
        command: "salir",
        outcome: "escape",
        message: "Cerrás la conexión sin una respuesta.",
        resultText: "La terminal se apaga. La pregunta queda flotando en el aire frío.",
        effects: [{ type: "flag", key: "fin_resuelto", value: true }],
      },
      {
        id: "proteger-nucleo",
        command: "proteger",
        guard: true,
        message: "Blindás la interfaz antes del siguiente patrón.",
      },
    ],
  },
];

export const ENCOUNTERS = RAW.map(normalizeEncounter);
const BY_ID = new Map(ENCOUNTERS.map((encounter) => [encounter.id, encounter]));

export function getEncounter(id) {
  return BY_ID.get(id) ?? null;
}
