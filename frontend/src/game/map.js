// Escenario único de la aventura: una cota reconocible que se vuelve más
// frío y vigilado a medida que avanza la investigación. La geometría y los IDs
// se conservan para no romper el motor ni las regresiones; cambia el contenido.
import { defineScene } from "./scene.js";

export const WALLS = [
  // Limites del mapa
  { id: "borde-n", x: 0, y: 0, w: 1440, h: 48 },
  { id: "borde-s", x: 0, y: 912, w: 1440, h: 48 },
  { id: "borde-o", x: 0, y: 0, w: 48, h: 960 },
  { id: "borde-e", x: 1392, y: 0, w: 48, h: 960 },

  // Divisiones entre casa, calle, plaza, disquería y servicios
  { id: "muro-no", x: 520, y: 48, w: 32, h: 232 },
  { id: "muro-so", x: 48, y: 520, w: 300, h: 32 },
  { id: "muro-ne", x: 880, y: 48, w: 32, h: 196 },
  { id: "muro-se", x: 1040, y: 520, w: 352, h: 32 },
  { id: "muro-sur-o", x: 520, y: 720, w: 32, h: 192 },
  { id: "muro-sur-e", x: 880, y: 700, w: 32, h: 212 },

  // Pasillo de la cuadra y mesa central de la disquería
  { id: "pasillo-izq", x: 600, y: 360, w: 32, h: 192 },
  { id: "pasillo-der", x: 704, y: 360, w: 32, h: 192 },
  { id: "bloque-central", x: 640, y: 640, w: 160, h: 32 },

  // Columnas de la plaza comercial
  { id: "columna-1", x: 1112, y: 276, w: 44, h: 44 },
  { id: "columna-2", x: 1252, y: 276, w: 44, h: 44 },
];

