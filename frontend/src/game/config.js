// Ajustes compartidos por todos los escenarios. El mundo y el punto de inicio
// viven en los datos de cada escenario (ver game/map.js y game/scenes/).
export const VIEW = { w: 640, h: 360 };
export const TILE = 32;

export const PLAYER = {
  w: 16,
  h: 22,
  speed: 148, // px/segundo
};

export const INTERACT_RADIUS = 52;

// Arena y valores del combate prototipo. No son atributos RPG: solo una vida
// temporal por encuentro y una caja de movimiento independiente del escenario.
export const COMBAT = {
  arena: { x: 24, y: 48, w: 380, h: 190 },
  menu: { x: 420, y: 48, w: 196, h: 190 },
  player: { w: 16, h: 22, speed: 170, hp: 12 },
};

// Caja de mensajes inferior. El ancho y el numero de columnas se derivan del
// canvas para que el texto nunca desborde al cambiar el tamano de la vista.
export const DIALOGUE = {
  x: 18,
  y: VIEW.h - 106,
  w: VIEW.w - 36,
  h: 90,
  fontSize: 12,
  lineHeight: 18,
  charsPerLine: Math.floor((VIEW.w - 76) / 7.2),
  linesPerPage: 2,
  speed: 52,
};

export const PALETTE = {
  floor: "#2b333a",
  floorAlt: "#303840",
  grout: "#252c33",
  path: "#3b4247",
  pathAlt: "#343c42",
  pathGrout: "#2e353b",
  stoneTop: "#606a70",
  stoneBody: "#3b444b",
  stoneDark: "#242b31",
  mortar: "#2b3339",
  wood: "#6d4d35",
  woodDark: "#493325",
  woodLight: "#8d6746",
  metal: "#59636b",
  metalLight: "#929ca2",
  lamp: "#f0b45e",
  water: "#35555a",
  waterLight: "#6e9a97",
  cloth: "#317078",
  clothDark: "#1f4d53",
  scarf: "#c57a50",
  skin: "#d7a884",
  hair: "#2a2529",
  text: "#ece5d6",
  textDim: "#9ca9ad",
};
