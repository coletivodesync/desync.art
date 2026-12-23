// descompasso, a mesma imagem duas vezes, com até 80 ms entre uma e outra.
// aqui mora só o tempo: qual é o atraso agora, e o que a imagem era então.
// o desenho está em diferenca.frag.glsl.

import type { Letters } from "$lib/descompasso/letters";
import differenceFrag from "$lib/shaders/descompasso/diferenca.frag.glsl?raw";
import printFrag from "$lib/shaders/descompasso/revelacao.frag.glsl?raw";
import screenVert from "$lib/shaders/descompasso/tela.vert.glsl?raw";

const BEAT = 60 / 130;
/** o swing do coletivo: ±80 ms */
const SWING = 0.08;
/** quanto do atraso cabe a cada canal. o verde quase não atrasa: daí o magenta */
const SHARES = [0, 1, 0.24, 0.68];
/** a cada dezesseis compassos o atraso passa por zero. a imagem some e volta outra */
const ACT = 16 * 4 * BEAT;
/** segundos em que cada acontecimento fica, e o que todos levam a chegar */
const WORD_HOLD = 1.6;
const PRESENCE_HOLD = 1.1;
const TUNNEL_HOLD = 3.4;
const EVENT_FADE = 6;
/** costelas do túnel, em rad/s. cerca de uma por segundo: mais seria estrobo */
const TUNNEL_SPEED = 6.4;
const GLIMPSES = 3;
const GLIMPSE_KINDS = 5;
const GLIMPSE_LIFE = 7.5;
/** o quadro parado: meio do primeiro ato, atraso inteiro */
const STILL_TIME = ACT * 0.46;

interface Program {
  id: WebGLProgram;
  at: Record<string, WebGLUniformLocation | null>;
}

interface Form {
  /** quantas fibras saem de cada polo. longe dele, elas se dividem */
  roots: number;
  /** e o quanto se apertam: radianos por altura da tela */
  pitch: number;
  twist: number;
  sway: number;
  flow: number;
  fold: number;
  seed: [number, number];
  /** onde cada polo descansa, em frações da tela */
  poles: [number, number, number, number];
  /** o que toma a imagem no meio do ato: o nome, alguém, um túnel, ou nada */
  event: "word" | "presence" | "tunnel" | null;
  /** em que ponto do ato, 0..1 */
  when: number;
  /** até onde a presença chega. 1 seria um rosto; nunca chega lá */
  nearness: number;
}

/** algo que talvez esteja ali: olho, rosto, asas, mão, vulto */
interface Glimpse {
  turn: number;
  from: number;
  kind: number;
  /** fração da largura */
  x: number;
  y: number;
  size: number;
  tilt: number;
  strength: number;
}

/** onde o nome está escrito, visto da obra */
export interface Place {
  /** o meio dele, em frações da tela a partir do canto superior */
  x: number;
  y: number;
  /** metade da largura, em frações da altura da tela */
  half: number;
}

export interface Stage {
  resize: () => void;
  setVisible: (visible: boolean) => void;
  /** o nome passa a fazer parte da imagem */
  setLetters: (letters: Letters) => void;
  /** um dos dois polos segue quem vê, sempre atrasado. frações da tela */
  point: (x: number, y: number) => void;
  destroy: () => void;
}

function ramp(from: number, to: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function build(gl: WebGL2RenderingContext, frag: string): Program {
  const id = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, screenVert],
    [gl.FRAGMENT_SHADER, frag],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(
      shader,
      `#version 300 es\nprecision highp float;\n${source}`,
    );
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader) ?? "shader");
    }
    gl.attachShader(id, shader);
  }
  gl.linkProgram(id);
  if (!gl.getProgramParameter(id, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(id) ?? "program");
  }
  const at: Program["at"] = {};
  const total = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS) as number;
  for (let i = 0; i < total; i++) {
    const name = gl.getActiveUniform(id, i)!.name.replace("[0]", "");
    at[name] = gl.getUniformLocation(id, name);
  }
  return { id, at };
}