export const PROPS = [
  // Casa del protagonista: lectura, discos y una factura que nadie explicó.
  {
    id: "cajas-nw",
    type: "crate",
    x: 140,
    y: 160,
    w: 48,
    h: 48,
    solid: true,
    state: { abierta: false },
    interaction: {
      kind: "message",
      label: "Estantería",
      message: "Libros y discos apilados. Tu agente elige casi todo por vos.",
    },
    actions: [
      {
        id: "examinar",
        label: "Examinar",
        kind: "examine",
        descriptions: [
          {
            when: { abierta: true },
            text: "La tapa está levantada. Hay un libro de ensayo subrayado y una remera gastada de una banda que ya no suena en ninguna lista automática.",
          },
          {
            when: { abierta: false },
            text: "Tu estantería provisional: novela negra, apuntes de la facultad y discos que compraste antes de que el algoritmo decidiera por vos. La tapa está cerrada; debajo asoma un papel de factura.",
          },
        ],
      },
      {
        id: "abrir",
        label: "Abrir",
        kind: "toggle",
        stateKey: "abierta",
        when: { abierta: false },
        messages: { true: "Levantas la tapa. La factura queda a la vista, con un cargo que no reconocés." },
      },
      {
        id: "cerrar",
        label: "Cerrar",
        kind: "toggle",
        stateKey: "abierta",
        when: { abierta: true },
        messages: { false: "Cerrás la estantería. La factura sigue guardada en tu cabeza." },
      },
    ],
  },
  { id: "caja-nw-2", type: "crate", x: 188, y: 160, w: 48, h: 48, solid: true },
  { id: "caja-nw-3", type: "crate", x: 140, y: 208, w: 48, h: 48, solid: true },
  {
    id: "barril-nw",
    type: "barrel",
    x: 356,
    y: 268,
    w: 42,
    h: 48,
    solid: true,
    actions: [
      {
        id: "examinar",
        label: "Examinar contenedor",
        kind: "examine",
        descriptions: [
          {
            text: "El barril de residuos está lleno de papeles de la casa. Entre recibos aparece una factura duplicada: el agente pagó por un servicio que nadie pidió.",
          },
        ],
      },
    ],
  },
  {
    id: "lampara-nw",
    type: "lamp",
    x: 292,
    y: 132,
    w: 20,
    h: 64,
    solid: false,
    lit: true,
    interaction: {
      id: "alternar",
      kind: "lamp",
      label: "Lámpara de la cuadra",
      messages: {
        false: "Lámpara apagada. En el poste aparece una pegatina de vigilancia con tu número de cliente.",
        true: "Lámpara encendida. La pegatina vuelve a quedar a oscuras.",
      },
    },
  },
  {
    id: "lampara-centro",
    type: "lamp",
    x: 884,
    y: 596,
    w: 20,
    h: 64,
    solid: false,
    lit: true,
    interaction: {
      kind: "lamp",
      label: "Lámpara de servicios",
      messages: {
        false: "Lámpara apagada. La fila de terminales sigue iluminada igual.",
        true: "Lámpara encendida.",
      },
    },
  },

  // Plaza y publicidad cotidiana.
  {
    id: "fuente-ne",
    type: "fountain",
    x: 1136,
    y: 372,
    w: 96,
    h: 64,
    solid: true,
    interaction: {
      kind: "fountain",
      label: "Fuente y pantalla",
      message: "La fuente sigue con su ruido de siempre. La pantalla de arriba repite: ‘Tu agente ya ordenó tu día. No necesitas preguntar.’",
    },
  },
  { id: "piedra-ne-1", type: "rock", x: 1000, y: 424, w: 38, h: 22, solid: false },
  { id: "piedra-ne-2", type: "rock", x: 1332, y: 208, w: 30, h: 18, solid: false },

  // Disquería de la Cota: último lugar donde alguien elige discos a mano.
  {
    id: "banco-so",
    type: "workbench",
    x: 160,
    y: 764,
    w: 128,
    h: 48,
    solid: true,
    actions: [
      {
        id: "examinar",
        label: "Mirar la mesa",
        kind: "message",
        message: "Mostradores de la disquería. Hay tapa de Black Sabbath, un cartel de Hermética y una libreta con nombres anotados a mano. Uno dice: ‘No delegues la escucha.’",
      },
      {
        id: "sombra",
        label: "Escuchar el eco",
        kind: "encounter",
        encounter: "sombra-prueba",
        message: "Un eco publicitario se queda trabado en el mostrador y bloquea la salida.",
      },
      {
        id: "nucleo",
        label: "Abrir el acceso al núcleo",
        kind: "encounter",
        encounter: "nucleo-ia",
        message: "Junás las pistas en la libreta. El cajón de la disquería se abre: hay una terminal que nadie te recomendó usar.",
        when: {
          type: "all",
          conditions: [
            { type: "found", id: "detalle-barril" },
            { type: "found", id: "sombra-lampara" },
            { type: "found", id: "mecanismo-panel" },
            {
              type: "any",
              conditions: [
                { type: "flag", key: "informe", value: "detallado" },
                { type: "action", entity: "banco-se", action: "usar-ranura" },
              ],
            },
            { type: "found", id: "charla-tecnico" },
          ],
        },
      },
    ],
  },
  { id: "barril-so", type: "barrel", x: 352, y: 820, w: 42, h: 48, solid: true },
  { id: "caja-so", type: "crate", x: 420, y: 820, w: 48, h: 48, solid: true },

  // Sector de servicios automatizados y acceso final.
  {
    id: "panel-se",
    type: "board",
    x: 1008,
    y: 744,
    w: 64,
    h: 56,
    solid: true,
    state: { activo: false },
    interaction: {
      kind: "message",
      label: "Panel de servicios",
      message: "Un panel de trámites. Todo se resuelve en tres toques; nadie pregunta por qué.",
    },
    actions: [
      {
        id: "examinar",
        label: "Examinar",
        kind: "examine",
        descriptions: [
          {
            when: { activo: true },
            text: "La pantalla dice ‘CONSENTIMIENTO ACTUALIZADO’. Debajo, una marca luminosa en letra mínima: ‘La negativa también se registra como aceptación’.",
          },
          {
            when: { activo: false },
            text: "Panel de servicios vecinales. Hay una ranura apenas visible entre dos tablas. La publicidad promete ‘una vida sin decidir’.",
          },
        ],
      },
      {
        id: "activar",
        label: "Activar",
        kind: "toggle",
        stateKey: "activo",
        when: { activo: false },
        messages: { true: "La pantalla se enciende: ‘Tu índice de confianza mejoró gracias a tu última compra’." },
      },
      {
        id: "desactivar",
        label: "Desactivar",
        kind: "toggle",
        stateKey: "activo",
        when: { activo: true },
        messages: { false: "Apagás la pantalla. El zumbido del sistema queda de fondo." },
      },
      {
        id: "presionar",
        label: "Presionar ranura",
        kind: "message",
        when: { type: "found", id: "pista-panel" },
        message: "La ranura cede sin ruido. Aparece un historial de decisiones que vos nunca tomaste.",
      },
      {
        id: "cierre",
        label: "Leer el balance",
        kind: "examine",
        when: {
          type: "any",
          conditions: [
            { type: "flag", key: "fin_resuelto", value: true },
            { type: "flag", key: "combate_ganado", value: true },
            { type: "flag", key: "combate_derrotado", value: true },
            { type: "flag", key: "combate_escapado", value: true },
            { type: "flag", key: "combate_resuelto", value: true },
            { type: "flag", key: "combate_perdonado", value: true },
          ],
        },
        descriptions: [
          {
            when: {
              type: "all",
              conditions: [
                { type: "flag", key: "fin_resuelto", value: true },
                { type: "any", conditions: [
                  { type: "flag", key: "nucleo_resuelto", value: true },
                  { type: "flag", key: "nucleo_revision", value: true },
                ] },
              ],
            },
            text: "CIERRA · El núcleo ya no decide por todos. El panel muestra dos fuentes para cada trámite y una casilla nueva: ‘No estoy de acuerdo’. No es mucho, pero vuelve a ser una pregunta.",
          },
          {
            when: {
              type: "all",
              conditions: [
                { type: "flag", key: "fin_resuelto", value: true },
                { type: "any", conditions: [
                  { type: "flag", key: "nucleo_derrotado", value: true },
                  { type: "flag", key: "nucleo_escapado", value: true },
                ] },
              ],
            },
            text: "CIERRA · El panel sigue ofreciendo una sola respuesta. Por ahora nadie la revisó; la pregunta sigue en manos de la Cota Vieja.",
          },
          {
            when: {
              type: "all",
              conditions: [
                { type: "flag", key: "fin_resuelto", value: true },
                { type: "flag", key: "nucleo_ganado", value: true },
              ],
            },
            text: "CIERRA · La voz única se apagó por unos minutos. La Cota Vieja volvió a escucharse y el panel sigue esperando una revisión.",
          },
          {
            when: {
              type: "all",
              conditions: [
                { type: "found", id: "detalle-barril" },
                { type: "decision", id: "informe-tecnico", option: "detallado" },
                { type: "flag", key: "combate_resuelto", value: true },
              ],
            },
            text: "CIERRA · El barril guardaba la factura, el anuncio repitió su nombre, el técnico lo escribió y el sistema no supo explicarlo. El panel confirma tres marcas: miraste, escuchaste y elegiste no golpear.",
          },
          {
            when: {
              type: "all",
              conditions: [
                { type: "decision", id: "informe-tecnico", option: "detallado" },
                { type: "flag", key: "combate_ganado", value: true },
              ],
            },
            text: "CIERRA · El informe detallado sigue en la libreta del técnico. El eco del mostrador quedó cortado; el panel, en cambio, sigue sin explicar la costura del anuncio.",
          },
          {
            when: {
              type: "all",
              conditions: [
                { type: "flag", key: "informe", value: "breve" },
                { type: "any", conditions: [
                  { type: "flag", key: "combate_escapado", value: true },
                  { type: "flag", key: "combate_perdonado", value: true },
                ] },
              ],
            },
            text: "CIERRA · Resumiste el informe y saliste del encuentro sin explicaciones. El panel solo guarda una línea: volviste, pero todavía no sabés qué buscabas.",
          },
          {
            when: { type: "flag", key: "combate_derrotado", value: true },
            text: "CIERRA · El sistema te devolvió a la Cota Vieja sin archivar nada. La derrota también queda registrada: la experiencia sigue, aunque esta vez no ganaste.",
          },
          {
            text: "CIERRA · El panel reúne lo que hiciste: los descubrimientos, la decisión del técnico y el resultado del encuentro. Lo que viste y lo que escribiste quedó registrado acá.",
          },
        ],
      },
    ],
  },
  {
    id: "banco-se",
    type: "bench",
    x: 1252,
    y: 812,
    w: 104,
    h: 40,
    solid: true,
    screen: true,
    interaction: {
      kind: "message",
      label: "Terminal de expedientes",
      message: "Una terminal de atención. Te ofrece resolver todo con un solo toque.",
    },
    actions: [
      {
        id: "consultar",
        label: "Consultar expediente",
        kind: "message",
        when: { type: "not", condition: { type: "decision", id: "panel-confianza" } },
        message: "La terminal tiene una ranura que parece esperar una respuesta.",
        decision: "panel-confianza",
      },
      {
        id: "reconsiderar",
        label: "Revisar el expediente otra vez",
        kind: "message",
        when: {
          type: "all",
          conditions: [
            { type: "decision", id: "panel-confianza", option: "dejar" },
            { type: "locked", entity: "banco-se", action: "usar-ranura" },
          ],
        },
        message: "Volvés a la terminal. La ranura sigue cerrada: podés abrir tu propio expediente o dejarlo estar.",
        decision: "panel-confianza",
      },
      {
        id: "usar-ranura",
        label: "Leer copia del expediente",
        kind: "message",
        message: "Tu expediente dice que delegaste la lectura de tus propias decisiones. Más abajo aparece una dirección: NÚCLEO·CENTRAL, bajo la disquería. La línea siguiente está ilegible: la tinta corrida no deja leer el objetivo.",
      },
    ],
  },
];

