// descompasso, uma imagem cinza menos ela mesma, atrasada.
//
//   sen a − sen b = 2 · cos((a + b) / 2) · sen((a − b) / 2)
//
// é a mesma conta do batimento acústico: duas ondas quase iguais produzem um
// pulso que não está em nenhuma delas. vermelho, verde e azul atrasam tempos
// diferentes, então toda cor aqui é tempo. sem atraso, tudo é zero.

uniform float uAspect;
uniform float uPixel; // altura de um pixel, na unidade do desenho
uniform float uRoots; // inteiro: as fibras fecham a volta sem emenda
uniform float uPitch; // o quanto elas se apertam: radianos por altura
uniform vec2 uSeed;
uniform float uFold;
// quatro instantes: agora, r, g, b
uniform vec3 uMoment[4]; // tempo, torção, avanço
uniform vec4 uPoles[4]; // os dois pontos entre os quais tudo corre
uniform vec4 uVisit[4]; // a presença: centro, intensidade, pálpebra
uniform float uEyes; // meia distância entre os olhos
uniform vec4 uGlimpse[12]; // três vislumbres por instante: centro, tamanho, força
uniform vec3 uShape[3]; // de cada vislumbre: o que é, e a inclinação (cos, sen)
uniform vec2 uTunnel[4]; // o quanto a vista afunila, e o quanto já se andou
uniform sampler2D uLetters; // o relevo do nome: altura, inclinação, halo
uniform vec4 uWord[4]; // centro, meia largura; 1 na barra, 2 na tela toda, 0 sem nome

in vec2 vUv;
out vec4 color;

