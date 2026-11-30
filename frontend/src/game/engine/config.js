// Configuración compartida del juego nuevo. El view es bajo (640x360) para que
// cada píxel del atlas se vea grande en pantalla y conserve aspecto retro.
export const VIEW = { w: 640, h: 360 };
export const TILE = 16;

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

export const COMBAT = {
  arena: { x: 22, y: 66, w: 350, h: 200 },
  panel: { x: 392, y: 66, w: 226, h: 200 },
  player: { w: 14, h: 20, speed: 190, hp: 18 },
  maxHistory: 22,
};

// Paletas por capítulo. El render mezcla estos colores con el atlas para que
// la Cota Vieja cálida se vuelva fría sin cambiar los recursos gráficos.
export const MOODS = {
  warm: {
    tint: "rgba(255, 196, 126, 0.05)",
    vignette: "rgba(24, 14, 8, 0.42)",
    ambient: 0.68,
    lamp: "#f2c879",
    lampRadius: 150,
    playerRadius: 74,
    text: "#ece5d6",
    dim: "#a8b0ad",
    accent: "#f2c879",
  },
  neutral: {
    tint: "rgba(150, 190, 190, 0.05)",
    vignette: "rgba(8, 18, 22, 0.48)",
    ambient: 0.58,
    lamp: "#bfd7cf",
    lampRadius: 132,
    playerRadius: 78,
    text: "#e6efe9",
    dim: "#95a8a8",
    accent: "#8fd0c5",
  },
  cold: {
    tint: "rgba(90, 160, 190, 0.08)",
    vignette: "rgba(4, 12, 20, 0.58)",
    ambient: 0.48,
    lamp: "#6fd3c4",
    lampRadius: 118,
    playerRadius: 84,
    text: "#dceef0",
    dim: "#86a5ad",
    accent: "#6fd3c4",
  },
  core: {
    tint: "rgba(120, 80, 160, 0.10)",
    vignette: "rgba(2, 8, 14, 0.66)",
    ambient: 0.40,
    lamp: "#c9f4e5",
    lampRadius: 112,
    playerRadius: 88,
    text: "#e8f8f2",
    dim: "#83a9ad",
    accent: "#c9f4e5",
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