// Las zonas solo cambian el color del suelo; no definen narrativa.
export const SECTORS = [
  { x: 48, y: 48, w: 472, h: 472, color: "rgba(120, 145, 148, 0.06)" },
  { x: 552, y: 48, w: 328, h: 472, color: "rgba(70, 105, 118, 0.08)" },
  { x: 912, y: 48, w: 480, h: 472, color: "rgba(130, 150, 150, 0.05)" },
  { x: 48, y: 552, w: 472, h: 360, color: "rgba(95, 80, 65, 0.10)" },
  { x: 552, y: 552, w: 328, h: 360, color: "rgba(55, 75, 82, 0.10)" },
  { x: 912, y: 552, w: 480, h: 360, color: "rgba(20, 40, 48, 0.20)" },
];

export const PATHS = [
  { x: 456, y: 520, w: 512, h: 64 },
  { x: 680, y: 48, w: 64, h: 512 },
  { x: 904, y: 280, w: 64, h: 296 },
  { x: 96, y: 164, w: 416, h: 56 },
  { x: 1000, y: 372, w: 344, h: 56 },
  { x: 880, y: 616, w: 512, h: 56 },
  { x: 240, y: 552, w: 56, h: 264 },
];

// Decoracion: señales de desgaste y del sector tecnico final.
export const DECOR = [
  { type: "rug", x: 1092, y: 716, w: 132, h: 68 },
  { type: "cable", x: 1076, y: 742, w: 170, h: 34 },
  { type: "rug", x: 204, y: 636, w: 92, h: 48 },
  { type: "cable", x: 1260, y: 846, w: 96, h: 20 },
  { type: "puddle", x: 476, y: 402, rx: 30, ry: 11 },
  { type: "puddle", x: 1016, y: 640, rx: 24, ry: 9 },
  { type: "puddle", x: 1300, y: 470, rx: 20, ry: 8 },
  { type: "rubble", x: 1336, y: 628, w: 34, h: 18 },
  { type: "rubble", x: 960, y: 676, w: 28, h: 14 },
];

