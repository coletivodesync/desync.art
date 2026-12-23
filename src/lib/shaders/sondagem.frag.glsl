// sondagem, sonar abissal a 130bpm que nunca bate certinho.
// som lançado na coluna d'água e lido de volta: cada compasso emite uma
// frente de onda (com swing ±80ms), a interferência construtiva acende
// plâncton bioluminescente que responde com delays de dub em 3/16.
// uMode 0 = campo fullscreen · uMode 1 = lâmina (cimática, visualiza_isso_aqui)

uniform float uTime;
uniform float uBeat;
uniform float uSwing;
uniform float uKick;
uniform float uPhrase;
uniform float uDepth;
uniform float uQuality;
uniform float uAspect;
uniform float uMode;
uniform float uFade;
uniform vec2 uSeed;
uniform vec4 uLogo; // centro.xy, raios.xy em espaço q; z <= 0 desliga
uniform vec4 uEmitters[5]; // xy em espaço q, z fase (compassos), w amplitude
uniform float uJitter[5];

varying vec2 vUv;

#define TAU 6.28318530718

// paleta abissal, o rosa do coletivo como protagonista, em pastel,
// contrastando com o teal na parede de carvão
const vec3 FOSSA = vec3(0.008, 0.016, 0.035); // #020409
const vec3 TERMO = vec3(0.024, 0.165, 0.200); // #062a33
const vec3 ROSA = vec3(1.000, 0.620, 0.790); // #ff9ec9, pastel
const vec3 LAVANDA = vec3(0.790, 0.660, 1.000); // #c9a8ff
const vec3 BIOLUZ = vec3(0.000, 0.898, 0.780); // #00e5c7
const vec3 SONAR = vec3(0.184, 0.482, 1.000); // #2f7bff
const vec3 MEDUSA = vec3(1.000, 0.176, 0.471); // #ff2d78
const vec3 ENXOFRE = vec3(1.000, 0.702, 0.000); // #ffb300

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

vec2 hash22(vec2 p) {
  float n = hash21(p);
  return vec2(n, hash21(p + n + 17.17));
}

// value noise 2d, retorno em [-1, 1]
float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
      mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
      mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
      u.y
    ) * 2.0 - 1.0;
}

// rotação de 2.3 rad entre oitavas, mata alinhamento axial
const mat2 ROT = mat2(-0.666276, 0.745705, -0.745705, -0.666276);

float fbm3(vec2 p) {
  float v = 0.5 * noise2(p);
  p = ROT * p * 2.03 + 11.3;
  v += 0.25 * noise2(p);
  p = ROT * p * 2.03 + 11.3;
  v += 0.125 * noise2(p);
  return v;
}

// voronoi f1/f2 3x3, feature points orbitando devagar
void worley(vec2 p, float t, out float f1, out float f2, out vec2 id) {
  vec2 g = floor(p);
  vec2 f = fract(p);
  f1 = 8.0;
  f2 = 8.0;
  id = vec2(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y));
      vec2 cell = g + o;
      vec2 h = hash22(cell);
      vec2 pos = o + h +
        0.10 * vec2(sin(t * 0.31 + h.x * TAU), cos(t * 0.27 + h.y * TAU));
      float d = length(f - pos);
      if (d < f1) {
        f2 = f1;
        f1 = d;
        id = cell;
      } else if (d < f2) {
        f2 = d;
      }
    }
  }
}

// neve marinha: uma camada de flocos esparsos caindo, advectados pelo warp
float snowLayer(vec2 p, float scale, float fall, float sd) {
  vec2 sp = p * scale + vec2(0.0, fall * scale);
  vec2 g = floor(sp);
  vec2 f = fract(sp);
  vec2 h = hash22(g + sd);
  vec2 pos = 0.15 + 0.7 * h;
  float alive = step(0.72, hash21(g + sd + 3.1));
  float r = 0.02 + h.x * h.x * 0.09;
  float flake = smoothstep(r, r * 0.25, length(f - pos)) * alive;
  // no kick, só uma minoria clareia
  float kickGate = step(0.7, hash21(g + sd + 5.3));
  return flake * (1.0 + uKick * 0.35 * kickGate);
}

