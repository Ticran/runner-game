// Las opciones que se ofrecen, iguales en el título y dentro del juego.

export const SETTING_ROWS = [
  { key: "level", label: "Dificultad de las peleas", options: [["Acústico", "acustico"], ["Eléctrico", "electrico"], ["Distorsión", "distorsion"]] },
  { key: "volume", label: "Volumen", options: [["Mudo", 0], ["Bajo", 0.35], ["Medio", 0.7], ["Fuerte", 1]] },
  // Para auriculares o parlantes que suenan tarde.
  { key: "latency", label: "Retardo del audio", options: [["-40 ms", -0.04], ["0", 0], ["+60 ms", 0.06], ["+120 ms", 0.12], ["+200 ms", 0.2]] },
  { key: "textSpeed", label: "Velocidad del texto", options: [["Lenta", 24], ["Normal", 48], ["Rápida", 80]] },
  { key: "hints", label: "Pistas en pantalla", options: [["Sí", true], ["No", false]] },
  { key: "screenShake", label: "Sacudida de pantalla", options: [["Sí", true], ["No", false]] },
];

export const settingLabel = (settings, row) => row.options.find(([, value]) => value === settings[row.key])?.[0] ?? row.options[0][0];

export function stepSetting(settings, row, delta) {
  const at = Math.max(0, row.options.findIndex(([, value]) => value === settings[row.key]));
  const next = row.options[(at + delta + row.options.length) % row.options.length][1];
  return { ...settings, [row.key]: next };
}