// Pistas que Mora considera dignas de un informe. Hablar con ella no cuenta:
// tiene que haber algo concreto que el jugador haya mirado primero.
const PISTA_PARA_MORA = {
  type: "any",
  conditions: [
    "detalle-barril", "sombra-lampara", "pista-panel",
    "mecanismo-panel", "detalle-alfombra",
  ].map((id) => ({ type: "found", id })),
};

const SIN_INFORME = {
  type: "not",
  condition: { type: "decision", id: "informe-tecnico" },
};

// Tres personas, cada una con una funcion distinta en la historia.
const NPCS = [
  {
    id: "npc-guarda",
    name: "Néstor, el vecino",
    x: 300,
    y: 420,
    w: 16,
    h: 24,
    behavior: "static",
    facePlayer: true,
    appearance: { body: "#6b7b70", accent: "#d3bc79", mark: "barra" },
    interaction: { radius: 64 },
    dialogue: {
      variants: [
        {
          when: { type: "found", id: "detalle-barril" },
          lines: [
            "¿Ya miraste el barril? Yo tampoco sabía lo que pagaba. Quizás empiece a leer mis facturas yo mismo.",
            "Mi agente dice que es comodidad. Vos decís que es una factura duplicada. Prefiero creerte esta vez.",
          ],
        },
        {
          when: { type: "npc", entity: "npc-guarda", key: "conversations", value: 0 },
          lines: [
            "Hola. Néstor, del 3°. Mi agente me avisó que hoy llueve, que coma algo y a qué hora debo sentirme cansado.",
            "Cómodo, sí. Aunque hace meses que no elijo una canción yo mismo.",
          ],
        },
        {
          lines: [
            "Otra vez por acá. Sigo sin entender cómo alguien puede querer elegir sus propias canciones.",
            "Mi agente me avisa hasta cuándo debo sentirme conforme. Si algo te llama la atención, miralo vos: yo todavía no me animo.",
          ],
        },
      ],
    },
  },
  {
    id: "npc-mensajero",
    name: "Ramiro, repartidor de apps",
    x: 980,
    y: 120,
    w: 16,
    h: 24,
    behavior: "patrol",
    appearance: { body: "#6f718c", accent: "#dfa07c", mark: "diamante" },
    movement: {
      points: [{ x: 980, y: 120 }, { x: 1320, y: 120 }],
      speed: 70,
      wait: 1.1,
      loop: true,
    },
    interaction: { radius: 56 },
    dialogue: {
      variants: [
        {
          when: { type: "found", id: "detalle-barril" },
          lines: [
            "El sistema me bajó la tarifa otra vez. Dice que es ‘ajuste automático’. Nadie me preguntó cuánto necesito.",
            "Vos venís de mirar facturas. Mirá también la mía: mismo porcentaje para todos, menos para los que pueden pagar más.",
          ],
        },
        {
          lines: [
            "Hoy me asignaron catorce entregas. Mi agente me dice que es eficiente; yo digo que no comí desde las once.",
            "El puntaje baja solo. La explicación siempre llega después de que te quedás sin trabajo.",
          ],
        },
      ],
    },
  },
  {
    id: "npc-tecnico",
    name: "Mora, técnica de servicios",
    x: 968,
    y: 836,
    w: 16,
    h: 24,
    behavior: "static",
    facePlayer: true,
    appearance: { body: "#8d6a54", accent: "#9fd0c2", mark: "cruz" },
    interaction: { radius: 60 },
    dialogue: {
      variants: [
        {
          when: { type: "flag", key: "informe", value: "detallado" },
          lines: [
            "Ya registré nuestra charla y pasé el informe. La entrada está en la libreta de la disquería, al suroeste; si falta algo, la libreta te lo va a decir.",
            "No es una puerta. Es una terminal que nadie te recomienda. Elegí vos qué hacer con ella.",
          ],
        },
        {
          when: { type: "decision", id: "informe-tecnico", option: "breve" },
          lines: [
            "Ya guardé el resumen en la libreta. Gracias por volver, aunque haya sido poco.",
            "Si aparece algo concreto, miralo vos: el sistema solo registra lo que se le cuenta, pero no todo lo que ve.",
          ],
        },
        {
          when: { type: "decision", id: "informe-tecnico", option: "callar" },
          lines: [
            "No escribí nada: respeté tu silencio, aunque el terminal ya lo haya anotado igual.",
            "Los terminales siguen hablando por nosotros. Vos ya sabés que podés mirar por tu cuenta.",
          ],
        },
        {
          when: { type: "all", conditions: [PISTA_PARA_MORA, SIN_INFORME] },
          decision: "informe-tecnico",
          lines: [
            "Soy Mora. Mantengo los terminales de la Cota Vieja y sé cuándo mienten.",
            "Trajiste algo concreto. Contalo en esta charla antes de que el sistema lo resuma por nosotros.",
          ],
        },
        {
          when: { type: "npc", entity: "npc-tecnico", key: "conversations", value: 0 },
          lines: [
            "Soy Mora. Mantengo los terminales de la Cota Vieja y sé cuándo mienten.",
            "Estoy investigando cómo se registran las decisiones que nadie firmó. Mirá primero lo que dejaron a la vista; después volvé y me contás.",
          ],
        },
        {
          when: { type: "found", id: "charla-tecnico" },
          lines: [
            "Ya registré nuestra charla. Lo que sigue no depende de que yo lo escriba.",
            "El sistema aprende rápido cuando la gente deja de preguntar.",
          ],
        },
        {
          lines: [
            "Sigo en mi puesto. Los terminales siguen hablando por nosotros.",
            "Cuando tengas algo concreto, volvé.",
          ],
        },
      ],
    },
  },
];

