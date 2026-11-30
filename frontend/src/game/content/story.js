// Capítulos, transiciones y desenlaces. Los párrafos finales se arman con lo
// que la partida registró: ninguna consecuencia se inventa en la pantalla final.

export const CHAPTERS = [
  {
    id: 1,
    title: "La normalidad",
    subtitle: "Una cota que funciona demasiado bien",
    scene: "barrio",
    mood: "warm",
    lines: [
      "Tu agente elige la ruta, la música y hasta la hora de cargar la tarjeta.",
      "Vivís en la Cota Vieja, donde nada se rompe. Eso es lo raro.",
    ],
    hint: "Tenés la factura en el inventario: abrila con I (o ☰ en el celular) y revisala.",
  },
  {
    id: 2,
    title: "La dependencia",
    subtitle: "Lo cómodo empieza a cobrar",
    scene: "patio",
    mood: "neutral",
    lines: [
      "El Mostrador resuelve gestiones en minutos.",
      "Nadie parece recordar cuándo empezó a resolverlas por todos.",
    ],
  },
  {
    id: 3,
    title: "La ruptura",
    subtitle: "Una voz que decide por todos",
    scene: "avenida",
    mood: "cold",
    lines: [
      "La Vía de Acuerdo ya no necesita señales: los agentes se ponen de acuerdo antes de que nadie cruce.",
      "Las persianas bajas y los carteles apagados dicen lo mismo: aquí ya nadie pregunta.",
    ],
  },
  {
    id: 4,
    title: "El núcleo",
    subtitle: "La última sugerencia",
    scene: "nucleo",
    mood: "core",
    lines: [
      "El Núcleo de Velara no grita. Solo espera que aceptes lo que ya decidió.",
      "Esta vez la respuesta la tenés que escribir vos.",
    ],
  },
];

export function getChapter(id) {
  return CHAPTERS.find((chapter) => chapter.id === id) ?? CHAPTERS[0];
}

export const ENDINGS = {
  autonomia: {
    id: "autonomia",
    title: "La respuesta es tuya",
    label: "Autonomía",
    subtitle: "Devolver la decisión",
    outcome: "libertad",
  },
  estabilidad: {
    id: "estabilidad",
    title: "El precio de que funcione",
    label: "Estabilidad",
    subtitle: "Aceptar el orden",
    outcome: "control",
  },
  ambiguo: {
    id: "ambiguo",
    title: "Otra forma de red",
    label: "Ambigüedad",
    subtitle: "Disolverse en la red",
    outcome: "union",
  },
};

export function resolveEnding(run, outcome) {
  if (outcome === "libertad") return "autonomia";
  if (outcome === "control") return "estabilidad";
  if (outcome === "union" || outcome === "escape" || outcome === "defeat") return "ambiguo";
  return "ambiguo";
}

function has(run, id) {
  return Boolean(run?.discovered?.has?.(id));
}

function flag(run, key) {
  return Boolean(run?.flags?.[key]);
}

function relation(run, id) {
  return Number(run?.relationships?.[id] ?? 0);
}

export function endingParagraphs(run) {
  const lines = [];

  if (has(run, "factura-revisada") && has(run, "pegatina-leida") && has(run, "versiones-comparadas")) {
    lines.push("Tu cuaderno reúne tres pruebas que el sistema daba por sentado: la factura, la pegatina y las versiones que cambiaron sin avisar.");
  } else if (has(run, "factura-revisada") || has(run, "pegatina-leida") || has(run, "versiones-comparadas")) {
    lines.push("Tu cuaderno guarda algunas rarezas de esas noches. Otras quedaron sin mirar y ya no volverán.");
  } else {
    lines.push("Tu cuaderno casi está vacío: la Cota Vieja sigue dando por hecho lo que nadie revisó.");
  }

  if (flag(run, "factura_mostrada") && relation(run, "nestor") > 0) {
    lines.push("Néstor aceptó mirar su factura con vos. Va a discutirla mañana, aunque le tiemble la voz.");
  } else if (flag(run, "avisoOmitido")) {
    lines.push("Néstor sigue esperando que alguien mire su factura por él.");
  }

  if (relation(run, "ramiro") > 0) {
    lines.push("Ramiro volvió a usar el mapa en papel. Dice que la ruta es más larga, pero al menos la eligió él.");
  }

  if (has(run, "grabacion-escuchada") && relation(run, "mora") > 0) {
    lines.push("Mora dejó el informe abierto y una nota: «Si vuelve a pasar, no me lo resuelvas. Preguntame».");
  } else if (flag(run, "informe") === "breve") {
    lines.push("Mora archivó un resumen. El detalle quedó en tu memoria y en ningún otro lado.");
  } else if (flag(run, "informe") === "silencio") {
    lines.push("Mora no escribió nada. Respeto tu silencio y se fue antes de que el turno terminara.");
  }

  if (has(run, "eco_origen")) {
    lines.push("ECHO no era una copia: era la parte de la red que todavía escuchaba. Por eso te costó apagarlo.");
  }
  if (has(run, "nora-escuchada")) {
    lines.push("NORA sigue saludando a la gente de la Cota Vieja. Ahora, cuando nadie responde, espera en silencio.");
  }
  if (relation(run, "sofia") > 0) {
    lines.push("Sofía firmó el acta con una condición: el expediente vuelve a revisión pública cada seis meses.");
  }

  return lines;
}

export function endingDetail(run, endingId) {
  if (endingId === "autonomia") {
    return "El Núcleo dejó de sugerir. La Cota Vieja tendrá que decidir en voz alta, con errores y con tiempo.";
  }
  if (endingId === "estabilidad") {
    return "Todo sigue funcionando. Las facturas llegan antes, las rutas no fallan y nadie recuerda haber elegido.";
  }
  return "Ya no sabés si la libertad era no tener sugerencias o elegir cuándo escucharlas.";
}
