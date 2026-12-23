// sondagem, relógio musical do coletivo.
// 130 bpm com swing por compasso (±80ms): o nome "desync" codificado no clock.
// hierarquia rítmica estrita:
//   kick        → glow do emissor primário + minoria do plâncton
//   compasso    → lançamento das frentes de onda (com swing)
//   3/16        → delays de resposta do plâncton (no shader)
//   frase (16c) → isca abissal, reposicionamento de emissores, regen do jitter
//   4 compassos → respiração da névoa (no shader)
// nada mais pulsa.

import { browser } from "$app/environment";

export const BPM = 130;
export const BEATS_PER_SEC = BPM / 60;
export const EMITTER_COUNT = 5;

// hash determinístico, mesmo espírito do hash do glsl, cpu e gpu concordam
function hash(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// semente da sessão, o site nunca abre igual duas vezes
export const seed: [number, number] = browser
  ? [Math.random() * 97.3, Math.random() * 61.7]
  : [43.7, 17.3];

// fases em compassos; 0.375 = colcheia pontuada, o dub delay da banda
const PHASES = [0, 0.5, 0.25, 0.75, 0.375];
const AMPS = [1.0, 0.72, 0.62, 0.52, 0.42];

export interface Emitter {
  x: number; // uv 0..1
  y: number;
  phase: number; // compassos
  amp: number;
  jitter: number; // beats, ±20ms, regenerado por frase
}

export interface ClockState {
  time: number; // segundos lineares
  beat: number; // beats lineares
  swing: number; // beats, constante dentro do compasso
  kick: number; // envelope 0..1
  phrase: number; // 0..1 ao longo de 16 compassos
  emitters: Emitter[];
}

const GOLDEN = 2.399963229728653;

// âncora do emissor i na frase p: espiral de ângulo áureo em torno de
// (0.46, 0.57), nunca o centro da tela
function anchor(i: number, phraseIdx: number): [number, number] {
  const a = i * GOLDEN + hash(phraseIdx * 7.3 + i * 13.1 + seed[0]) * 1.35;
  const r =
    0.09 + 0.15 * Math.sqrt(i + hash(phraseIdx * 3.7 + i * 5.9 + seed[1]));
  return [0.46 + Math.cos(a) * r, 0.57 + Math.sin(a) * r * 0.82];
}

const t0 = browser ? performance.now() : 0;

const reducedMotion = browser
  ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
  : false;

const emitters: Emitter[] = PHASES.map((phase, i) => ({
  x: 0.46,
  y: 0.57,
  phase,
  amp: AMPS[i],
  jitter: 0,
}));

const state: ClockState = {
  time: 0,
  beat: 0,
  swing: 0,
  kick: 0,
  phrase: 0,
  emitters,
};

// amostra o relógio agora. todos os consumidores (campo, lâmina, css)
// leem a mesma origem, nada deriva.
export function sampleClock(): ClockState {
  const time = browser ? (performance.now() - t0) / 1000 : 0;
  state.time = time;

  if (reducedMotion) {
    // congela o ritmo, mantém só a deriva lenta
    state.beat = 0.3;
    state.swing = 0;
    state.kick = 0.4;
    state.phrase = 0.3;
  } else {
    const beat = time * BEATS_PER_SEC;
    const barIdx = Math.floor(beat / 4);
    state.beat = beat;
    // ±0.175 beats ≈ ±80ms, o coração do conceito: nunca cai certinho
    state.swing = (hash(barIdx * 17.7 + seed[1]) - 0.5) * 0.35;
    state.kick = Math.exp(-((beat + state.swing) % 1) * 5.5);
    state.phrase = (beat / 64) % 1;
  }

  // emissores: âncora por frase, transição suave nos 2 primeiros compassos,
  // deriva lenta por cima, banda, não sequencer
  const phraseIdx = Math.floor(state.beat / 64);
  const k = smoothstep(0, 0.125, state.phrase);
  for (let i = 0; i < EMITTER_COUNT; i++) {
    const [ax0, ay0] = anchor(i, phraseIdx - 1);
    const [ax1, ay1] = anchor(i, phraseIdx);
    const dx = 0.018 * Math.sin(state.time * 0.05 + i * 2.4 + seed[0]);
    const dy = 0.015 * Math.cos(state.time * 0.043 + i * 3.1 + seed[1]);
    emitters[i].x = ax0 + (ax1 - ax0) * k + dx;
    emitters[i].y = ay0 + (ay1 - ay0) * k + dy;
    // ±20ms em beats, por frase, cada músico atrasa diferente
    emitters[i].jitter =
      (hash(phraseIdx * 11.7 + i * 29.3 + seed[0]) - 0.5) * 0.0866;
  }

  return state;
}

export const prefersReducedMotion = reducedMotion;
