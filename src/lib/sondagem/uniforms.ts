// o campo e a lâmina rodam o MESMO shader, o site prova que a arte
// é o output da ferramenta. cada instância tem seus próprios uniforms.

import { Vector2, Vector4 } from "three";
import { EMITTER_COUNT, seed } from "./clock";

export function makeUniforms(mode: 0 | 1) {
  return {
    uTime: { value: 0 },
    uBeat: { value: 0 },
    uSwing: { value: 0 },
    uKick: { value: 0 },
    uPhrase: { value: 0 },
    uDepth: { value: 0 },
    uQuality: { value: 1 },
    uAspect: { value: 1.777 },
    uMode: { value: mode },
    uFade: { value: 0 },
    uSeed: {
      value: new Vector2(seed[0] + mode * 23.7, seed[1] + mode * 11.3),
    },
    uLogo: { value: new Vector4(0, 0, -1, 1) },
    uEmitters: {
      value: Array.from({ length: EMITTER_COUNT }, () => new Vector4()),
    },
    uJitter: { value: new Float32Array(EMITTER_COUNT) },
  };
}
