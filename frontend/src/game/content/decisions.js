// Decisiones explícitas. Cada opción modifica el estado; el final lee esos
// cambios con el mismo sistema.

import { defineDecision } from "../engine/decisions.js";

export const DECISIONS = [
  {
    id: "respuesta",
    name: "Contestar a Mora",
    prompt: "¿Qué le contestás?",
    options: [
      {
        label: "Escribirle con tus palabras",
        message: "Escribís, borrás, volvés a escribir: «¿qué lago?». No hay respuesta. Es la primera vez que tarda.",
        effects: [{ type: "flag", key: "respuesta", value: "propia" }],
      },
      {
        label: "Que conteste tu asistente",
        message: "Tu asistente manda tres renglones perfectos. No los leés.",
        effects: [
          { type: "flag", key: "respuesta", value: "delegada" },
          { type: "dependency", delta: 1 },
        ],
      },
    ],
  },
];

for (const decision of DECISIONS) defineDecision(decision);
