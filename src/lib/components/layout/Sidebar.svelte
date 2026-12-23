<script lang="ts">
  import { links } from "$lib/data/links";
  import { descompasso } from "$lib/descompasso/state.svelte";
</script>

<!-- barra lateral: wordmark, navegação, metadados, tudo pequeno, cinza,
     quieto. não tem fundo: a obra passa por trás dela -->
<header
  class="absolute inset-x-0 top-0 z-10 flex flex-col justify-between gap-6 px-6 py-6 lg:sticky lg:h-screen lg:gap-10 lg:px-7 lg:py-8"
>
  <div>
    <h1
      bind:this={descompasso.nome}
      class="nome font-planet-kosmos text-2xl"
      style:--fresta={descompasso.fresta}
    >
      <span>desync</span>
      <span aria-hidden="true">desync</span>
      <span aria-hidden="true">desync</span>
    </h1>

    <!-- navegação colada, sem respiro entre itens -->
    <nav class="mt-7 flex flex-row flex-wrap gap-x-5 lg:flex-col lg:gap-0">
      <a class="text-sm leading-6" href="#programa">programa</a>
      <a class="text-sm leading-6" href="#manifesto">manifesto</a>
      <a class="text-sm leading-6" href="#visualiza">visualiza_isso_aqui</a>
      <a class="text-sm leading-6" href="#mixes">mixes</a>
    </nav>
  </div>

  <div class="text-texto-2 space-y-6 text-xs leading-relaxed">
    <!-- no mobile o cabeçalho fica compacto: só wordmark, nav e links -->
    <p class="hidden lg:block">
      coletivo nordestino<br />
      de música eletrônica
    </p>
    <div class="flex flex-row flex-wrap gap-x-4 gap-y-1 lg:flex-col lg:gap-1">
      <a href={links.instagram} target="_blank" rel="noopener noreferrer">
        instagram
      </a>
      <a href={links.ra} target="_blank" rel="noopener noreferrer">
        resident advisor
      </a>
      <a href={links.shotgun} target="_blank" rel="noopener noreferrer">
        shotgun
      </a>
      <a href={links.soundcloud} target="_blank" rel="noopener noreferrer">
        soundcloud
      </a>
      <a href={links.github} target="_blank" rel="noopener noreferrer">
        github
      </a>
    </div>
  </div>
</header>

<style>
  /* o nome passa pela mesma conta da obra: uma cópia para cada cor, cada uma
     com o atraso que a cor tem lá (SHARES, em stage.ts). juntas, são o rosa */
  .nome {
    position: relative;
    isolation: isolate;
    width: fit-content;
    letter-spacing: -0.02em;
  }

  .nome span {
    display: block;
    color: rgb(0 163 0);
    mix-blend-mode: screen;
    transform: translateX(calc(var(--fresta) * var(--parte, 0.24) * -0.16em));
  }

  .nome span + span {
    --parte: 1;
    position: absolute;
    inset: 0;
    color: rgb(242 0 0);
    user-select: none;
  }

  .nome span + span + span {
    --parte: 0.68;
    color: rgb(0 0 196);
  }
</style>
