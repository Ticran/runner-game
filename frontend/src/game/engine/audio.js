// Toda la música y los efectos se sintetizan en el navegador. Sin archivos.
// El navegador solo deja sonar después de un toque o una tecla: `unlock()`.

import { SONGS, midiOf, stepsOf, stepSeconds } from "../content/songs.js";

const AHEAD = 0.18; // cuánto se programa por adelantado

let context = null;
let master = null;
let music = null;
let effects = null;
let drive = null;
let noise = null;
let timer = 0;
let current = null; // { id, step, at }
let wanted = null;
let volume = 0.7;

const frequency = (midi) => 440 * 2 ** ((midi - 69) / 12);

function distortion(amount) {
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i += 1) {
    const x = (i * 2) / curve.length - 1;
    curve[i] = Math.tanh(x * amount);
  }
  return curve;
}

function build() {
  const Context = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
  if (!Context) return false;
  context = new Context();
  const limiter = context.createDynamicsCompressor();
  limiter.connect(context.destination);
  master = context.createGain();
  master.gain.value = volume;
  master.connect(limiter);
  music = context.createGain();
  music.gain.value = 0.5;
  music.connect(master);
  effects = context.createGain();
  effects.gain.value = 0.8;
  effects.connect(master);

  // Todas las guitarras pasan por el mismo "amplificador".
  const shaper = context.createWaveShaper();
  shaper.curve = distortion(9);
  const cabinet = context.createBiquadFilter();
  cabinet.type = "lowpass";
  cabinet.frequency.value = 2600;
  const out = context.createGain();
  out.gain.value = 0.22;
  shaper.connect(cabinet);
  cabinet.connect(out);
  out.connect(master);
  drive = shaper;

  noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
  return true;
}

function envelope(at, peak, length, destination) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(peak, at + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(destination);
  return gain;
}

function tone(type, hertz, at, length, peak, destination, detune = 0) {
  const oscillator = context.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(hertz, at);
  oscillator.detune.value = detune;
  oscillator.connect(envelope(at, peak, length, destination));
  oscillator.start(at);
  oscillator.stop(at + length + 0.02);
  return oscillator;
}

function burst(at, length, peak, type, hertz, destination) {
  const source = context.createBufferSource();
  source.buffer = noise;
  const filter = context.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = hertz;
  source.connect(filter);
  filter.connect(envelope(at, peak, length, destination));
  source.start(at, Math.random() * 0.5);
  source.stop(at + length + 0.02);
}

// Quinta de potencia: la nota y su quinta, apenas desafinadas.
function powerChord(midi, at, length, destination = drive) {
  for (const [offset, detune] of [[0, -7], [0, 7], [7, 3], [12, -3]]) {
    tone("sawtooth", frequency(midi + offset), at, length, 0.28, destination, detune);
  }
}

function pick(midi, at, length) {
  tone("triangle", frequency(midi), at, length, 0.22, music);
  tone("sine", frequency(midi + 12), at, length * 0.6, 0.06, music);
}

function drum(kind, at) {
  if (kind === "k" || kind === "x") {
    const oscillator = tone("sine", 150, at, 0.16, 0.9, music);
    oscillator.frequency.exponentialRampToValueAtTime(42, at + 0.12);
  }
  if (kind === "s" || kind === "o") {
    burst(at, 0.16, 0.45, "bandpass", 1800, music);
    tone("triangle", 190, at, 0.09, 0.3, music);
  }
  if (kind === "h" || kind === "x" || kind === "o") burst(at, 0.05, 0.16, "highpass", 7500, music);
}

function playStep(song, step, at) {
  const bar = Math.floor(step / 16);
  const index = step % 16;
  const length = stepSeconds(song);
  const guitar = midiOf(stepsOf(song.guitar[bar % song.guitar.length])[index]);
  if (guitar !== null) {
    if (song.clean) pick(guitar, at, length * 5);
    else powerChord(guitar, at, length * 1.6);
  }
  const bass = midiOf(stepsOf(song.bass[bar % song.bass.length])[index]);
  if (bass !== null) tone("sawtooth", frequency(bass), at, length * (song.clean ? 6 : 1.8), 0.16, music);
  drum(song.drums[bar % song.drums.length][index], at);
}

function schedule() {
  if (!current || !context) return;
  const song = SONGS[current.id];
  // Si la pestaña estuvo dormida no hay que recuperar lo atrasado de golpe.
  if (current.at < context.currentTime - 0.3) current.at = context.currentTime;
  while (current.at < context.currentTime + AHEAD) {
    playStep(song, current.step, current.at);
    current.step += 1;
    current.at += stepSeconds(song);
  }
}

function start(id, delay) {
  current = { id, step: 0, at: context.currentTime + 0.05 + delay };
  // Un bus nuevo corta lo que quedaba programado del tema anterior.
  const old = music;
  music = context.createGain();
  music.gain.value = 0.5;
  music.connect(master);
  old.disconnect();
  if (!timer) timer = setInterval(schedule, 40);
  schedule();
}

export function unlock() {
  if (!context && !build()) return;
  if (context.state === "suspended") context.resume();
  if (wanted && current?.id !== wanted) start(wanted, 0);
}

// `restart` vuelve al primer compás; `delay` deja una cuenta antes de entrar.
export function playSong(id, { restart = false, delay = 0 } = {}) {
  if (!SONGS[id]) return;
  wanted = id;
  if (!context || (!restart && current?.id === id)) return;
  start(id, delay);
}

export function stopMusic() {
  wanted = null;
  current = null;
  if (music) music.gain.value = 0;
}

export function setVolume(value) {
  volume = value;
  if (master) master.gain.value = value;
}

const SOUNDS = {
  dash: (now) => burst(now, 0.14, 0.3, "bandpass", 900, effects),
  hurt: (now) => {
    tone("square", 90, now, 0.22, 0.5, effects);
    burst(now, 0.2, 0.4, "lowpass", 700, effects);
  },
  stray: (now) => tone("square", 120, now, 0.1, 0.18, effects, 40),
  miss: (now) => burst(now, 0.08, 0.2, "lowpass", 400, effects),
  blow: (now) => powerChord(40, now, 0.9),
  fizzle: (now) => tone("sawtooth", 130, now, 0.4, 0.18, effects, -50),
  victory: (now) => [40, 43, 47, 52].forEach((midi, i) => powerChord(midi, now + i * 0.14, i === 3 ? 1.4 : 0.2)),
  defeat: (now) => [46, 45, 41, 40].forEach((midi, i) => tone("sawtooth", frequency(midi), now + i * 0.22, 0.4, 0.3, effects)),
  count: (now) => burst(now, 0.04, 0.5, "highpass", 3000, effects),
};

export function sound(name) {
  if (context && SOUNDS[name]) SOUNDS[name](context.currentTime + 0.005);
}

// La nota que acaba de tocar el jugador.
export function pluck(midi) {
  if (context) powerChord(midi, context.currentTime + 0.005, 0.28);
}

// Cuatro golpes de palillos para entrar a tiempo.
export function countIn(lead, bpm) {
  if (!context) return;
  const beat = 60 / bpm;
  for (let i = 1; i <= 3; i += 1) {
    const at = context.currentTime + lead - i * beat;
    if (at > context.currentTime) burst(at, 0.04, 0.45, "highpass", 3000, effects);
  }
}
