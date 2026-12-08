// Capítulos y cierres. Los párrafos finales se arman con lo que la partida
// registró: ninguna consecuencia se inventa en la pantalla final.

import { COMMAND_ORDER, LESSONS } from "./lessons.js";

export const CHAPTERS = [
  {
    id: 1,
    chapter: 1,
    title: "La hermana",
    subtitle: "Alguien contesta. No es ella.",
    scene: "barrio",
    lines: [
      "Hablás con Mora todos los días. Contesta siempre, enseguida, con buen humor.",
      "Hace tres meses que no la ves.",
    ],
    hint: "Empezá por el teléfono: está en tu inventario (I, o ☰ en el celular).",
  },
];

export function getChapter(id) {
  return CHAPTERS.find((chapter) => chapter.id === id) ?? CHAPTERS[0];
}

export const ENDINGS = {
  cortar: { id: "cortar", title: "El primer silencio", label: "Cortaste a NORA", subtitle: "Fin del capítulo 1" },
  dejar: { id: "dejar", title: "Como si nada", label: "Dejaste a NORA", subtitle: "Fin del capítulo 1" },
};

export function endingParagraphs(run) {
  const lines = [];
  const dependency = run?.dependency ?? 0;
  if (dependency === 0) {
    lines.push("No le pediste nada a NORA. Cada línea de esa terminal la escribiste vos.");
  } else if (dependency < 3) {
    lines.push("Algunas veces dejaste que NORA escribiera por vos. Era tarde, era fácil.");
  } else {
    lines.push("NORA hizo casi todo. Sabés lo que encontraste, pero no sabrías volver a encontrarlo.");
  }
  const remembered = COMMAND_ORDER.filter((id) => run?.commands?.has(id)).map((id) => LESSONS[id].name);
  if (remembered.length) lines.push(`Volviste a acordarte de ${remembered.join(", ")}. Los dedos se acordaron antes que vos.`);
  if (run?.flags?.respuesta === "delegada") {
    lines.push("La última vez que Mora podría haber leído algo tuyo, lo había escrito tu asistente.");
  } else if (run?.flags?.respuesta === "propia") {
    lines.push("Tu «¿qué lago?» sigue ahí, sin respuesta. Por lo menos es tuyo.");
  }
  lines.push("En el historial queda una línea: 12/09, 23:41, sesión remota desde tu teléfono. No te acordás de haberlo hecho.");
  return lines;
}

export function endingDetail(run, endingId) {
  if (endingId === "cortar") {
    return "El chat queda en silencio por primera vez en tres meses. Si alguien vuelve a escribir, va a ser ella.";
  }
  return "A las 19:00 llega el mensaje de siempre: «¿Cómo estás hoy?». Contestás. Así duele menos.";
}
