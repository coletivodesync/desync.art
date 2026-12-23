// a revelação: luz somada ao carvão da página. onde não há diferença não há
// nada, nem grão, e a obra é da cor do papel em que está.
uniform sampler2D uScene;
uniform float uGrain; // inteiro: muda a cada quadro de filme

in vec2 vUv;
out vec4 color;

const vec3 CARVAO = vec3(20.0 / 255.0);

float hash(uvec2 p, uint salt) {
  uint n = p.x * 374761393u + p.y * 668265263u + salt * 2246822519u;
  n = (n ^ (n >> 13)) * 1274126177u;
  n = (n ^ (n >> 15)) * 2246822519u;
  return float(n ^ (n >> 16)) / 4294967295.0;
}

void main() {
  vec3 light = texture(uScene, vUv).rgb;
  vec3 halo =
    textureLod(uScene, vUv, 3.0).rgb * 0.45 +
    textureLod(uScene, vUv, 4.5).rgb * 0.35 +
    textureLod(uScene, vUv, 6.0).rgb * 0.35;
  light = light * 1.55 + halo * 0.55;
  light = 1.0 - exp(-light * 1.45);

  float sum = dot(light, vec3(0.34, 0.33, 0.33));
  uvec2 at = uvec2(gl_FragCoord.xy);
  uint salt = uint(uGrain) * 2u;
  float g = hash(at, salt) + hash(at, salt + 1u) - 1.0;
  light *= 1.0 + g * 0.34;
  light += g * 0.05 * smoothstep(0.0, 0.12, sum);

  color = vec4(CARVAO + max(light, 0.0) * (1.0 - CARVAO), 1.0);
}
