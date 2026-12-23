<script lang="ts">
  import { T, useTask, useThrelte } from "@threlte/core";
  import { ShaderMaterial, PlaneGeometry } from "three";
  import vertexShader from "$lib/shaders/sondagem.vert.glsl?raw";
  import fragmentShader from "$lib/shaders/sondagem.frag.glsl?raw";
  import { sampleClock, EMITTER_COUNT } from "$lib/sondagem/clock";
  import { makeUniforms } from "$lib/sondagem/uniforms";
  import { perf, degrade } from "$lib/sondagem/state.svelte";

  let { visible = true }: { visible?: boolean } = $props();

  const { size } = useThrelte();

  const geometry = new PlaneGeometry(2, 2);
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: makeUniforms(0),
    depthWrite: false,
    depthTest: false,
  });

  let ema = 0;
  let hot = 0;

  const { start, stop } = useTask((delta) => {
    const c = sampleClock();
    const u = material.uniforms;
    const s = size.current;
    const aspect = s.height > 0 ? s.width / s.height : 1.777;

    u.uTime.value = c.time;
    u.uBeat.value = c.beat;
    u.uSwing.value = c.swing;
    u.uKick.value = c.kick;
    u.uPhrase.value = c.phrase;
    u.uAspect.value = aspect;
    u.uQuality.value = perf.quality;
    u.uFade.value = Math.min(1, c.time / 1.8);

    // a descida na coluna d'água agora é autônoma e lenta, a obra tem
    // dramaturgia própria (~13min por ciclo), não acoplada ao scroll
    u.uDepth.value = (Math.sin(c.time * 0.008) * 0.5 + 0.5) * 0.85;

    // emissores: uv de projeto → espaço q (centrado, corrigido por aspecto)
    for (let i = 0; i < EMITTER_COUNT; i++) {
      const e = c.emitters[i];
      // em qualidade baixa os dois emissores mais fracos silenciam
      const amp = perf.quality <= 0.25 && i >= 3 ? 0 : e.amp;
      u.uEmitters.value[i].set((e.x - 0.5) * aspect, e.y - 0.5, e.phase, amp);
      u.uJitter.value[i] = e.jitter;
    }

    // watchdog: frame médio acima de 20ms sustentado derruba um tier de
    // qualidade (só desce, nunca sobe)
    if (c.time > 3) {
      ema = ema === 0 ? delta : ema * 0.95 + delta * 0.05;
      hot = ema > 0.02 ? hot + 1 : 0;
      if (hot > 90 && perf.quality > 0) {
        degrade();
        hot = 0;
        ema = 0;
      }
    }
  });

  // a obra só roda quando está na parede (viewport)
  $effect(() => {
    if (visible) start();
    else stop();
  });
</script>

<T.Mesh {geometry} {material} frustumCulled={false} />