export const prototypeScene = defineScene({
  id: "prototipo",
  name: "Cota Vieja · Una noche de vaciamiento",
  world: { w: 1440, h: 960 },
  spawn: { x: 836, y: 590 },
  sectors: SECTORS,
  paths: PATHS,
  decor: DECOR,
  walls: WALLS,
  props: PROPS,
  // Pistas visibles solo después de mirar, apagar o preguntar.
  entities: [
    { id: "marca-suelo", type: "sigil", x: 268, y: 222, w: 48, h: 14, hidden: true },
    { id: "runas-panel", type: "sigil", x: 1014, y: 756, w: 52, h: 12, hidden: true },
    { id: "marca-alfombra", type: "sigil", x: 1100, y: 726, w: 44, h: 12, hidden: true },
    { id: "marca-tecnico", type: "sigil", x: 936, y: 868, w: 44, h: 12, hidden: true },
    { id: "marca-informe", type: "sigil", x: 992, y: 860, w: 44, h: 12, hidden: true },
  ],
  secrets: [
    {
      id: "detalle-barril",
      name: "Factura duplicada",
      trigger: { type: "action", entity: "barril-nw", action: "examinar" },
      message: "En el barril aparece una factura duplicada. El cargo coincide con un servicio que tu agente contrató sin preguntarte.",
    },
    {
      id: "sombra-lampara",
      name: "Pegatina de vigilancia",
      require: { type: "state", entity: "lampara-nw", key: "lit", value: false },
      trigger: { type: "action", entity: "lampara-nw", action: "alternar" },
      message: "Con la lámpara apagada se ve una pegatina en el poste: identifica tu número de cliente y el de Néstor.",
      reveal: ["marca-suelo"],
    },
    {
      id: "pista-panel",
      name: "Ranura del panel",
      trigger: { type: "action", entity: "panel-se", action: "examinar" },
      message: "El panel tiene una ranura apenas visible entre dos tablas. La publicidad promete quitarte hasta la molestia de decidir.",
    },
    {
      id: "mecanismo-panel",
      name: "Historial de decisiones",
      require: { type: "found", id: "pista-panel" },
      trigger: { type: "action", entity: "panel-se", action: "presionar" },
      message: "La ranura cede: el panel guarda decisiones tomadas en tu nombre y una marca que dice ‘revisión desactivada’.",
      reveal: ["runas-panel"],
    },
    {
      id: "detalle-alfombra",
      name: "Bajo la alfombra",
      require: { type: "found", id: "mecanismo-panel" },
      trigger: { type: "proximity", area: { x: 1080, y: 704, w: 156, h: 96 } },
      message: "Al pasar junto a la alfombra se ve un cable delgado que lleva al panel: alguien está midiendo quién se queja.",
      reveal: ["marca-alfombra"],
    },
    {
      id: "charla-tecnico",
      name: "Informe de Mora",
      trigger: { type: "action", entity: "npc-tecnico", action: "hablar" },
      message: "Mora anota la conversación. Su libreta queda abierta junto a la terminal.",
      reveal: ["marca-tecnico"],
    },
  ],
  // Decisiones de la partida: consecuencias simples y visibles.
  decisions: [
    {
      id: "informe-tecnico",
      name: "Informe para Mora",
      prompt: "¿Qué le contás a Mora?",
      once: true,
      consequences: [
        { type: "message", text: "Registras la charla antes de responder." },
        { type: "relevantAction", entity: "npc-tecnico", action: "informe" },
      ],
      options: [
        {
          id: "detallado",
          label: "Contarlo todo",
          consequences: [
            { type: "flag", key: "informe", value: "detallado" },
            { type: "flag", key: "puenteAbierto", value: true },
            { type: "npc", entity: "npc-tecnico", key: "cooperativo", value: true },
            { type: "npc", entity: "npc-vigilante", key: "informado", value: true },
            { type: "reveal", entity: "marca-informe" },
            { type: "message", text: "El técnico escribe cada palabra y algo se ilumina a sus pies." },
          ],
        },
        {
          id: "breve",
          label: "Resumirlo",
          consequences: [
            { type: "flag", key: "informe", value: "breve" },
            { type: "message", text: "Mora anota solo una línea." },
          ],
        },
        {
          id: "callar",
          label: "No decir nada",
          consequences: [
            { type: "flag", key: "informe", value: "silencio" },
            { type: "message", text: "Mora asiente y guarda la libreta." },
          ],
        },
      ],
    },
    {
      id: "revisar-caja",
      name: "Revisar la estantería",
      kind: "implicit",
      once: true,
      trigger: { type: "action", entity: "cajas-nw", action: "abrir" },
      consequences: [
        { type: "flag", key: "cajaRevisada", value: true },
        { type: "relevantAction", entity: "cajas-nw", action: "revision" },
        { type: "message", text: "Anotas mentalmente el cargo de la factura: el papel estaba ahí, no era un recuerdo ni una caja vacía." },
      ],
    },
    {
      id: "omitir-aviso",
      name: "No seguir el aviso",
      kind: "implicit",
      once: true,
      require: { type: "not", condition: { type: "found", id: "detalle-barril" } },
      trigger: {
        type: "all",
        conditions: [
          { type: "npc", entity: "npc-guarda", key: "conversations", value: 1 },
          { type: "not", condition: { type: "action", entity: "barril-nw", action: "examinar" } },
        ],
      },
      consequences: [
        { type: "flag", key: "avisoOmitido", value: true },
        { type: "message", text: "Sales de la conversación sin mirar el barril. Ese detalle queda registrado." },
      ],
    },
    {
      id: "panel-confianza",
      name: "Ranura del terminal",
      prompt: "¿Abrís tu propio expediente?",
      // Se puede reconsiderar: la primera respuesta no cierra la terminal.
      once: false,
      cancelable: true,
      options: [
        {
          id: "abrir",
          label: "Abrir la ranura",
          consequences: [
            { type: "flag", key: "panelHabilitado", value: true },
            { type: "object", entity: "banco-se", key: "ranuraAbierta", value: true },
            { type: "unlock", entity: "banco-se", action: "usar-ranura" },
            { type: "message", text: "La ranura queda abierta: podés volver cuando quieras." },
          ],
        },
        {
          id: "dejar",
          label: "Dejarla cerrada",
          consequences: [
            { type: "flag", key: "panelHabilitado", value: false },
            { type: "message", text: "Decides no tocar la ranura todavía. Podés volver cuando quieras." },
          ],
        },
      ],
      cancelConsequences: [
        { type: "message", text: "Retiras la mano antes de decidir." },
      ],
    },
  ],
  lockedInteractions: ["banco-se:usar-ranura"],
  npcs: NPCS,
  visual: {
    ambient: 0.62,
    palette: {
      floor: "#394349",
      floorAlt: "#3f494f",
      grout: "#2f383e",
      path: "#50585b",
      pathAlt: "#474f53",
      pathGrout: "#353d42",
      stoneTop: "#7c8588",
      stoneBody: "#4d575b",
      stoneDark: "#2c3438",
      mortar: "#3a4247",
      wood: "#6a4a35",
      woodDark: "#473225",
      woodLight: "#8a6848",
      metal: "#69747a",
      metalLight: "#a8b0b2",
      lamp: "#f2c977",
      water: "#3d5c60",
      waterLight: "#76a29e",
      cloth: "#3c6f78",
      clothDark: "#244d54",
      scarf: "#b86552",
      skin: "#d8b08b",
      hair: "#292328",
    },
  },
});

// Compatibilidad con el modulo anterior, ahora derivado del escenario.
export const INTERACTABLES = prototypeScene.interactables;
export const SOLIDS = prototypeScene.solids;