void main() {
  vec2 uv = vUv;
  // espaço q: centrado, corrigido por aspecto, unidade = altura do viewport
  vec2 q = vec2((uv.x - 0.5) * uAspect, uv.y - 0.5);

  // ── lâmina (uMode 1): cimática monocromática, instrumento de medição ──
  if (uMode > 0.5) {
    float rr = length(q);
    float ang = atan(q.y, q.x);
    // borda lascada, lâmina de microscópio, não círculo perfeito
    float chip = noise2(vec2(ang * 2.3, 1.7) + uSeed * 3.1) * 0.028;
    float edge = rr + chip;
    float mask = smoothstep(0.46, 0.44, edge);
    float border = smoothstep(0.014, 0.0, abs(edge - 0.448));

    // chladni com modos quase-inteiros (nunca fecham), crossfade a cada 4 compassos
    float cyc4 = (uBeat + uSwing) / 16.0;
    float k4 = floor(cyc4);
    float xf = smoothstep(0.38, 0.62, fract(cyc4));
    vec2 cp = q * 9.7;
    float nA = 2.07 + floor(hash21(vec2(k4, uSeed.x)) * 4.0);
    float mA = 3.93 + floor(hash21(vec2(k4, uSeed.y)) * 3.0);
    float nB = 2.07 + floor(hash21(vec2(k4 + 1.0, uSeed.x)) * 4.0);
    float mB = 3.93 + floor(hash21(vec2(k4 + 1.0, uSeed.y)) * 3.0);
    float chA = cos(nA * cp.x) * cos(mA * cp.y) - cos(mA * cp.x) * cos(nA * cp.y);
    float chB = cos(nB * cp.x) * cos(mB * cp.y) - cos(mB * cp.x) * cos(nB * cp.y);
    float ch = mix(chA, chB, xf);
    float lines = smoothstep(0.16, 0.0, abs(ch));

    // um emissor fora de centro lendo a placa
    float d = length(q - vec2(0.02, -0.035));
    float bt = (uBeat + uSwing) * 0.25;
    float cyc = fract(bt);
    float ring = exp(-abs(d - cyc * 0.5) * 24.0) * exp(-cyc * 3.0);

    vec3 col = FOSSA * 1.4;
    col += BIOLUZ * lines * (0.28 + ring * 1.1);
    col += BIOLUZ * ring * 0.16;
    col += BIOLUZ * border * 0.55;
    col = col / (1.0 + col);
    col += (hash21(gl_FragCoord.xy + fract(uTime) * 43.1) - 0.5) * 0.010;
    gl_FragColor = vec4(col, mask);
    return;
  }

  // ── campo fullscreen (uMode 0) ────────────────────────────────────────

  // c0: warp compartilhado (termoclina), refrata tudo, nenhum anel é círculo
  vec2 w = 0.055 * vec2(
      noise2(q * 1.7 + uSeed + uTime * 0.045),
      noise2(q * 1.7 + 9.2 - uTime * 0.038)
    );
  vec2 qw = q + w;

  // porto calmo: as frentes atravessam a região do logo amortecidas
  float harbor = 1.0;
  if (uLogo.z > 0.0) {
    vec2 dl = (q - uLogo.xy) / uLogo.zw;
    harbor = 1.0 - 0.65 * smoothstep(1.4, 0.6, length(dl));
  }

  // profundidade: três atos, superfície, meia-água, fossa
  float depthAmp = mix(1.0, 0.55, smoothstep(0.2, 0.9, uDepth));
  float tOrb = uTime * mix(1.0, 0.5, uDepth); // a fossa é quase estática

  // c1: coluna d'água, luz descentrada (0.44, alto), esfriando com uDepth
  float lightX = 1.0 - 0.4 * abs(uv.x - 0.44);
  float column = pow(smoothstep(0.05, 0.95, uv.y), 1.8) * lightX;
  vec3 col = mix(FOSSA, TERMO, column * 0.55 * (1.0 - uDepth * 0.6));

  // névoa dub respirando no ciclo de 4 compassos, nada mais pulsa aqui
  float breath = 1.0 + 0.06 * sin(uBeat * 0.3927 + uSeed.x);
  float fog = fbm3(qw * 1.9 + vec2(0.0, -uTime * 0.021) + uSeed) * 0.5 + 0.5;
  fog = smoothstep(0.25, 0.85, fog) * breath;
  col = mix(col, TERMO, fog * mix(0.30, 0.10, uDepth));

  // c2: campo de sonar, uma frente por compasso, com swing e jitter por músico
  float field = 0.0;
  float energy = 0.0;
  for (int i = 0; i < 5; i++) {
    vec2 e = uEmitters[i].xy;
    float d = length(qw - e);
    float bt = (uBeat + uSwing + uJitter[i]) * 0.25 + uEmitters[i].z;
    float cyc = fract(bt);
    float env = exp(-cyc * 2.7);
    float front = cyc * 0.62;
    float width = i == 4 ? 12.0 : 22.0; // o dub delay é mais difuso
    float ring = exp(-abs(d - front) * width) * env / (1.0 + d * 2.6);
    float carrier = cos(d * 52.0 - bt * TAU * 2.0);
    float amp = uEmitters[i].w * depthAmp;
    field += carrier * ring * amp;
    energy += ring * amp;
  }
  energy *= harbor;
  // soma assinada = interferência real: cristas viram luz, nós viram filamentos escuros
  float constructive = smoothstep(0.42, 0.95, field) * harbor;
  float nodal = smoothstep(0.045, 0.0, abs(field)) * smoothstep(0.12, 0.45, energy);

  // c3: plâncton (worley), o "molecular". resposta causal, atrasada, desigual
  vec3 cellLight = vec3(0.0);
  {
    float f1;
    float f2;
    vec2 id;
    worley(qw * 5.3 + uSeed, tOrb, f1, f2, id);
    float core = smoothstep(0.42, 0.0, f1);
    float chs = hash21(id + 4.7 + uSeed);
    // 45% rosa, 25% bioluz, 20% lavanda, 8% medusa, 2% enxofre
    vec3 cellCol = chs < 0.45
      ? ROSA
      : chs < 0.70
        ? BIOLUZ
        : chs < 0.90
          ? LAVANDA
          : chs < 0.98
            ? MEDUSA
            : ENXOFRE * (0.25 + 0.75 * smoothstep(0.5, 0.9, uDepth));
    // ~35% das células são surdas, o campo nunca pisca em uníssono
    float deaf = mix(0.22, 1.0, step(0.35, hash21(id + 9.1)));
    // delay de dub por célula, quantizado em 3/16
    float delay = floor(hash21(id * 1.37 + uSeed) * 5.0) * 0.1875;
    float rEnv = exp(-fract((uBeat + uSwing) * 0.25 - delay) * 5.0);
    float flash = core * pow(clamp(energy * 1.6, 0.0, 1.0), 2.0) * rEnv * deaf;
    // minoria hash-gated acende direto no kick
    flash += core * uKick * 0.35 * step(0.82, hash21(id + 27.7));
    // membrana com aberração espectral (dois isos, franja grátis),
    // rosa por dentro, lavanda na franja
    float rim = f2 - f1;
    float membR = smoothstep(0.050, 0.012, rim);
    float membB = smoothstep(0.062, 0.020, rim);
    cellLight += cellCol * flash * 1.3 * harbor;
    cellLight += (ROSA * membR * 0.32 + LAVANDA * (membB - membR) * 0.3) *
      (0.3 + energy * 1.6);
    // os núcleos guardam um brilho pastel constante, confete em repouso
    cellLight += cellCol * core * 0.09;
    // isca abissal: uma célula rara por frase vira medusa e decai por 2 compassos
    float lureSel = step(0.968, hash21(id + floor(uBeat / 64.0) + uSeed.x));
    float lureEnv = exp(-uPhrase * 14.0);
    cellLight += MEDUSA * smoothstep(0.75, 0.0, f1) * lureSel * lureEnv * 1.5;

    // escala micro, só em qualidade alta
    if (uQuality > 0.25) {
      float g1;
      float g2;
      vec2 gid;
      worley(qw * 13.7 + uSeed * 1.7 + 31.4, tOrb * 1.3, g1, g2, gid);
      float mcore = smoothstep(0.30, 0.0, g1);
      float mdeaf = mix(0.2, 1.0, step(0.35, hash21(gid + 3.3)));
      float mdelay = floor(hash21(gid * 2.11 + uSeed) * 5.0) * 0.1875;
      float mEnv = exp(-fract((uBeat + uSwing) * 0.25 - mdelay) * 5.5);
      vec3 mcol = mix(BIOLUZ, ROSA, step(0.5, hash21(gid + 7.7)));
      cellLight += mcol * mcore * pow(clamp(energy * 1.5, 0.0, 1.0), 2.0) *
        mEnv * mdeaf * 0.5 * harbor;
    }
  }

  // c4: neve marinha, mais densa na meia-água, nada cai reto
  float snowAmp = mix(0.6, 1.25, smoothstep(0.15, 0.55, uDepth));
  vec3 snowTint = mix(SONAR, vec3(0.5, 0.6, 0.75), 0.5);
  vec3 snowCol = snowTint * snowLayer(qw, 26.0, uTime * 0.011, uSeed.x) * 0.10 * snowAmp;
  if (uQuality > 0.25) {
    snowCol += snowTint *
      snowLayer(qw * 1.13 + 7.7, 55.0, uTime * 0.019, uSeed.y) * 0.07 * snowAmp;
  }

  // c5: núcleo do kick, o thump do subwoofer, local, ~200ms
  float dk = length(qw - uEmitters[0].xy);
  float kickGlow = uKick / (1.0 + dk * dk * 42.0);

  // dois blooms pastéis errantes em contraste, rosa e teal em campos
  // opostos, como uma pintura de campo de cor, respirando em 4 compassos
  vec2 bloomPos = vec2(
    -0.16 + sin(uTime * 0.047) * 0.22,
    0.06 + cos(uTime * 0.036) * 0.14
  );
  float bloom = smoothstep(0.7, 0.0, length(qw - bloomPos));
  col += ROSA * bloom * 0.16 * breath;
  vec2 bloom2Pos = vec2(
    0.34 - sin(uTime * 0.039) * 0.18,
    -0.1 + cos(uTime * 0.051) * 0.12
  );
  float bloom2 = smoothstep(0.6, 0.0, length(qw - bloom2Pos));
  col += BIOLUZ * bloom2 * 0.08 * breath;

  // uma lavagem rosa fixa no alto, a assinatura do coletivo na água
  float wash = smoothstep(1.15, 0.0, length(qw - vec2(0.42, 0.3)));
  col += ROSA * wash * 0.05;

  // c7: composição
  col = mix(col, FOSSA * 0.5, nodal * 0.8);
  col += SONAR * energy * 0.55;
  col += mix(BIOLUZ, ROSA, 0.35) * constructive * 1.5;
  col += cellLight;
  col += snowCol;
  col += MEDUSA * kickGlow * 0.9 * harbor;
  col += vec3(0.92, 0.82, 0.88) * pow(constructive, 3.0) * 0.5; // branco-rosado só no pico

  // fossa esfria tudo
  col *= mix(vec3(1.0), vec3(0.72, 0.84, 1.04), smoothstep(0.25, 1.0, uDepth));

  // reinhard + vinheta assimétrica (0.46, 0.55) + dither = tape hiss
  col = col / (1.0 + col);
  vec2 vq = vec2((uv.x - 0.46) * uAspect, uv.y - 0.55);
  col *= 1.0 - 0.42 * clamp(dot(vq, vq) * 1.4, 0.0, 1.0);
  col += (hash21(gl_FragCoord.xy + fract(uTime) * 61.7) - 0.5) * 0.008;

  gl_FragColor = vec4(col * uFade, 1.0);
}
