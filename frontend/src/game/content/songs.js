// Música original de Vaciamiento, escrita como datos. Cada compás son 16 pasos:
// notas en guitarra y bajo («.» es silencio) y en la batería k = bombo,
// s = redoblante, h = platillo, x = bombo y platillo, o = redoblante y platillo.
// Los `riffs` son lo que toca el jugador en las peleas.

export const SONGS = {
  titulo: {
    bpm: 72,
    guitar: [
      "E2 . . . . . . . E2 . . . G2 . F#2 .",
      "E2 . . . . . . . C3 . . . B2 . . .",
      "E2 . . . . . . . E2 . . . G2 . F#2 .",
      "A2 . . . . . . . A#2 . . . B2 . . .",
    ],
    bass: [
      "E1 . . . . . . . E1 . . . G1 . F#1 .",
      "E1 . . . . . . . C2 . . . B1 . . .",
      "E1 . . . . . . . E1 . . . G1 . F#1 .",
      "A1 . . . . . . . A#1 . . . B1 . . .",
    ],
    drums: ["x.......s.......", "x.....k.s.......", "x.......s.......", "x.....k.s...s.s."],
  },
  barrio: {
    bpm: 84,
    clean: true,
    guitar: [
      "A2 . E3 . A3 . E3 . C3 . E3 . A3 . E3 .",
      "F2 . C3 . F3 . C3 . A2 . C3 . F3 . C3 .",
      "D3 . A3 . D4 . A3 . F3 . A3 . D4 . A3 .",
      "E2 . B2 . E3 . B2 . G#2 . B2 . E3 . . .",
    ],
    bass: [
      "A1 . . . . . . . A1 . . . . . . .",
      "F1 . . . . . . . F1 . . . . . . .",
      "D2 . . . . . . . D2 . . . . . . .",
      "E1 . . . . . . . E1 . . . . . G#1 .",
    ],
    drums: ["h...h...h...h...", "h...h...h...h...", "h...h...h...h...", "h...h...h...hhhh"],
  },
  vigilia: {
    bpm: 66,
    clean: true,
    guitar: [
      "E3 . . . . . A#3 . . . . . . . . .",
      ". . . . F3 . . . . . . . B3 . . .",
    ],
    bass: [
      "E1 . . . . . . . . . . . . . . .",
      "F1 . . . . . . . . . . . . . . .",
    ],
    drums: ["k..k............", "k..k............"],
  },
  pelea: {
    bpm: 132,
    guitar: [
      "E2 E2 . E2 . E2 G2 . E2 E2 . E2 . A2 G2 .",
      "E2 E2 . E2 . E2 G2 . C3 . B2 . A2 . G2 .",
    ],
    bass: [
      "E1 E1 . E1 . E1 G1 . E1 E1 . E1 . A1 G1 .",
      "E1 E1 . E1 . E1 G1 . C2 . B1 . A1 . G1 .",
    ],
    drums: ["x.h.o.h.xkh.o.h.", "x.h.o.h.xkh.o.os"],
    riffs: [
      "E3 . . . G3 . . . E3 . A3 . B3 . G3 .",
      "E3 . E3 . G3 . A3 . B3 . . . A3 . G3 .",
      "B3 . A3 . G3 . E3 . G3 G3 . A3 B3 . D4 .",
      "E3 E3 . G3 . A3 . B3 D4 . B3 A3 . G3 E3 .",
    ],
  },
  final: {
    bpm: 152,
    guitar: [
      "E2 E2 E2 . F2 . E2 E2 E2 . G2 . F2 . E2 .",
      "E2 E2 E2 . F2 . E2 E2 A#2 . A2 . G2 . F2 .",
    ],
    bass: [
      "E1 E1 E1 . F1 . E1 E1 E1 . G1 . F1 . E1 .",
      "E1 E1 E1 . F1 . E1 E1 A#1 . A1 . G1 . F1 .",
    ],
    drums: ["xkhkokhkxkhkokhk", "xkhkokhkxkhkosss"],
    riffs: [
      "E3 . F3 . E3 . B3 . A3 . F3 . E3 . F3 .",
      "B3 B3 . C4 . B3 A3 . F3 . E3 E3 . F3 A3 .",
      "E4 . D4 . C4 . B3 A3 . B3 . F3 . E3 E3 .",
      "E3 F3 . A3 B3 . C4 . B3 A3 . F3 E3 . E4 .",
    ],
  },
};

const NOTES = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };

export function midiOf(name) {
  const match = /^([A-G]#?)(\d)$/.exec(name);
  return match ? NOTES[match[1]] + (Number(match[2]) + 1) * 12 : null;
}

export const stepsOf = (bar) => bar.trim().split(/\s+/);
export const stepSeconds = (song) => 60 / song.bpm / 4;

// Cuántos pasos entran en cada nivel: negras, corcheas o todo.
const DENSITY = { acustico: 4, electrico: 2, distorsion: 1 };

// Las notas que tiene que tocar el jugador: cada riff se toca dos veces.
export function riffChart(song, index, level = "electrico") {
  const bar = stepsOf(song.riffs[index % song.riffs.length]);
  const every = DENSITY[level] ?? 2;
  const pitches = [...new Set(bar.map(midiOf).filter((note) => note !== null))].sort((a, b) => a - b);
  const notes = [];
  for (let repeat = 0; repeat < 2; repeat += 1) {
    bar.forEach((name, step) => {
      const midi = midiOf(name);
      if (midi === null || step % every !== 0) return;
      const lane = Math.min(2, Math.floor((pitches.indexOf(midi) / pitches.length) * 3));
      notes.push({ time: (repeat * 16 + step) * stepSeconds(song), lane, midi });
    });
  }
  return notes;
}
