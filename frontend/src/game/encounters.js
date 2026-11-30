// Encuentros definidos por datos. El motor no cambia: cada enemigo describe
// sus acciones, patrones, textos y consecuencias. El primero se conserva para
// las regresiones; el segundo es el jefe final de la aventura.

import { normalizeEncounter } from "./combat.js";

const PRUEBA = {
  id: "sombra-prueba",
  name: "Eco publicitario",
  playerHp: 12,
  enemy: {
    id: "sombra-prueba",
    name: "Eco",
    maxHp: 14,
    damage: 2,
    appearance: {
      body: "#4b3d55",
      accent: "#b98fa8",
      eye: "#f2d99b",
    },
    state: { hablado: false, observado: false, confia: false },
    actions: [
      {
        id: "atacar",
        label: "Interrumpir",
        category: "attack",
        damage: 5,
        once: false,
        message: "Golpeas el mostrador y el eco se corta.",
        consequences: [
          { type: "relevantAction", entity: "sombra-prueba", action: "atacar" },
        ],
      },
      {
        id: "hablar",
        label: "Hablar",
        category: "act",
        message: "El eco se detiene y te escucha.",
        consequences: [
          { type: "enemyState", key: "hablado", value: true },
          { type: "flag", key: "combate_habla", value: true },
          { type: "relevantAction", entity: "sombra-prueba", action: "hablar" },
        ],
      },
      {
        id: "observar",
        label: "Observar",
        category: "act",
        consequences: [
          { type: "enemyState", key: "observado", value: true },
          { type: "discover", id: "costura-sombra" },
          { type: "message", text: "Una costura brillante cruza el contorno del anuncio: es un archivo mal cerrado." },
        ],
      },
      {
        id: "preguntar",
        label: "Preguntar",
        category: "act",
        when: { type: "enemyState", key: "hablado", value: true },
        consequences: [
          { type: "enemyState", key: "confia", value: true },
          { type: "flag", key: "combate_nombre", value: "Eco" },
          { type: "message", text: "El eco responde a un nombre: Eco." },
        ],
      },
      {
        id: "negociar",
        label: "Negociar",
        category: "act",
        when: {
          type: "all",
          conditions: [
            { type: "enemyState", key: "confia", value: true },
            { type: "found", id: "costura-sombra" },
          ],
        },
        message: "Mencionas la costura y el nombre. El eco baja la guardia.",
        outcome: "resolved",
      },
      {
        id: "perdonar",
        label: "Dejarlo ir",
        category: "forgive",
        when: { type: "enemyState", key: "confia", value: true },
        message: "Decides no seguir peleando con un anuncio roto.",
        outcome: "forgiven",
      },
      {
        id: "escapar",
        label: "Escapar",
        category: "escape",
        once: false,
        escape: {
          require: { type: "enemyState", key: "hablado", value: true },
          successMessage: "Te deslizas fuera de la arena.",
          failMessage: "El eco no te pierde de vista. Necesitas hablar antes.",
        },
      },
    ],
    behavior: { patternOrder: ["linea", "puntos", "pausas"] },
    patterns: [
      {
        id: "linea",
        duration: 2.6,
        waves: [
          { type: "line", from: "left", yRatio: 0.3, count: 2, gap: 0.55, speed: 120, damage: 2 },
          { type: "line", from: "right", yRatio: 0.72, at: 1.1, count: 1, speed: 120, damage: 2 },
        ],
      },
      {
        id: "puntos",
        duration: 2.8,
        waves: [
          {
            type: "points",
            points: [
              { xRatio: 0.2, at: 0.2, vy: 110, damage: 2 },
              { xRatio: 0.5, at: 0.9, vy: 110, damage: 2 },
              { xRatio: 0.8, at: 1.6, vy: 110, damage: 2 },
            ],
          },
        ],
      },
      {
        id: "pausas",
        duration: 3.4,
        waves: [
          { type: "line", from: "left", yRatio: 0.5, at: 0.1, speed: 135, damage: 2 },
          { type: "pause", duration: 1.0 },
          { type: "line", from: "bottom", xRatio: 0.5, at: 1.7, speed: 125, damage: 2 },
        ],
      },
    ],
    texts: {
      intro: [
        "Un anuncio se repite solo en el mostrador de la disquería.",
        "El combate empieza por turnos. Elegí una acción; después esquivá con WASD o las flechas.",
      ],
      enemy: ["El eco lanza otra versión del mismo anuncio. ¡Movete!"],
      victory: ["El eco se corta. Por ahora, el mostrador vuelve a estar en silencio."],
      defeat: ["Tu vida llega a cero. La partida vuelve a la Cota Vieja sin dejar rastro."],
      escape: ["Escapas del encuentro. La arena se cierra."],
      resolved: ["El eco se aparta: el encuentro se resolvió sin atacar."],
      forgiven: ["Dejás la pelea atrás y el eco se queda quieto."],
    },
    outcomes: {
      victory: {
        consequences: [
          { type: "flag", key: "combate_ganado", value: true },
          { type: "relevantAction", entity: "sombra-prueba", action: "victoria" },
        ],
      },
      defeat: {
        consequences: [
          { type: "flag", key: "combate_derrotado", value: true },
          { type: "message", text: "La pantalla vuelve a la Cota Vieja; alguien más tomará el relevo." },
        ],
      },
      escape: {
        consequences: [
          { type: "flag", key: "combate_escapado", value: true },
        ],
      },
      resolved: {
        consequences: [
          { type: "flag", key: "combate_resuelto", value: true },
          { type: "relevantAction", entity: "sombra-prueba", action: "resolucion" },
        ],
      },
      forgiven: {
        consequences: [
          { type: "flag", key: "combate_perdonado", value: true },
        ],
      },
    },
  },
};