float hash(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

const mat2 TURN = mat2(0.8, 0.6, -0.6, 0.8);
// da meia largura do nome para a folha das letras (letters.ts)
const vec2 SHEET = vec2(0.375, 1.0);

float fbm(vec2 p) {
  float v = 0.6 * noise(p);
  p = TURN * p * 2.03 + 9.2;
  v += 0.28 * noise(p);
  p = TURN * p * 2.03 + 3.7;
  return v + 0.12 * noise(p);
}

/** 1 / z, com z complexo */
vec2 oneOver(vec2 z) {
  return vec2(z.x, -z.y) / max(dot(z, z), 1e-6);
}

float bump(vec2 v) {
  return exp(-dot(v, v));
}

// ── o que se pensa ver ────────────────────────────────────────────────────
// nada disto é desenhado: é só relevo que entorta as fibras, como alguém
// encostando do outro lado da membrana. quem completa é quem olha.

/** a presença inteira. unidade: meia distância entre os olhos */
float presence(vec2 f, float shut, float crown) {
  float x = sqrt(f.x * f.x + 0.003);
  float y = f.y;
  float h = 0.95 * bump(vec2(x / 1.75, (y + 0.25) / 2.3));
  // órbitas erguidas nas pontas, e o olho dentro delas
  h -= 0.85 * bump(vec2((x - 1.0) / 0.62, (y - 0.16 * (x - 1.0)) / 0.34));
  h += 0.60 * (1.0 - shut) * bump(vec2(x - 1.0, y) / 0.27);
  h += 0.44 * bump(vec2((x - 1.05) / 0.9, (y - 0.46 - 0.3 * (x - 0.7)) / 0.17));
  h += 0.62 * bump(vec2(x / 0.17, (y + 0.55) / 0.62));
  h += 0.34 * bump(vec2((x - 1.12) / 0.5, (y + 0.82) / 0.34));
  // o sorriso
  float lip = y + 1.52 - 0.26 * x * x;
  h -= 0.34 * bump(vec2(x / 0.85, lip / 0.13));
  h += 0.18 * bump(vec2(x / 0.7, (lip + 0.26) / 0.16));
  h += 0.30 * bump(vec2(x / 0.42, (y + 2.1) / 0.3));
  if (crown == 0.0) return h;
  // a coroa abre da testa para fora
  vec2 c = vec2(x, y - 0.15);
  float r = length(c);
  float a = atan(c.x, c.y);
  h += 0.32 * cos(a * 11.0) * smoothstep(1.25, 1.9, r) *
    smoothstep(3.4, 2.2, r) * smoothstep(1.9, 1.0, a);
  // o terceiro olho
  float third = length(vec2(x, y - 1.05));
  return h + 0.30 * cos(third * 17.0) * bump(vec2(third / 0.3));
}

/** um dedo: crista ao longo de um raio */
float finger(vec2 f, float angle, float from, float to) {
  vec2 d = vec2(sin(angle), cos(angle));
  float along = clamp(dot(f, d), from, to);
  return exp(-dot(f - d * along, f - d * along) / 0.0095);
}

/** um vislumbre. f vai de −1 a 1 dentro dele */
float glimpse(int kind, vec2 f) {
  float x = sqrt(f.x * f.x + 0.002);
  float y = f.y;
  if (kind == 0) {
    // um olho sozinho
    float lid = (abs(y) - 0.46 * (1.0 - x * x)) / 0.17;
    float r = length(f);
    return 0.62 * exp(-lid * lid) * smoothstep(1.15, 0.65, x) +
      0.7 * bump(f / 0.36) - 1.1 * bump(f / 0.15) +
      0.16 * cos(r * 26.0) * bump(f / 0.42);
  }
  if (kind == 1) {
    // um rosto, menor
    return presence(f * 2.3 + vec2(0.0, 0.2), 0.0, 0.0);
  }
  if (kind == 2) {
    // asas, com olhos nas asas
    vec2 w = TURN * vec2(x - 0.55, y - 0.24);
    return 0.65 * bump(vec2(x / 0.09, y / 0.55)) +
      0.8 * bump(w / vec2(0.46, 0.27)) +
      0.6 * bump(vec2((x - 0.38) / 0.28, (y + 0.42) / 0.26)) -
      1.0 * bump(vec2(x - 0.6, y - 0.26) / 0.13);
  }
  if (kind == 3) {
    // uma mão espalmada
    vec2 g = f + vec2(0.0, 0.32);
    float h = 0.75 * bump(g / vec2(0.34, 0.36));
    h = max(h, 0.85 * finger(g, -0.42, 0.2, 0.92));
    h = max(h, 0.85 * finger(g, -0.12, 0.2, 1.1));
    h = max(h, 0.85 * finger(g, 0.15, 0.2, 1.06));
    h = max(h, 0.85 * finger(g, 0.43, 0.2, 0.86));
    return max(h, 0.85 * finger(g, 1.2, 0.1, 0.72));
  }
  // um vulto de pé, com dois pontos onde estariam os olhos
  return 0.95 * bump(vec2(x / 0.25, (y - 0.5) / 0.31)) +
    0.75 * bump(vec2((x - 0.2) / 0.42, (y + 0.32) / 0.34)) +
    0.55 * bump(vec2(x / 0.4, (y + 0.85) / 0.5)) -
    0.7 * bump(vec2(x - 0.105, y - 0.54) / 0.065);
}

/** a imagem, em cinza, num instante: um tecido de fibras entre dois polos */
float image(vec2 p, int i) {
  vec3 moment = uMoment[i];
  vec4 poles = uPoles[i];
  vec4 visit = uVisit[i];
  float t = moment.x;

  // a matéria dobra devagar, sempre
  vec2 drift = vec2(t * 0.125, -t * 0.1);
  vec2 fold = vec2(
    fbm(p * 1.15 + uSeed + drift),
    fbm(p * 1.15 - uSeed.yx - drift.yx)
  ) - 0.5;
  vec2 crease = vec2(
    noise(p * 2.6 + fold * 3.0 + uSeed.yx + t * 0.19),
    noise(p * 2.6 - fold * 3.0 - uSeed + t * 0.16)
  ) - 0.5;

  const float E = 0.03;
  float here = visit.z;
  float relief = 0.0; // o quanto a membrana está empurrada
  vec2 lean = vec2(0.0); // e para que lado ela inclina
  float lit = 0.0;
  float light = 0.0;

  if (here > 0.0) {
    // o espaço se dobra ao meio: o que era acaso ganha simetria
    vec2 f = p - visit.xy;
    float side = clamp(f.x / 0.09, -1.0, 1.0);
    vec2 m = visit.xy + vec2(sqrt(f.x * f.x + 1e-4), f.y);
    vec2 even = vec2(
      fbm(m * 1.15 + uSeed + drift),
      fbm(m * 1.15 - uSeed.yx - drift.yx)
    ) - 0.5;
    vec2 fine = vec2(
      noise(m * 2.6 + even * 3.0 + uSeed.yx + t * 0.19),
      noise(m * 2.6 - even * 3.0 - uSeed + t * 0.16)
    ) - 0.5;
    fold = mix(fold, even * vec2(side, 1.0) * 0.55, here);
    crease = mix(crease, fine * vec2(side, 1.0) * 0.5, here);

    float pushed = smoothstep(0.25, 1.0, here);
    vec2 g = f / uEyes;
    float h = presence(g, visit.w, 1.0);
    lean = pushed * vec2(
      h - presence(g + vec2(E, 0.0), visit.w, 1.0),
      h - presence(g + vec2(0.0, E), visit.w, 1.0)
    ) / E;
    relief = pushed * h;
    light = 0.30 + 0.24 * relief;
    lit = 0.6 * here;
  }

  for (int j = 0; j < 3; j++) {
    vec4 spot = uGlimpse[i * 3 + j];
    vec3 shape = uShape[j];
    vec2 f = (p - spot.xy) / max(spot.z, 1e-3);
    float inside = spot.w * smoothstep(2.0, 0.9, length(f));
    if (inside <= 0.0) continue;
    f = vec2(shape.y * f.x + shape.z * f.y, shape.y * f.y - shape.z * f.x);
    int kind = int(shape.x);
    float h = glimpse(kind, f);
    lean += inside * 0.42 * vec2(
      h - glimpse(kind, f + vec2(E, 0.0)),
      h - glimpse(kind, f + vec2(0.0, E))
    ) / E;
    relief += inside * h * 0.62;
    float claim = inside * 0.5 * (1.0 - lit);
    light = mix(light, 0.33 + 0.2 * h, claim / max(lit + claim, 1e-4));
    lit += claim;
  }

  // o nome empurra a membrana por baixo: as fibras dão a volta em cada letra.
  // quando ele cresce, o resto escurece para dar lugar
  vec4 word = uWord[i];
  float dim = 1.0 - 0.6 * max(word.w - 1.0, 0.0);
  vec2 at = (p - word.xy + crease * 0.05 * word.z) / word.z * SHEET + 0.5;
  if (word.w > 0.0 && at.x > 0.0 && at.x < 1.0 && at.y > 0.0 && at.y < 1.0) {
    vec4 letters = textureLod(uLetters, at, 0.0);
    relief += letters.x * 1.15;
    lean -= letters.yz * 0.045;
    float claim = letters.w * (1.0 - lit);
    light = mix(light, 0.24 + 0.4 * letters.x, claim / max(lit + claim, 1e-4));
    lit += claim;
    dim = mix(dim, 0.1 + 1.15 * smoothstep(0.5, 0.95, letters.x), letters.w);
  }

  // o túnel: um dos polos foge para o infinito e tudo corre para o outro.
  // costelas passam por quem olha; a dobra encolhe com a distância
  float deep = uTunnel[i].x;
  // a respiração: o tecido inteiro incha e cede
  float wide = 1.0 + 0.12 * sin(t * 0.85 + uSeed.x);
  float depth = 0.0;
  vec2 toward = vec2(0.0);
  if (deep > 0.0) {
    vec2 f = p - poles.xy;
    float r = length(f) + 1e-4;
    toward = f / r;
    depth = log(r) * 6.5 - uTunnel[i].y;
    relief += deep * 0.42 * sin(depth);
    lean -= deep * 1.5 * cos(depth) * toward;
    wide = mix(wide, min(r * 1.5, 1.0) * 0.75, deep);
  }

  // perto dos polos a dobra cede, mas não some: nenhum nó é redondo
  wide *= 0.3 + 0.7 * smoothstep(0.0, 0.3, length(p - poles.xy)) *
    smoothstep(0.0, 0.3, length(p - poles.zw));
  vec2 q = p + uFold * wide * (fold * 1.5 + crease * 0.42);

  // w = log((z − a) / (z − b)): as linhas que ligam dois pontos
  vec2 za = q - poles.xy;
  vec2 zb = q - poles.zw;
  float along = 0.5 * log(max(dot(za, za), 1e-6) / max(dot(zb, zb), 1e-6));
  float around = atan(za.y, za.x) - atan(zb.y, zb.x);
  // a torção é o que desfaz o espelho; com a presença ela cede, e as fibras
  // se enrolam em volta de cada olho, uma para cada lado
  float twist = moment.y * (1.0 - here);
  float coil = 0.75 * here * uRoots;
  float rings = 0.5 * log(max(dot(za, za) * dot(zb, zb), 1e-9));
  float phase = uRoots * around + twist * along + coil * rings;

  // inclinação das fibras, exata: a derivada de w
  vec2 da = oneOver(za);
  vec2 db = oneOver(zb);
  vec2 dw = da - db;
  vec2 ds = da + db;
  vec2 slope = vec2(
    twist * dw.x + uRoots * dw.y + coil * ds.x,
    uRoots * dw.x - twist * dw.y - coil * ds.y
  );
  float density = length(slope) + 1e-5;
  vec2 dir = slope / density;

  // cada fibra tem corpo próprio. o ruído dá a volta junto com ela, sem emenda
  float lane = phase / uRoots;
  float grain = noise(
    vec2(cos(lane), sin(lane)) * 5.0 + along * vec2(0.7, -0.5) + uSeed + t * 0.07
  );

  // onde se afastam, elas se dividem, como as lamelas de um cogumelo: cada uma
  // na sua altura. no túnel a perspectiva manda, e ninguém se divide
  float level = log2(uPitch / density) + 2.2 * (grain - 0.5);
  level = mix(level, log2(uPitch * 0.3 / uRoots), max(deep, 0.5 * here));
  level = clamp(level, 0.0, 6.0);
  float many = exp2(floor(level));
  float split = smoothstep(0.15, 0.85, fract(level));

  // o que passa por elas: o avanço, o relevo, e uma onda que corre ao longo
  float pulse = relief * 5.5 - moment.z +
    1.3 * sin(along * 1.8 - t * 1.15 + grain * 7.0);
  float a = many * phase + pulse;
  float b = 2.0 * many * phase + pulse;
  float ridge = mix(cos(a), cos(b), split);
  float crest = mix(sin(a), sin(b), split);

  // a luz: cada fibra reflete um ambiente de três luzes, e o fundo é escuro.
  // onde o campo se anula não há direção: ali a superfície fica lisa
  float firm = smoothstep(0.0, 0.2 * uPitch, many * density);
  vec2 n = dir * ridge * firm * (0.62 + 0.46 * grain) +
    (fold * 1.5 + crease * 0.6) + lean * 0.3;
  float l = dot(n, vec2(-0.52, 0.85));
  float v = 0.10 + 0.42 * smoothstep(-0.15, 0.95, l);
  v += 0.85 * exp(-pow((l - 0.66) * 5.0, 2.0));
  v += 0.34 * exp(-pow((l + 0.48) * 4.5, 2.0));
  v *= 0.72 + 0.38 * crest;

  // volumes grandes: a dobra esconde e revela, uma fibra de cada vez
  float body = fbm(q * 0.95 + uSeed.yx * 1.7 + vec2(-t * 0.06, t * 0.045));
  if (deep > 0.0) {
    // no túnel a luz também corre: manchas presas às paredes
    float wall = fbm(toward * 1.5 + depth * vec2(0.13, 0.1) + uSeed);
    body = mix(body, wall + 0.07, 0.8 * deep);
  }
  body = mix(body, light, lit) + 0.26 * (grain - 0.5);
  v *= mix(0.14, 1.0, smoothstep(0.25, 0.56, body));
  v *= dim;
  // e a vista se fecha pelas bordas
  v *= mix(1.0, smoothstep(0.72, 0.20, length(p - poles.xy)), deep);

  // o que é fino demais para a tela vira cinza parado, e cinza parado some
  return v * smoothstep(2.3, 0.8, many * (1.0 + split) * density * uPixel);
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);
  float now = image(p, 0);
  vec3 late = vec3(image(p, 1), image(p, 2), image(p, 3));
  // a obra inteira é esta linha
  color = vec4(abs(now - late), 1.0);
}
