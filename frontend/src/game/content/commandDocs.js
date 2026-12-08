// Los comandos que enseña el juego. La misma ficha sirve para `man`, `ayuda`,
// el cuaderno (J) y los botones táctiles.

export const COMMAND_DOCS = {
  pwd: { summary: "Dice en qué carpeta estás.", syntax: "pwd", example: "pwd" },
  ls: { summary: "Lista lo que hay en una carpeta. Con -a muestra también lo oculto.", syntax: "ls [-a] [carpeta]", example: "ls -a" },
  cd: { summary: "Cambia de carpeta. Con .. volvés una atrás.", syntax: "cd <carpeta>", example: "cd notas" },
  cat: { summary: "Muestra el contenido de un archivo.", syntax: "cat <archivo>", example: "cat para-lee.txt" },
  grep: { summary: "Busca una frase dentro de un archivo y muestra solo esas líneas.", syntax: "grep \"frase\" <archivo>", example: "grep \"domingo\" lee.log" },
  history: { summary: "Muestra los comandos que ya se escribieron en esta máquina.", syntax: "history", example: "history" },
  rm: { summary: "Borra un archivo. No hay papelera: lo borrado no vuelve.", syntax: "rm <archivo>", example: "rm viejo.txt" },
  man: { summary: "El manual: explica para qué sirve un comando.", syntax: "man <comando>", example: "man ls" },
};
