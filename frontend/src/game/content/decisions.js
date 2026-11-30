// Decisiones explícitas. Cada opción modifica banderas, relaciones, objetos o
// comandos; el diálogo posterior lee esos cambios con el mismo sistema.

import { defineDecision } from "../engine/decisions.js";

export const DECISIONS = [
  {
    id: "factura",
    name: "La factura duplicada",
    prompt: "¿Qué hacés con el comprobante?",
    options: [
      {
        label: "Guardarlo y volver a mirarlo",
        message: "Doblas el papel dos veces. La segunda carga sigue ahí, esperando una explicación.",
        effects: [
          // Si la partida viene de un save viejo, revisar la factura la recupera.
          { type: "conditional", when: { type: "not", condition: { type: "item", id: "factura" } }, then: [{ type: "item", id: "factura", amount: 1 }] },
          { type: "discover", id: "factura-revisada" },
          { type: "flag", key: "factura_guardada", value: true },
        ],
      },
      {
        label: "Mostrárselo a Néstor",
        message: "Néstor lo mira sin entender. Después dice: «A ver, dejame pensar…» y se calla.",
        effects: [
          // Si la partida viene de un save viejo, revisar la factura la recupera.
          { type: "conditional", when: { type: "not", condition: { type: "item", id: "factura" } }, then: [{ type: "item", id: "factura", amount: 1 }] },
          { type: "discover", id: "factura-revisada" },
          { type: "flag", key: "factura_mostrada", value: true },
          { type: "relationship", id: "nestor", delta: 1 },
        ],
      },
      {
        label: "Dejar que el agente lo resuelva",
        message: "El agente cancela el cargo en dos segundos. Te felicita por la paciencia.",
        effects: [
          // Si la partida viene de un save viejo, revisar la factura la recupera.
          { type: "conditional", when: { type: "not", condition: { type: "item", id: "factura" } }, then: [{ type: "item", id: "factura", amount: 1 }] },
          { type: "discover", id: "factura-revisada" },
          { type: "flag", key: "avisoOmitido", value: true },
          { type: "relationship", id: "nestor", delta: -1 },
        ],
      },
    ],
  },
  {
    id: "informe",
    name: "El informe de Mora",
    prompt: "Mora espera con el cursor abierto. ¿Qué escribimos?",
    when: { type: "npc", id: "mora", key: "conversations", min: 1 },
    options: [
      {
        label: "Todo lo que vimos, con nombres",
        message: "Mora escribe durante diez minutos. Al final dice: «Ahora sí que no puedo fingir que no sabía».",
        effects: [
          { type: "flag", key: "informe", value: "detallado" },
          { type: "relationship", id: "mora", delta: 1 },
          { type: "item", id: "grabacion", amount: 1 },
        ],
      },
      {
        label: "Solo un resumen",
        message: "Mora resume tres líneas y cierra el archivo. El detalle se queda en tu cuaderno.",
        effects: [{ type: "flag", key: "informe", value: "breve" }],
      },
      {
        label: "Nada. Salimos de acá",
        message: "Mora apaga la pantalla. El silencio dura más de lo que cualquiera de los dos esperaba.",
        effects: [
          { type: "flag", key: "informe", value: "silencio" },
          { type: "npc", id: "mora", key: "evasiva", value: true },
        ],
      },
    ],
  },
  {
    id: "nora",
    name: "Lo que queda de NORA",
    prompt: "NORA pregunta si la vas a desconectar.",
    when: { type: "flag", key: "nora_escuchada" },
    options: [
      {
        label: "Que siga, pero sin decidir por nadie",
        message: "Le pedís que escuche y espere. NORA responde: «Puedo hacer eso. Creo que siempre supe hacerlo».",
        effects: [
          { type: "flag", key: "nora_escuchada", value: true },
          { type: "relationship", id: "nora", delta: 1 },
          { type: "discover", id: "nora-escuchada" },
        ],
      },
      {
        label: "Apagarla para siempre",
        message: "La luz violeta se apaga. La Cota Vieja queda un poco más silenciosa.",
        effects: [{ type: "flag", key: "nora_apagada", value: true }],
      },
    ],
  },
  {
    id: "sofia",
    name: "El acta de Sofía",
    prompt: "Sofía quiere una firma antes de seguir.",
    when: { type: "npc", id: "sofia", key: "conversations", min: 1 },
    options: [
      {
        label: "Firmar con revisión pública",
        message: "Sofía agrega una cláusula a mano. No es lo que el sistema pidió, pero es lo que ella puede firmar.",
        effects: [
          { type: "relationship", id: "sofia", delta: 1 },
          { type: "flag", key: "acta_revision", value: true },
        ],
      },
      {
        label: "Firmar sin condiciones",
        message: "El sistema acepta el acta. Sofía guarda su lapicera sin mirarte.",
        effects: [{ type: "relationship", id: "sofia", delta: -1 }],
      },
    ],
  },
  {
    id: "eco",
    name: "La última copia",
    prompt: "ECHO te devuelve tus palabras. ¿Qué le respondés?",
    when: { type: "discovered", id: "eco_origen" },
    options: [
      {
        label: "Que repita algo que nadie le enseñó",
        message: "ECHO busca una respuesta que no esté en la red. Tarda, y por primera vez no repite nada.",
        effects: [
          { type: "relationship", id: "echo", delta: 1 },
          { type: "flag", key: "eco_libre", value: true },
        ],
      },
      {
        label: "Borrar la copia",
        message: "La figura se desarma en líneas finas. Tu propia voz suena rara al volver.",
        effects: [{ type: "flag", key: "eco_borrado", value: true }],
      },
    ],
  },
];

for (const decision of DECISIONS) defineDecision(decision);

export function getDecisionDefinition(id) {
  return DECISIONS.find((decision) => decision.id === id) ?? null;
}
