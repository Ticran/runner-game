// Configuración compartida del juego nuevo. El view es bajo (640x360) para que
// cada píxel del atlas se vea grande en pantalla y conserve aspecto retro.
export const VIEW = { w: 640, h: 360 };
export const TILE = 16;

// El mundo se ve al doble; textos, menús y terminal siguen en VIEW. Un factor
// entero mantiene los píxeles nítidos.
export const WORLD_ZOOM = 2;
export const WORLD_VIEW = { w: VIEW.w / WORLD_ZOOM, h: VIEW.h / WORLD_ZOOM };

export const PLAYER = {
  w: 14,
  h: 20,
  speed: 132,
};

export const INTERACT_RADIUS = 54;

export const DIALOGUE = {
  x: 20,
  y: VIEW.h - 122,
  w: VIEW.w - 40,
  h: 102,
  fontSize: 12,
  lineHeight: 18,
  charsPerLine: 60,
  linesPerPage: 3,
  speed: 48,
};

// Ambiente de cada escenario: tinte, penumbra y alcance de la luz.
export const MOODS = {
  warm: {
    tint: "rgba(255, 170, 90, 0.05)",
    vignette: "rgba(22, 8, 8, 0.46)",
    lamp: "#fabe5a",
    lampRadius: 150,
    playerRadius: 74,
    accent: "#e0a33a",
  },
  cold: {
    tint: "rgba(96, 90, 150, 0.08)",
    vignette: "rgba(6, 6, 18, 0.58)",
    lamp: "#c58cff",
    lampRadius: 118,
    playerRadius: 84,
    accent: "#ece3cf",
  },
};

export const CONTROLS = {
  up: ["KeyW", "ArrowUp"],
  down: ["KeyS", "ArrowDown"],
  left: ["KeyA", "ArrowLeft"],
  right: ["KeyD", "ArrowRight"],
  interact: ["KeyE", "Enter", "Space"],
  journal: ["KeyJ", "Tab"],
  inventory: ["KeyI"],
  pause: ["Escape"],
};
