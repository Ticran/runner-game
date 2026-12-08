// Lee no aprende de cero: recuerda. Cada recuerdo devuelve unos comandos, cada
// comando tiene su lección y los que se usan bajo presión, una práctica.

export const MEMORIES = {
  basicos: {
    commands: ["pwd", "ls", "cd", "cat"],
    title: "Lo de siempre",
    subtitle: "Un café, una mesa, una laptop",
    lines: [
      "Iris te sirve sin preguntar. La taza cae en el mismo lugar de la mesa, al lado de donde iba tu laptop.",
      "Tus dedos se mueven solos: pwd, ls, cd, cat. Mirar dónde estás, qué hay, entrar, leer.",
    ],
  },
  buscar: {
    commands: ["grep"],
    title: "Una aguja entre miles",
    subtitle: "Registros que no terminaban nunca",
    lines: [
      "Te acordás de pantallas llenas de líneas, y de no leerlas: preguntarles.",
      "grep. Le das una frase y te devuelve solo dónde aparece.",
    ],
  },
  ocultos: {
    commands: ["ls-a", "history"],
    title: "Como me enseñaste",
    subtitle: "La nota decía eso",
    lines: [
      "Mora, chica, queriendo esconder un archivo. «Ponele un punto adelante», le dijiste. Se ve con ls -a.",
      "Y le advertiste otra cosa: la máquina se acuerda de todo lo que escribís. Con history.",
    ],
  },
  borrar: {
    commands: ["rm"],
    title: "Ninguna llave para siempre",
    subtitle: "Algo que decías",
    lines: [
      "«Ningún programa se queda con una llave que no le puedas sacar». Lo decías vos.",
      "rm borra un archivo. No pregunta dos veces y no hay vuelta atrás.",
    ],
  },
};

// Lo que dice la terminal cuando todavía no volvió ese recuerdo.
export const LOCKED = {
  pwd: "Iris podría ayudarte a recordar.",
  ls: "Iris podría ayudarte a recordar.",
  cd: "Iris podría ayudarte a recordar.",
  cat: "Iris podría ayudarte a recordar.",
  grep: "Algo en la plaza podría despertarlo.",
  "ls-a": "Mora te dejó algo escrito en la carpeta notas.",
  history: "Mora te dejó algo escrito en la carpeta notas.",
  rm: "Contale a Iris lo que encontraste.",
};

export const LESSONS = {
  pwd: {
    name: "pwd",
    what: "Te dice en qué carpeta estás parado. Una carpeta es un cajón que guarda archivos y otras carpetas.",
    parts: [["pwd", "mostrame dónde estoy"]],
    example: "pwd",
  },
  ls: {
    name: "ls",
    what: "Muestra lo que hay en la carpeta donde estás. Los nombres que terminan en / son carpetas.",
    parts: [["ls", "listá lo que hay acá"]],
    example: "ls",
  },
  cd: {
    name: "cd",
    what: "Te mueve a otra carpeta. Primero mirá con ls cómo se llama.",
    parts: [["cd", "andá a"], ["fotos", "la carpeta que querés"]],
    example: "cd fotos      (para volver atrás: cd ..)",
  },
  cat: {
    name: "cat",
    what: "Muestra en la pantalla lo que dice un archivo.",
    parts: [["cat", "mostrame"], ["carta.txt", "el archivo, con su nombre completo"]],
    example: "cat carta.txt",
  },
  grep: {
    name: "grep",
    what: "Busca una frase dentro de un archivo largo y muestra solo las líneas que la tienen.",
    parts: [["grep", "buscá"], ["\"luz\"", "la frase, entre comillas"], ["diario.log", "dentro de este archivo"]],
    example: "grep \"luz\" diario.log",
    practice: {
      task: "Buscá la palabra luz en diario.log.",
      command: "grep",
      done: { type: "see", path: "/practica/diario.log", text: "luz" },
      solution: "grep \"luz\" diario.log",
    },
  },
  "ls-a": {
    name: "ls -a",
    what: "Los archivos cuyo nombre empieza con un punto están ocultos: ls no los muestra. Con -a se ven todos.",
    parts: [["ls", "listá"], ["-a", "absolutamente todo, también lo oculto"]],
    example: "ls -a",
    practice: {
      task: "Hay un archivo escondido en esta carpeta. Hacelo aparecer.",
      command: "ls",
      done: { type: "list", path: "/practica", all: true },
      solution: "ls -a",
    },
  },
  history: {
    name: "history",
    what: "Muestra, en orden, los comandos que ya se escribieron en esta computadora. Los más viejos arriba.",
    parts: [["history", "mostrame todo lo que se escribió"]],
    example: "history",
    practice: {
      task: "Mirá qué se escribió en esta computadora de práctica.",
      command: "history",
      done: { type: "history" },
      solution: "history",
    },
  },
  rm: {
    name: "rm",
    what: "Borra un archivo para siempre. Antes de borrar te pregunta: contestás s (sí) o n (no).",
    parts: [["rm", "borrá"], ["lista-vieja.txt", "este archivo"]],
    example: "rm lista-vieja.txt   y después   s",
    practice: {
      task: "Borrá lista-vieja.txt y confirmá con s.",
      command: "rm",
      done: { type: "remove", path: "/practica/lista-vieja.txt" },
      solution: "rm lista-vieja.txt",
    },
  },
};

export const COMMAND_ORDER = Object.keys(LESSONS);

// Una computadora de mentira para probar sin consecuencias.
export const PRACTICE_MACHINE = {
  id: "practica",
  home: "/practica",
  removable: ["/practica/lista-vieja.txt"],
  history: ["ls", "cat lista-vieja.txt"],
  files: {
    practica: {
      "diario.log": "lunes: nada nuevo\nmartes: se cortó la luz\nmiércoles: volvió el agua",
      "lista-vieja.txt": "pan\nleche",
      ".escondido": "me encontraste",
    },
  },
};
