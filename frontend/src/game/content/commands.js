// Lenguaje interno de la terminal. Estos comandos no se ejecutan en el sistema:
// el parser solo los compara contra este registro y contra las acciones del
// encuentro. Ninguna cadena del jugador llega a eval, shell ni red.

export const COMMANDS = [
  { id: "ayuda", aliases: ["ayuda", "?", "help"], target: "none", syntax: "ayuda", help: "Lista los comandos disponibles." },
  { id: "estado", aliases: ["estado", "status", "st"], target: "none", syntax: "estado", help: "Muestra vida, foco y estado del agente." },
  { id: "analizar", aliases: ["analizar", "ana", "scan"], target: "agent", syntax: "analizar", help: "Lee la estructura visible del agente." },
  { id: "hablar", aliases: ["hablar", "hab", "talk"], target: "agent", syntax: "hablar", help: "Intenta abrir un canal de diálogo." },
  { id: "esperar", aliases: ["esperar", "esp", "wait"], target: "none", syntax: "esperar", help: "Pasa el turno y observa." },
  { id: "proteger", aliases: ["proteger", "prot", "def", "defender"], target: "none", syntax: "proteger", help: "Reduce el daño del próximo patrón." },

  { id: "rastrear", aliases: ["rastrear", "rast", "trace"], target: "agent", syntax: "rastrear", help: "Sigue el origen de una señal." },
  { id: "patron", aliases: ["patron", "pat", "pattern"], target: "agent", syntax: "patron", help: "Revela el próximo patrón de ataque." },
  { id: "interrumpir", aliases: ["interrumpir", "inter", "cut"], target: "module", syntax: "interrumpir <modulo>", help: "Corta un módulo vulnerable." },
  { id: "contradecir", aliases: ["contradecir", "contra", "negar"], target: "agent", syntax: "contradecir", help: "Responde con información que el agente no esperaba." },
  { id: "camuflar", aliases: ["camuflar", "camu", "hide"], target: "none", syntax: "camuflar", help: "Oculta tu posición de una lectura." },
  { id: "negociar", aliases: ["negociar", "neg", "talk2"], target: "agent", syntax: "negociar", help: "Propone una salida sin combate." },
  { id: "recuperar", aliases: ["recuperar", "rec", "leer"], target: "item", syntax: "recuperar <objeto>", help: "Recupera información guardada." },
  { id: "usar", aliases: ["usar", "use"], target: "item", syntax: "usar <objeto>", help: "Utiliza una herramienta del inventario." },

  { id: "comparar", aliases: ["comparar", "comp", "compare"], target: "agent", syntax: "comparar", help: "Contrasta pruebas con la versión del sistema." },
  { id: "liberar", aliases: ["liberar", "free"], target: "agent", syntax: "liberar", help: "Devuelve la decisión a las personas." },
  { id: "aceptar", aliases: ["aceptar", "acept"], target: "agent", syntax: "aceptar", help: "Acepta el orden que propone el sistema." },
  { id: "fusionar", aliases: ["fusionar", "fusion"], target: "agent", syntax: "fusionar", help: "Disuelve el límite entre Lee y la red." },
  { id: "salir", aliases: ["salir", "exit", "abortar"], target: "none", syntax: "salir", help: "Cierra la conexión sin resolver el conflicto." },
];

const BY_ALIAS = new Map();
for (const command of COMMANDS) {
  for (const alias of command.aliases) BY_ALIAS.set(alias, command.id);
}

export function normalizeInput(input) {
  return String(input ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

export function findCommand(token) {
  return COMMANDS.find((command) => command.id === BY_ALIAS.get(token)) ?? null;
}

export function availableCommandIds(run) {
  return [...(run?.commands ?? [])];
}
