<script lang="ts">
  import { Canvas } from "@threlte/core";
  import { onMount } from "svelte";
  import SondagemField from "./SondagemField.svelte";
  import { perf } from "$lib/sondagem/state.svelte";

  let wrapper: HTMLElement;
  let mounted = $state(false);
  let visible = $state(false);

  onMount(() => {
    mounted = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { rootMargin: "80px" },
    );
    io.observe(wrapper);
    return () => io.disconnect();
  });

  // cada tier só pode BAIXAR a resolução, nunca acima do dpr real da tela
  const deviceDpr = $derived(
    mounted && typeof window !== "undefined" ? window.devicePixelRatio : 1,
  );
  const dpr = $derived(
    Math.min(
      deviceDpr,
      perf.quality > 0.75 ? 2 : perf.quality > 0.25 ? 1.5 : 1.25,
    ),
  );
</script>

<!-- a obra: uma banda full-bleed colada na barra lateral, o único lugar da
     página com cor e movimento. o modelo berghain, uma peça de arte, o
     resto é interface -->
<div
  bind:this={wrapper}
  class="border-linha relative w-full overflow-hidden border-b"
  style="height: min(58vh, 640px); min-height: 300px;"
  role="img"
  aria-label="sondagem, visual generativo do coletivo, gerado em tempo real a 130 bpm"
>
  {#if mounted}
    <Canvas {dpr}>
      <SondagemField {visible} />
    </Canvas>
  {/if}
</div>
