// Los diez hallazgos: casetes, libros y papeles que cuentan quién es él y qué
// fue Lobo de Chapa. Cada uno se agarra una vez y queda en el Registro.

export const FINDS = {
  "volante-primero": {
    tile: "o.flyer",
    name: "El primer volante",
    description: "Lobo de Chapa, entrada libre. Lo dibujó Mora con un marcador que se estaba secando.",
  },
  "casete-ensayo": {
    tile: "o.cassette",
    name: "Ensayo 03",
    description: "Tu letra: «el Tano entra tarde, yo también». Se escuchan las risas de los dos.",
  },
  "casete-hermetica": {
    tile: "o.cassette",
    name: "El casete de Hermética",
    description: "La cinta está remendada con esmalte. Con ese casete aprendiste tu primer riff, de oído.",
  },
  "disco-sabbath": {
    tile: "o.record",
    name: "Black Sabbath, usado",
    description: "Dejaste una seña en la disquería hace un año. Nunca pasaste a buscarlo.",
  },
  "pua-hueso": {
    tile: "o.pick",
    name: "Púa de hueso",
    description: "Gastada de un solo lado. NORA no usa púa.",
  },
  "cuerda-rota": {
    tile: "o.string",
    name: "La sexta cuerda",
    description: "Se cortó en un ensayo y dijiste «mañana la cambio». Fue el último ensayo.",
  },
  "libro-lobo": {
    tile: "o.book",
    name: "El lobo estepario",
    description: "En el margen, con tu letra: «Si no te acordás de haber escrito esto, seguí leyendo».",
  },
  "libro-metamorfosis": {
    tile: "o.book",
    name: "La metamorfosis",
    description: "Un boleto de la línea 212 marca la página. Atrás anotaste: «No le doy mis claves a nadie».",
  },
  "foto-banda": {
    tile: "o.flyer",
    name: "Foto en el café",
    description: "El Tano, vos y la guitarra roja. Mora sacó la foto y se le cruzó un dedo.",
  },
  "dibujo-mora": {
    tile: "o.flyer",
    name: "Boceto sin terminar",
    description: "Un lobo para el volante de hoy. Abajo dice: «este no te lo hago hasta que escribas un tema vos».",
  },
};

export const COLLECTIBLES = Object.keys(FINDS);
