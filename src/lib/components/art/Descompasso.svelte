<script lang="ts">
  import { onMount } from "svelte";
  import { press } from "$lib/descompasso/letters";
  import { createStage, type Place } from "$lib/descompasso/stage";
  import { descompasso } from "$lib/descompasso/state.svelte";

  let canvas: HTMLCanvasElement;

  onMount(() => {
    const place: Place = { x: 0, y: 0, half: 0 };
    /** quanto da obra ainda está na tela, 0..1 */
    let present = 1;
    function whereIsTheWord() {
      if (!descompasso.nome) return null;
      const art = canvas.getBoundingClientRect();
      const word = descompasso.nome.getBoundingClientRect();
      place.x = (word.left + word.width / 2 - art.left) / art.width;
      place.y = (word.top + word.height / 2 - art.top) / art.height;
      place.half = word.width / 2 / art.height;
      present = Math.min(1, Math.max(0, art.bottom / art.height));
      return place;
    }

    // quem pede menos movimento recebe um instante só: a mesma diferença, parada
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const stage = createStage(canvas, still, whereIsTheWord, (delay) => {
      descompasso.atraso = delay;
      descompasso.fresta = (delay / 80) * present;
    });
    if (!stage) return;

    const name = descompasso.nome;
    if (name) {
      press("desync", getComputedStyle(name).fontFamily).then(stage.setLetters);
    }
    const ro = new ResizeObserver(stage.resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) =>
      stage.setVisible(entry.isIntersecting),
    );
    io.observe(canvas);
    const point = (e: PointerEvent) => {
      const box = canvas.getBoundingClientRect();
      stage.point(
        (e.clientX - box.left) / box.width - 0.5,
        0.5 - (e.clientY - box.top) / box.height,
      );
    };
    window.addEventListener("pointermove", point, { passive: true });
    return () => {
      window.removeEventListener("pointermove", point);
      ro.disconnect();
      io.disconnect();
      stage.destroy();
    };
  });
</script>

<canvas bind:this={canvas} class="block h-full w-full"></canvas>
