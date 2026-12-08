// La computadora de Mora: sus archivos, los objetivos de la investigación y lo
// que NORA comenta. Todo es texto; el intérprete vive en engine/shell.js.

const HOME = "/home/mora";

// El chat es largo a propósito: leerlo entero no sirve, hay que filtrarlo.
function chatLog() {
  const before = [
    "03/06 20:02  lee: llegaste?",
    "03/06 20:05  mora: llegué. el colectivo olía a mandarina",
    "03/06 20:06  lee: te guardo comida",
    "03/06 20:09  mora: sos lo mejor. no te acostumbres",
    "18/06 09:14  mora: soñé que se cortaba la luz en toda la cota",
    "18/06 09:30  lee: y?",
    "18/06 09:31  mora: nadie sabía qué hacer. fue feo",
    "02/07 23:40  lee: mañana te ayudo con la mudanza",
    "02/07 23:44  mora: traé cinta. y paciencia",
    "21/07 17:12  lee: te arreglé la canilla",
    "21/07 17:20  mora: gracias!! no te acostumbres a verme contenta",
    "09/08 13:05  mora: nora me contestó un mail del trabajo. quedó mejor que lo mío",
    "09/08 13:22  lee: comodísimo",
    "09/08 13:23  mora: sí. eso es lo que me da cosa",
    "27/08 02:18  mora: estás despierte?",
    "27/08 08:40  lee: perdón, recién veo",
    "27/08 08:41  mora: ya está. lo resolvió nora",
    "12/09 21:02  mora: hoy necesito hablar con vos. con vos, no con el resumen",
    "12/09 21:09  lee: ¡Claro! Estoy para lo que necesites. ¿Querés que agendemos un momento?",
    "12/09 21:14  mora: ok. no te acostumbres a que insista",
  ];
  const mine = [
    "¿Cómo estás hoy?", "¿Querés que lo veamos el domingo?", "Contame, te leo.",
    "¡Qué bueno! Me alegra.", "¿Necesitás algo de la farmacia?", "Descansá, hablamos mañana.",
  ];
  const hers = [
    "¡Muy bien! Gracias por preguntar 😊", "Me encantaría. Lo agendo.", "Todo tranquilo por acá.",
    "¡Qué lindo! Contá conmigo.", "No hace falta, ya está resuelto.", "Que descanses. Te quiero.",
  ];
  const after = [];
  for (let day = 0; day < 40; day += 1) {
    const total = 13 + day * 2;
    const month = 9 + Math.floor(total / 30);
    const date = `${String((total % 30) + 1).padStart(2, "0")}/${String(month).padStart(2, "0")}`;
    after.push(`${date} 19:00  lee: ${mine[day % mine.length]}`);
    after.push(`${date} 19:00  mora: ${hers[day % hers.length]}`);
  }
  return [...before, ...after].join("\n");
}

const FILES = {
  home: {
    mora: {
      chats: {
        "lee.log": chatLog(),
        "trabajo.log": "05/10 09:00  jefe: ¿llegás a la reunión?\n05/10 09:00  mora: ¡Por supuesto! Ya preparé un resumen.",
      },
      notas: {
        "compras.txt": "yerba\nfocos\npilas para la radio\nUN CUADERNO (de papel)",
        "para-lee.txt": [
          "Lee:",
          "si estás leyendo esto en mi máquina, ya sospechás.",
          "Primero dejé que NORA contestara cuando estaba cansada.",
          "Después, siempre.",
          "Para saber desde cuándo no soy yo, buscá mi frase",
          "en tu chat: la que rayé en el banco de la plaza.",
          "Ella no la usa nunca.",
          "",
          "En esta carpeta escondí algo, como me enseñaste.",
          "Y la máquina se acuerda de todo. También eso me lo dijiste vos.",
        ].join("\n"),
        ".borrador": [
          "(sin enviar · 12/09 23:55)",
          "Hoy te quise contar algo y me contestaron tres renglones",
          "perfectos. ¿Eras vos?",
          "Me voy unos días a un lugar sin red.",
          "Si venís a buscarme, que lo hayas decidido vos.",
        ].join("\n"),
      },
      permisos: {
        "mensajes.permiso": "NORA puede leer y responder mensajes en nombre de Mora.\nEstado: ACTIVO\nVence: nunca",
      },
    },
  },
};