/** devolve null onde não há webgl2: a página segue sem a obra */
export function createStage(
  canvas: HTMLCanvasElement,
  still: boolean,
  /** lido a cada quadro: a barra não rola junto com a obra */
  whereIsTheWord: () => Place | null,
  /** milissegundos. negativo: a cópia está adiantada */
  onDelay: (delay: number) => void,
): Stage | null {
  const context = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    powerPreference: "high-performance",
  });
  if (!context) return null;
  const gl = context;

  const session = Math.floor(Math.random() * 1e9);
  // abre com a diferença já crescendo, segundos depois de um zero
  let time = still ? STILL_TIME : ACT * 0.05;
  let visible = false;
  let lost = false;
  let raf = 0;
  let last = 0;

  // o polo de quem vê: posição, velocidade, alvo e quanto ele está presente
  const guest = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    toX: 0,
    toY: 0,
    here: 0,
    seen: -1e9,
  };

  // o nome na barra, e a velocidade com que ele passa pela obra
  const word = { x: 0, y: 0, vx: 0, vy: 0, half: 0 };

  // há quanto tempo se olha. quanto mais, mais se vê
  let gaze = 0;
  let travel = 0;
  const glimpses: Glimpse[] = Array.from({ length: GLIMPSES }, () => ({
    turn: -1,
    from: 0,
    kind: 0,
    x: 0,
    y: 0,
    size: 0,
    tilt: 0,
    strength: 0,
  }));

  let act = Math.floor(time / ACT);
  let form = formOf(act);
  function formOf(index: number): Form {
    const rand = mulberry32(session + index * 7919);
    const side = index % 2 === 0 ? 1 : -1;
    const roots = 3 + Math.floor(rand() * 4);
    return {
      roots,
      pitch: 95 + rand() * 90,
      twist: roots * (0.25 + rand() * 0.8) * (rand() < 0.5 ? -1 : 1),
      sway: roots * (0.2 + rand() * 0.3),
      flow: (6.5 + rand() * 3.5) * (rand() < 0.5 ? -1 : 1),
      fold: 0.32 + rand() * 0.26,
      seed: [rand() * 40, rand() * 40],
      poles: [
        0.08 + (rand() - 0.5) * 0.2,
        (0.16 + rand() * 0.16) * side,
        0.3 + (rand() - 0.5) * 0.16,
        -(0.14 + rand() * 0.16) * side,
      ],
      event: eventOf(index, rand()),
      // o nome vem cedo, enquanto quem chegou ainda está olhando
      when: index === 0 ? 0.32 : 0.48 + rand() * 0.12,
      nearness: 0.57 + rand() * 0.16,
    };
  }

  /** o nome abre; os dois atos seguintes trazem um de cada; depois, às vezes */
  function eventOf(index: number, dice: number): Form["event"] {
    if (index === 0) return "word";
    if (index < 3) return (index + session) % 2 === 0 ? "presence" : "tunnel";
    if (dice < 0.26) return "word";
    if (dice < 0.52) return "presence";
    return dice < 0.78 ? "tunnel" : null;
  }

  /** o quanto o acontecimento do ato tomou a imagem no instante t, 0..1 */
  function during(event: Form["event"], hold: number, t: number): number {
    if (still || form.event !== event) return 0;
    const away = Math.abs(t - (act + form.when) * ACT);
    return 1 - ramp(hold, hold + EVENT_FADE, away);
  }

  /** cada vislumbre tem seu próprio ciclo; alguns não trazem nada */
  function summon(slot: number, aspect: number): Glimpse {
    const g = glimpses[slot];
    const cycle = 10.5 + slot * 2.3;
    const turn = Math.floor(time / cycle + slot * 0.37);
    if (turn === g.turn) return g;
    const rand = mulberry32(session + slot * 104729 + turn * 6151);
    g.turn = turn;
    g.from = (turn - slot * 0.37) * cycle + rand() * (cycle - GLIMPSE_LIFE);
    g.kind = Math.floor(rand() * GLIMPSE_KINDS);
    // em tela larga, longe do texto
    g.x = aspect > 1 ? -0.08 + rand() * 0.5 : (rand() - 0.5) * 0.66;
    g.y = -0.2 + rand() * 0.52;
    g.size = (0.14 + rand() * 0.13) * (aspect > 1 ? 1 : 0.75);
    g.tilt = (rand() - 0.5) * 0.8;
    g.strength = rand() < 0.3 ? 0 : 0.6 + rand() * 0.4;
    return g;
  }

  /** o atraso agora, em segundos. negativo: a cópia está adiantada */
  function delay(): number {
    if (still) return SWING;
    const u = time / ACT - act;
    const breath = Math.sin(Math.PI * u) ** 0.6;
    const early = act % 2 === 0 ? 1 : -1;
    // cada compasso erra o tempo de um jeito; cada batida abre um pouco a fresta
    const bar = time / (BEAT * 4);
    const k = bar % 1;
    const ease = k * k * (3 - 2 * k);
    const miss = (n: number) => mulberry32(session + n * 31)();
    const swing =
      miss(Math.floor(bar)) * (1 - ease) + miss(Math.floor(bar) + 1) * ease;
    const kick = Math.exp(-((time / BEAT) % 1) * 4.5);
    return SWING * early * breath * (0.58 + 0.24 * swing + 0.18 * kick);
  }

  // ── gl ──────────────────────────────────────────────────────────────────
  const moments = new Float32Array(4 * 3);
  const poles = new Float32Array(4 * 4);
  const visits = new Float32Array(4 * 4);
  const tunnels = new Float32Array(4 * 2);
  const spots = new Float32Array(4 * GLIMPSES * 4);
  const shapes = new Float32Array(GLIMPSES * 3);
  const words = new Float32Array(4 * 4);
  let eyes = 0;
  let letters: Letters | null = null;
  let relief: WebGLTexture;
  let difference: Program;
  let print: Program;
  let vao: WebGLVertexArrayObject;
  let scene: WebGLTexture;
  let target: WebGLFramebuffer;
  let sceneW = 0;
  let sceneH = 0;
  let quality = 1;

  function setup() {
    difference = build(gl, differenceFrag);
    print = build(gl, printFrag);
    vao = gl.createVertexArray();
    scene = gl.createTexture();
    target = gl.createFramebuffer();
    relief = gl.createTexture();
    sceneW = 0;
    if (letters) engrave(letters);
  }

  function clampedLinear(minFilter: number) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minFilter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  }

  function engrave({ width, height, data }: Letters) {
    gl.bindTexture(gl.TEXTURE_2D, relief);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA16F,
      width,
      height,
      0,
      gl.RGBA,
      gl.FLOAT,
      data,
    );
    clampedLinear(gl.LINEAR);
  }

  function fitScene() {
    const w = Math.max(2, Math.round(canvas.width * quality));
    const h = Math.max(2, Math.round(canvas.height * quality));
    if (w === sceneW && h === sceneH) return;
    sceneW = w;
    sceneH = h;
    gl.bindTexture(gl.TEXTURE_2D, scene);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA8,
      w,
      h,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      null,
    );
    clampedLinear(gl.LINEAR_MIPMAP_LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0,
      gl.TEXTURE_2D,
      scene,
      0,
    );
  }

  /** a página rola, o nome fica: visto da obra, é ele que anda */
  function findWord(dt: number) {
    const place = whereIsTheWord();
    if (!place) return;
    const moving = dt > 0 && word.half > 0;
    word.vx = moving ? (place.x - word.x) / dt : 0;
    word.vy = moving ? (place.y - word.y) / dt : 0;
    word.x = place.x;
    word.y = place.y;
    word.half = place.half;
  }

  /** o nome sai da barra, cresce até tomar a tela, e volta. as fibras passam a
   * correr de uma ponta à outra dele */
  function carry(i: number, t: number, back: number, aspect: number) {
    const o = i * 4;
    if (!letters || word.half === 0) {
      words[o + 3] = 0;
      return;
    }
    const out = during("word", WORD_HOLD, t);
    const homeX = (word.x - word.vx * back - 0.5) * aspect;
    const homeY = 0.5 - (word.y - word.vy * back);
    const wide = aspect > 1;
    const stageX = (wide ? aspect * 0.13 : 0) + 0.012 * Math.sin(t * 0.7);
    const stageY = 0.08 + 0.01 * Math.cos(t * 0.6);
    const full = wide ? Math.min(0.56, aspect * 0.33) : aspect * 0.43;
    words[o] = homeX + (stageX - homeX) * out;
    words[o + 1] = homeY + (stageY - homeY) * out;
    words[o + 2] = word.half * (full / word.half) ** out;
    words[o + 3] = 1 + out;
    if (out === 0) return;
    const reach = full + 0.09;
    poles[o] += (stageX - reach - poles[o]) * out;
    poles[o + 1] += (stageY - 0.05 - poles[o + 1]) * out;
    poles[o + 2] += (stageX + reach - poles[o + 2]) * out;
    poles[o + 3] += (stageY + 0.05 - poles[o + 3]) * out;
    moments[i * 3 + 1] *= 1 - 0.85 * out;
  }

  /** o estado da imagem em quatro instantes: agora e no atraso de cada canal */
  function remember(late: number) {
    const aspect = canvas.width / canvas.height;
    const [ax, ay, bx, by] = form.poles;
    eyes = Math.min(0.165, aspect * 0.2);
    const faceX = aspect > 1 ? aspect * 0.13 : 0;
    const onset = still
      ? 0
      : ramp(3, 9, gaze) * (0.45 + 0.55 * ramp(9, 70, gaze));
    for (let j = 0; j < GLIMPSES; j++) {
      const g = summon(j, aspect);
      shapes[j * 3] = g.kind;
      shapes[j * 3 + 1] = Math.cos(g.tilt);
      shapes[j * 3 + 2] = Math.sin(g.tilt);
    }
    for (let i = 0; i < 4; i++) {
      const back = late * SHARES[i];
      const t = time - back;
      moments[i * 3] = t;
      moments[i * 3 + 1] = form.twist + form.sway * Math.sin(t * 0.19);
      moments[i * 3 + 2] = form.flow * t;
      const x = bx * aspect + 0.15 * Math.cos(t * 0.19 + form.seed[1]);
      const y = by + 0.12 * Math.sin(t * 0.27 + form.seed[0]);
      const gx = (guest.x - guest.vx * back) * aspect;
      const gy = guest.y - guest.vy * back;
      poles[i * 4] = ax * aspect + 0.17 * Math.sin(t * 0.23 + form.seed[0]);
      poles[i * 4 + 1] = ay + 0.12 * Math.cos(t * 0.21 + form.seed[1]);
      poles[i * 4 + 2] = x + (gx - x) * guest.here;
      poles[i * 4 + 3] = y + (gy - y) * guest.here;

      const here = form.nearness * during("presence", PRESENCE_HOLD, t);
      const deep = during("tunnel", TUNNEL_HOLD, t);
      const quiet =
        (1 - ramp(0, 0.5, here)) *
        (1 - 0.75 * deep) *
        (1 - during("word", WORD_HOLD, t));
      carry(i, t, back, aspect);
      glimpses.forEach((g, j) => {
        const age = t - g.from;
        const o = (i * GLIMPSES + j) * 4;
        spots[o] = g.x * aspect + 0.02 * Math.sin(t * 0.5 + g.tilt * 9);
        spots[o + 1] = g.y + 0.016 * Math.cos(t * 0.43 + g.tilt * 7);
        spots[o + 2] = g.size * (1 + 0.05 * Math.sin(t * 1.3 + g.tilt * 5));
        spots[o + 3] =
          g.strength *
          ramp(0, 2.6, age) *
          (1 - ramp(GLIMPSE_LIFE - 2.6, GLIMPSE_LIFE, age)) *
          onset *
          quiet;
      });

      tunnels[i * 2] = deep;
      tunnels[i * 2 + 1] = travel - TUNNEL_SPEED * deep * back;
      if (deep > 0) {
        // um polo vem para o meio; o outro foge, na direção em que já estava
        const flee = Math.exp(3.8 * deep);
        const dx = (poles[i * 4 + 2] - poles[i * 4]) * flee;
        const dy = (poles[i * 4 + 3] - poles[i * 4 + 1]) * flee;
        poles[i * 4] += (faceX - poles[i * 4]) * deep;
        poles[i * 4 + 1] += (0.06 - poles[i * 4 + 1]) * deep;
        poles[i * 4 + 2] = poles[i * 4] + dx;
        poles[i * 4 + 3] = poles[i * 4 + 1] + dy;
        moments[i * 3 + 1] *= 1 - 0.7 * deep;
      }

      visits[i * 4 + 2] = here;
      if (here === 0) continue;
      // os dois polos se nivelam e viram olhos, e olham para quem olha
      const cx = faceX + 0.02 * Math.sin(t * 0.6);
      const cy = 0.09 + 0.012 * Math.sin(t * 0.83);
      const lookX = (gx - cx) * 0.035 * guest.here;
      const lookY = (gy - cy) * 0.035 * guest.here;
      const settle = ramp(0, 0.5, here);
      const eye = [cx - eyes, cy, cx + eyes, cy];
      for (let k = 0; k < 4; k++) {
        const to = eye[k] + (k % 2 === 0 ? lookX : lookY);
        poles[i * 4 + k] += (to - poles[i * 4 + k]) * settle;
      }
      visits[i * 4] = cx;
      visits[i * 4 + 1] = cy;
      // pisca uma vez
      const blink = (t - (act + form.when) * ACT - 0.7) / 0.1;
      visits[i * 4 + 3] = Math.exp(-blink * blink);
    }
  }

  function draw(dt = 0) {
    if (canvas.width < 2 || canvas.height < 2) return;
    fitScene();
    const index = Math.floor(time / ACT);
    if (index !== act) {
      act = index;
      form = formOf(index);
    }
    const late = delay();
    findWord(dt);
    remember(late);

    gl.bindVertexArray(vao);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, sceneW, sceneH);
    gl.useProgram(difference.id);
    gl.uniform1f(difference.at.uAspect, canvas.width / canvas.height);
    gl.uniform1f(difference.at.uPixel, 1 / sceneH);
    gl.uniform1f(difference.at.uRoots, form.roots);
    // com o nome na tela elas se apertam: letra se lê com fibra fina
    const fine = 1 + 0.45 * during("word", WORD_HOLD, time);
    gl.uniform1f(difference.at.uPitch, form.pitch * fine);
    gl.uniform1f(difference.at.uFold, form.fold);
    gl.uniform2f(difference.at.uSeed, form.seed[0], form.seed[1]);
    gl.uniform3fv(difference.at.uMoment, moments);
    gl.uniform4fv(difference.at.uPoles, poles);
    gl.uniform4fv(difference.at.uVisit, visits);
    gl.uniform1f(difference.at.uEyes, eyes);
    gl.uniform2fv(difference.at.uTunnel, tunnels);
    gl.uniform4fv(difference.at.uGlimpse, spots);
    gl.uniform3fv(difference.at.uShape, shapes);
    gl.uniform4fv(difference.at.uWord, words);
    gl.bindTexture(gl.TEXTURE_2D, relief);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(print.id);
    gl.bindTexture(gl.TEXTURE_2D, scene);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.uniform1f(print.at.uGrain, Math.floor(time * 14) % 4096);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    onDelay(late * 1000);
  }

  // ── tempo ───────────────────────────────────────────────────────────────
  let average = 0;
  let strain = 0;

  /** se a máquina não acompanha, a cena perde resolução, nunca cadência */
  function watch(elapsed: number) {
    average = average === 0 ? elapsed : average * 0.94 + elapsed * 0.06;
    strain = average > 0.022 ? strain + 1 : 0;
    if (strain < 45 || quality <= 0.4) return;
    quality = Math.max(0.4, quality * 0.8);
    strain = 0;
    average = 0;
  }

  function frame(now: number) {
    raf = 0;
    const elapsed = last === 0 ? 1 / 60 : (now - last) / 1000;
    last = now;
    const dt = Math.min(0.05, elapsed);
    time += dt;
    gaze += dt;
    travel += dt * TUNNEL_SPEED * during("tunnel", TUNNEL_HOLD, time);

    // quem vê é um dos polos; parado por um tempo, a obra o esquece
    const present = time - guest.seen < 5 ? 1 : 0;
    guest.here += (present - guest.here) * (1 - Math.exp(-dt / 1.6));
    const pull = 1 - Math.exp(-dt / 0.5);
    const nx = guest.x + (guest.toX - guest.x) * pull;
    const ny = guest.y + (guest.toY - guest.y) * pull;
    guest.vx = (nx - guest.x) / dt;
    guest.vy = (ny - guest.y) / dt;
    guest.x = nx;
    guest.y = ny;

    if (elapsed < 0.25) watch(elapsed);
    draw(dt);
    wake();
  }

  function wake() {
    if (raf !== 0 || !visible || lost || still) return;
    raf = requestAnimationFrame(frame);
  }

  function rest() {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.round(canvas.clientWidth * ratio);
    const h = Math.round(canvas.clientHeight * ratio);
    if (w < 2 || h < 2 || (w === canvas.width && h === canvas.height)) return;
    canvas.width = w;
    canvas.height = h;
    if (!lost) draw();
  }

  // celulares derrubam o contexto de abas em segundo plano
  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    rest();
  };
  const onRestored = () => {
    lost = false;
    setup();
    draw();
    wake();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);

  setup();
  resize();

  return {
    resize,
    setVisible(v) {
      visible = v;
      if (v) wake();
      else rest();
    },
    setLetters(sheet) {
      letters = sheet;
      if (lost) return;
      engrave(sheet);
      if (still) draw();
    },
    point(x, y) {
      guest.toX = x;
      guest.toY = y;
      if (guest.here < 0.01) {
        guest.x = x;
        guest.y = y;
      }
      guest.seen = time;
    },
    destroy() {
      visible = false;
      rest();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