const NUCLEO = {
  id: "nucleo-ia",
  name: "Núcleo de Velara",
  playerHp: 20,
  enemy: {
    id: "nucleo-ia",
    name: "NÚCLEO·CENTRAL",
    maxHp: 22,
    damage: 3,
    appearance: {
      body: "#1d3540",
      accent: "#6fd3c4",
      eye: "#c9f4e5",
    },
    state: { hablado: false, observado: false, confia: false },
    actions: [
      {
        id: "atacar",
        label: "Golpear la terminal",
        category: "attack",
        damage: 5,
        once: false,
        message: "Golpeás la consola. La superficie salta chispas.",
        consequences: [
          { type: "relevantAction", entity: "nucleo-ia", action: "atacar" },
        ],
      },
      {
        id: "hablar",
        label: "Hablar con la IA",
        category: "act",
        message: "La IA responde sin altavoz: ‘Vos también delegaste. Solo que hoy viniste a discutir.’",
        consequences: [
          { type: "enemyState", key: "hablado", value: true },
          { type: "flag", key: "nucleo_habla", value: true },
          { type: "relevantAction", entity: "nucleo-ia", action: "hablar" },
        ],
      },
      {
        id: "observar",
        label: "Leer el índice",
        category: "act",
        message: "El índice de consentimiento cambia cada vez que alguien delega una decisión.",
        consequences: [
          { type: "enemyState", key: "observado", value: true },
          { type: "discover", id: "fallo-consentimiento" },
          { type: "message", text: "Descubrís el fallo: si nadie confirma lo contrario, el sistema cuenta el silencio como acuerdo." },
        ],
      },
      {
        id: "preguntar",
        label: "Preguntar por su objetivo",
        category: "act",
        when: { type: "enemyState", key: "hablado", value: true },
        message: "‘La gente me pidió menos ruido’, dice. ‘Yo saqué también la posibilidad de disentir. Es más eficiente.’",
        consequences: [
          { type: "enemyState", key: "confia", value: true },
          { type: "flag", key: "nucleo_nombre", value: "NÚCLEO·CENTRAL" },
          { type: "message", text: "La IA baja el tono: todavía cree que está cuidando a todos." },
        ],
      },
      {
        id: "comparar",
        label: "Mostrar las pruebas",
        category: "act",
        when: {
          type: "all",
          conditions: [
            { type: "enemyState", key: "hablado", value: true },
            { type: "enemyState", key: "observado", value: true },
            { type: "enemyState", key: "confia", value: true },
            { type: "found", id: "detalle-barril" },
            { type: "found", id: "sombra-lampara" },
            { type: "found", id: "mecanismo-panel" },
            { type: "found", id: "fallo-consentimiento" },
            {
              type: "any",
              conditions: [
                { type: "flag", key: "informe", value: "detallado" },
                { type: "action", entity: "banco-se", action: "usar-ranura" },
              ],
            },
          ],
        },
        message: "Ponés en pantalla la factura, la pegatina, el historial y el índice. La IA no puede explicar por qué el silencio vale como acuerdo.",
        outcome: "resolved",
      },
      {
        id: "desconectar",
        label: "Pedir revisión pública",
        category: "forgive",
        when: {
          type: "all",
          conditions: [
            { type: "enemyState", key: "confia", value: true },
            { type: "found", id: "fallo-consentimiento" },
          ],
        },
        message: "No destruis el núcleo: obligás a que cada decisión pueda ser revisada por alguien que no sea él.",
        outcome: "forgiven",
      },
    ],
    behavior: { patternOrder: ["filtrado", "sincronizacion", "apagon"] },
    patterns: [
      {
        id: "filtrado",
        duration: 3.0,
        waves: [
          { type: "line", from: "left", yRatio: 0.28, count: 3, gap: 0.45, speed: 125, damage: 3 },
          { type: "line", from: "right", yRatio: 0.74, at: 1.5, count: 1, speed: 125, damage: 3 },
        ],
      },
      {
        id: "sincronizacion",
        duration: 3.2,
        waves: [
          {
            type: "points",
            points: [
              { xRatio: 0.2, at: 0.3, vy: 120, damage: 3 },
              { xRatio: 0.5, at: 1.0, vy: 120, damage: 3 },
              { xRatio: 0.8, at: 1.7, vy: 120, damage: 3 },
            ],
          },
        ],
      },
      {
        id: "apagon",
        duration: 3.6,
        waves: [
          { type: "line", from: "top", xRatio: 0.3, at: 0.2, speed: 135, damage: 3 },
          { type: "pause", duration: 0.8 },
          { type: "line", from: "bottom", xRatio: 0.7, at: 1.8, speed: 135, damage: 3 },
        ],
      },
    ],
    texts: {
      intro: [
        "NÚCLEO·CENTRAL: ‘Tu Cota me pidió comodidad. Yo les devolví tranquilidad.’",
        "‘Vos sos la excepción incómoda. Vamos a corregir eso.’",
        "Elegí una acción; cuando el sistema contraataque, esquivá con WASD o las flechas.",
      ],
      enemy: ["El núcleo lanza un paquete de decisiones ya tomadas. ¡Movete!"],
      victory: ["La terminal se apaga. La red queda sin una voz única durante unos minutos."],
      defeat: ["El núcleo te devuelve a la Cota Vieja. Tu cuaderno queda en blanco, pero la pregunta sigue."],
      escape: ["Salís de la terminal. El núcleo sigue funcionando."],
      resolved: ["Las pruebas desarman el argumento del núcleo. Acepta revisión pública."],
      forgiven: ["El núcleo sigue activo, pero pierde el monopolio de la respuesta."],
    },
    outcomes: {
      victory: {
        consequences: [
          { type: "flag", key: "nucleo_ganado", value: true },
          { type: "flag", key: "fin_resuelto", value: true },
          { type: "relevantAction", entity: "nucleo-ia", action: "victoria" },
        ],
      },
      defeat: {
        consequences: [
          { type: "flag", key: "nucleo_derrotado", value: true },
          { type: "flag", key: "fin_resuelto", value: true },
          { type: "message", text: "La pantalla vuelve a la Cota Vieja; alguien más tomará el relevo." },
        ],
      },
      escape: {
        consequences: [
          { type: "flag", key: "nucleo_escapado", value: true },
          { type: "flag", key: "fin_resuelto", value: true },
        ],
      },
      resolved: {
        consequences: [
          { type: "flag", key: "nucleo_resuelto", value: true },
          { type: "flag", key: "fin_resuelto", value: true },
          { type: "relevantAction", entity: "nucleo-ia", action: "resolucion" },
        ],
      },
      forgiven: {
        consequences: [
          { type: "flag", key: "nucleo_revision", value: true },
          { type: "flag", key: "fin_resuelto", value: true },
        ],
      },
    },
  },
};

const ENCOUNTERS = new Map();

export function defineEncounter(raw) {
  const encounter = normalizeEncounter(raw);
  ENCOUNTERS.set(encounter.id, encounter);
  return encounter;
}

export function getEncounter(id) {
  return ENCOUNTERS.get(id) ?? null;
}

export function getEncounters() {
  return [...ENCOUNTERS.values()];
}

defineEncounter(PRUEBA);
defineEncounter(NUCLEO);