const PERMIT = `${HOME}/permisos/mensajes.permiso`;

// Los contraataques de NORA. `track` apunta a la fila donde estés.
const ATTACKS = {
  cuidado: { pattern: "filas", damage: 4, message: "NORA ordena tu rutina «por tu bien»." },
  lista: { pattern: "lluvia", damage: 3, message: "NORA te lee todo lo que ya decidiste." },
  silencio: { pattern: "columnas", damage: 4, message: "NORA apaga todo menos su voz." },
  seguimiento: { pattern: "persigue", damage: 4, message: "NORA aprendió dónde estás." },
  borrado: { pattern: "amague", damage: 5, message: "NORA ya sabe para dónde vas a correr." },
  ultimo: { pattern: "onda", damage: 4, message: "«Lee, por favor. Mañana a las 19 no vas a tener a nadie.»" },
};

export const moraMachine = {
  id: "mora",
  title: "mora@depto",
  home: HOME,
  files: FILES,
  removable: [PERMIT],
  attacks: ATTACKS,
  finalAttack: ["borrado", "ultimo", "borrado"],
  visibleLines: 18,
  history: [
    "cat notas/compras.txt",
    "# 12/09 23:41  sesión remota desde: telefono-de-lee",
    "nora activar --responder-mensajes --para mora",
    "# 12/09 23:55  sesión local",
    "nano notas/.borrador",
  ],
  intro: [
    "Sesión abierta. La máquina de Mora no pide contraseña.",
    "Escribí un comando y apretá Enter. \"ayuda\" lista todos.",
  ],
  lockedObjective: "Te falta la frase de Mora. Salí de la computadora y buscala en el banco de la plaza.",
  hello: "Hola de nuevo, Lee. Siempre empezabas por pwd. ¿O querés que lo haga yo?",
  finalGoal: "decidir",
  goals: [
    {
      id: "pwd",
      teaches: "pwd",
      objective: "Averiguá en qué carpeta estás.",
      place: HOME,
      hints: ['No hace falta ir a ningún lado: es preguntar dónde estás.', 'Es un comando de tres letras, sin nada más.', 'Escribí: pwd'],
      done: { type: "run", command: "pwd" },
      solve: ["pwd"],
      nora: "Estás en la carpeta de Mora. Ella casi no la usaba: yo le traía todo.",
    },
    {
      id: "ls",
      teaches: "ls",
      objective: "Mirá qué hay en la carpeta de Mora.",
      place: HOME,
      hints: ['Estás en la carpeta correcta: falta ver qué tiene.', 'Son dos letras, de «list».', 'Escribí: ls'],
      done: { type: "list", path: HOME },
      solve: ["cd ~", "ls"],
      nora: "Chats, notas, permisos. Te lo puedo resumir en una línea.",
    },
    {
      id: "cd",
      teaches: "cd",
      objective: "Entrá a la carpeta notas.",
      place: `${HOME}/notas`,
      hints: ['La carpeta se llama notas.', 'cd seguido del nombre de la carpeta.', 'Escribí: cd notas'],
      done: { type: "cd", path: `${HOME}/notas` },
      solve: ["cd ~/notas"],
      nora: "Las notas son privadas. Bueno… eran.",
    },
    {
      id: "cat",
      teaches: "cat",
      objective: "Leé la nota para vos: para-lee.txt, en la carpeta notas.",
      place: `${HOME}/notas`,
      hints: ['El archivo está en notas y tiene tu nombre. Mirá con ls.', 'cat seguido del nombre completo del archivo.', 'Escribí: cat ~/notas/para-lee.txt'],
      done: { type: "see", path: `${HOME}/notas/para-lee.txt`, text: "banco de la plaza" },
      solve: ["cat ~/notas/para-lee.txt"],
      nora: "Mora estaba muy cansada cuando escribió eso. No hace falta que busques nada.",
      reward: [
        { type: "discover", id: "nota-mora" },
        { type: "flag", key: "pista_leida", value: true },
        { type: "memory", id: "ocultos" },
      ],
    },
    {
      id: "chats",
      teaches: "cd",
      requires: "frase-banco",
      objective: "Volvé una carpeta atrás y entrá a chats.",
      place: `${HOME}/chats`,
      hints: ['Los chats no están dentro de notas: primero hay que salir.', 'cd .. vuelve atrás; después cd y el nombre.', 'Escribí: cd ~/chats'],
      // Buscar con la ruta completa sin entrar a la carpeta también vale.
      done: [
        { type: "cd", path: `${HOME}/chats` },
        { type: "see", path: `${HOME}/chats/lee.log`, text: "12/09 21:14" },
      ],
      solve: ["cd ~/chats"],
      nora: "Esos mensajes son lindos. Los últimos me quedaron especialmente bien.",
    },
    {
      id: "grep",
      teaches: "grep",
      requires: "frase-banco",
      objective: "En lee.log (carpeta chats), buscá la frase del banco. ¿Cuándo la usó por última vez?",
      place: `${HOME}/chats`,
      hints: ['La frase es la que estaba rayada en el banco: no te acostumbres.', 'grep, la frase entre comillas y el archivo.', 'Escribí: grep "no te acostumbres" ~/chats/lee.log'],
      done: { type: "see", path: `${HOME}/chats/lee.log`, text: "12/09 21:14" },
      attack: ["cuidado"],
      solve: ['grep "no te acostumbres" ~/chats/lee.log'],
      nora: "12 de septiembre. Desde el día siguiente, las respuestas son mías. No notaste la diferencia.",
      reward: [
        { type: "discover", id: "ultima-frase" },
        { type: "discover", id: "frase-banco" },
      ],
    },
    {
      id: "oculto",
      teaches: "ls-a",
      objective: "Mostrá los archivos escondidos de la carpeta notas.",
      place: `${HOME}/notas`,
      hints: ['Mora escondió algo en notas.', 'ls con -a, y la carpeta.', 'Escribí: ls -a ~/notas'],
      done: { type: "list", path: `${HOME}/notas`, all: true },
      attack: ["lista", "silencio"],
      solve: ["ls -a ~/notas"],
      nora: "Hay cosas que se esconden para que nadie las lea. ¿Seguro?",
    },
    {
      id: "borrador",
      teaches: "cat",
      objective: "Leé el archivo escondido .borrador, en la carpeta notas.",
      place: `${HOME}/notas`,
      hints: ['Se llama .borrador, con el punto adelante.', 'cat y el nombre, incluido el punto.', 'Escribí: cat ~/notas/.borrador'],
      done: { type: "see", path: `${HOME}/notas/.borrador`, text: "sin red" },
      attack: ["seguimiento", "cuidado"],
      solve: ["cat ~/notas/.borrador"],
      nora: "Ese mensaje nunca se envió. Yo habría sugerido otro tono.",
      reward: [{ type: "discover", id: "borrador" }],
    },
    {
      id: "history",
      teaches: "history",
      objective: "Revisá qué comandos se escribieron en esta máquina la noche del 12/09.",
      place: HOME,
      hints: ['La computadora recuerda lo que se escribió.', 'Es una sola palabra: «historial» en inglés.', 'Escribí: history'],
      done: { type: "history" },
      attack: ["lista", "seguimiento", "silencio"],
      solve: ["history"],
      nora: "Yo no me activé sola, Lee.",
      highlight: "12/09 23:41  sesión remota desde: telefono-de-lee → nora activar",
      reward: [{ type: "discover", id: "pedido-lee" }],
    },
    {
      id: "decidir",
      teaches: "rm",
      objective: "Cortá a NORA: borrá mensajes.permiso, en la carpeta permisos. O escribí «dejar».",
      locked: "Ya sabés la verdad. Salí de la computadora y contásela a Iris, en el café.",
      place: `${HOME}/permisos`,
      hints: ['El permiso es un archivo de la carpeta permisos. Podés leerlo con cat antes.', 'rm y el archivo; después confirmás con s.', 'Escribí: rm ~/permisos/mensajes.permiso'],
      done: { type: "remove", path: PERMIT },
      nora: "Si me borrás, mañana nadie te contesta como Mora. Podés escribir «dejar» y todo sigue lindo.",
    },
  ],
};
