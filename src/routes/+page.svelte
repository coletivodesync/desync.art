<script lang="ts">
  import Descompasso from "$lib/components/art/Descompasso.svelte";
  import { proximos, arquivo, partesData, hojeIso } from "$lib/data/events";
  import { links } from "$lib/data/links";
  import { descompasso } from "$lib/descompasso/state.svelte";

  const hoje = hojeIso();
  const programa = proximos(hoje);
  const passados = arquivo(hoje);

  const atraso = $derived(Math.round(descompasso.atraso));
</script>

<!-- a obra, a tela inteira, por trás da barra: o único lugar da página com
     cor e movimento. embaixo ela se apaga no carvão e o resto é interface -->
<section
  aria-labelledby="obra-legenda"
  class="relative flex h-svh min-h-[560px] flex-col justify-end"
>
  <div class="absolute inset-y-0 right-0 left-0 lg:-left-[230px]">
    <div
      class="h-full w-full"
      role="img"
      aria-label="descompasso: fibras de luz magenta, violeta e azul que se dobram, se dividem e às vezes desenham a palavra desync"
    >
      <Descompasso />
      <div class="obra-veu pointer-events-none absolute inset-0"></div>
    </div>
  </div>

  <div class="relative px-6 pb-16 lg:px-10">
    <p
      id="obra-legenda"
      class="text-texto max-w-lg text-sm leading-relaxed text-pretty"
    >
      <span class="text-rosa">descompasso</span> é um tecido vivo que só aparece
      fora do tempo. a mesma imagem roda duas vezes, uma até 80 milissegundos
      atrás da outra, e a gente mostra só a diferença. o que fica parado some, o
      que se mexe acende. quando as duas se encontram, tudo apaga e nasce outra
      forma. quanto mais você olha, mais coisa aparece.
    </p>
    <!-- a conta que está na tela, com o valor deste instante -->
    <p
      class="tab-mono text-texto-2 mt-3 py-1 text-xs whitespace-nowrap"
      aria-hidden="true"
    >
      f(t) − f(t {atraso < 0 ? "+" : "−"}
      {String(Math.abs(atraso)).padStart(2, "0")} ms)
    </p>
  </div>
</section>

<!-- programa -->
<section id="programa" class="px-6 pt-16 lg:px-10 lg:pt-20">
  <h2 class="label">próximos</h2>

  {#if programa.length > 0}
    <div class="border-linha mt-4 border-t">
      {#each programa as ev (ev)}
        {@const data = partesData(ev.date)}
        <article
          class="border-linha grid grid-cols-2 gap-x-6 gap-y-3 border-b py-5 md:grid-cols-12"
        >
          <div class="md:col-span-3">
            <p class="text-texto-2 text-xs">{data.semana}</p>
            <p class="tab-mono text-texto mt-1 text-lg">{data.curta}</p>
          </div>
          <div class="md:col-span-5">
            <p class="text-texto text-base font-medium">
              {ev.nome ?? `desync, ${ev.serie}`}
            </p>
            <p class="text-texto-2 mt-1 text-sm">{ev.generos}</p>
            {#if ev.lineup?.length}
              <p class="text-texto-2 mt-1 text-sm">{ev.lineup.join(", ")}</p>
            {/if}
          </div>
          <div class="md:col-span-4 md:text-right">
            <p class="text-texto text-sm">{ev.local.nome}</p>
            <p class="text-texto-2 mt-1 text-xs">
              {#if ev.local.endereco}{ev.local.endereco} · {/if}{ev.local
                .cidade}
            </p>
            <p class="text-texto-2 mt-2 text-xs">
              <!-- a noite livre é rosa, é o que devolve à comunidade -->
              <span class={ev.entrada === "livre" ? "text-rosa" : ""}>
                entrada {ev.entrada}
              </span>{#if ev.links?.shotgun}
                &nbsp;·&nbsp;<a
                  class="underline underline-offset-2"
                  href={ev.links.shotgun}
                  target="_blank"
                  rel="noopener noreferrer">shotgun ↗</a
                >{/if}{#if ev.links?.ra}
                &nbsp;·&nbsp;<a
                  class="underline underline-offset-2"
                  href={ev.links.ra}
                  target="_blank"
                  rel="noopener noreferrer">ra ↗</a
                >{/if}
            </p>
          </div>
        </article>
      {/each}
    </div>
  {:else}
    <p class="text-texto-2 border-linha mt-4 border-t pt-5 text-sm">
      nenhuma data anunciada. acompanhe no
      <a
        class="underline underline-offset-2"
        href={links.shotgun}
        target="_blank"
        rel="noopener noreferrer">shotgun ↗</a
      >
      e no
      <a
        class="underline underline-offset-2"
        href={links.ra}
        target="_blank"
        rel="noopener noreferrer">resident advisor ↗</a
      >.
    </p>
  {/if}

  {#if passados.length > 0}
    <h2 class="label mt-14">arquivo</h2>
    <ul class="border-linha mt-4 border-t">
      {#each passados as ev (ev)}
        {@const data = partesData(ev.date)}
        <li
          class="border-linha text-texto-2 flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b py-3 text-xs"
        >
          <span class="tab-mono text-texto">{data.curta}</span>
          <span>{ev.serie}</span>
          <span>{ev.generos}</span>
          <span>{ev.local.nome}, {ev.local.cidade}</span>
          {#if ev.flyer}
            <a
              class="underline underline-offset-2"
              href={ev.flyer}
              target="_blank"
              rel="noopener noreferrer">flyer ↗</a
            >
          {/if}
        </li>
      {/each}
    </ul>
  {/if}
</section>

<!-- manifesto -->
<section id="manifesto" class="px-6 pt-16 lg:px-10 lg:pt-20">
  <h2 class="label">manifesto</h2>
  <div
    class="border-linha mt-4 grid grid-cols-1 gap-10 border-t pt-8 md:grid-cols-3 md:gap-8"
  >
    <div>
      <h3 class="text-texto text-sm font-medium">
        o transe não nasceu em berlim
      </h3>
      <p class="text-texto-2 mt-3 text-sm leading-relaxed">
        a repetição que hipnotiza, o transe coletivo, o corpo que atravessa a
        noite, nada disso é invenção de berlim nem de detroit. já existia no
        coco, no maracatu, na ciranda, nos ritmos do sertão, muito antes de
        qualquer clube de techno. o techno, negro e de detroit, é parente. a
        gente trabalha esse parentesco como base honesta, não como referência
        exótica, não como enfeite.
      </p>
    </div>
    <div>
      <h3 class="text-texto text-sm font-medium">entre joão pessoa e natal</h3>
      <p class="text-texto-2 mt-3 text-sm leading-relaxed">
        base na paraíba e no rio grande do norte, diálogo em construção com
        recife e com a cena nordestina mais ampla, e com artistas brasileiros
        da diáspora que fazem o caminho inverso. residentes locais, convidados
        do brasil, nomes de fora escolhidos pela conexão com o projeto, nunca
        pelo hype.
      </p>
    </div>
    <div>
      <h3 class="text-texto text-sm font-medium">horizonte longo</h3>
      <p class="text-texto-2 mt-3 text-sm leading-relaxed">
        a gente pensa em décadas, não em temporadas. comunidade,
        infraestrutura, repertório. construção lenta, como um set que não tem
        pressa de chegar. a pista é onde a conversa acontece. cachê justo,
        produção digna. a noite livre devolve à comunidade, a noite paga vai
        sustentar a economia.
      </p>
    </div>
  </div>

  <div class="mt-10 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
    <div>
      <h3 class="text-texto text-sm font-medium">deep</h3>
      <p class="text-texto-2 mt-2 text-sm leading-relaxed">
        hypnotic techno · deep techno · dub techno. som pra afundar junto,
        grave como pressão de água funda, repetição paciente. sem pressa, sem
        destino.
      </p>
    </div>
    <div>
      <h3 class="text-texto text-sm font-medium">jungle</h3>
      <p class="text-texto-2 mt-2 text-sm leading-relaxed">
        jungle · drum &amp; bass · uk garage. ainda por vir, a mesma respiração
        com a batida quebrada, instinto antigo, caos organizado.
      </p>
    </div>
  </div>
</section>

<!-- visualiza_isso_aqui -->
<section id="visualiza" class="px-6 pt-16 lg:px-10 lg:pt-20">
  <h2 class="label">visualiza_isso_aqui</h2>
  <div class="border-linha mt-4 border-t pt-8">
    <p class="text-texto-2 max-w-2xl text-sm leading-relaxed">
      engine de visuais escrita em c++ pelo próprio coletivo, em cima dos
      nossos shaders sound-reactive. roda ao vivo em cada evento, respondendo
      ao som em tempo real, parte da experiência, não decoração.
    </p>
    <p class="tab-mono text-texto-3 mt-5 text-xs">
      c++ / opengl · shaders escritos em casa · reativo ao som em tempo real ·
      roda ao vivo na pista
    </p>
    <p class="text-texto-2 mt-5 text-sm">
      o código abre em breve no
      <a
        class="underline underline-offset-2"
        href={links.github}
        target="_blank"
        rel="noopener noreferrer">github ↗ coletivodesync</a
      >
    </p>
  </div>
</section>

<!-- mixes -->
<section id="mixes" class="px-6 py-16 lg:px-10 lg:py-20">
  <h2 class="label">mixes</h2>
  <div class="border-linha mt-4 border-t pt-8">
    <p class="text-texto-2 max-w-2xl text-sm leading-relaxed">
      sets gravados e sessões do coletivo, tudo no
      <a
        class="underline underline-offset-2"
        href={links.soundcloud}
        target="_blank"
        rel="noopener noreferrer">soundcloud ↗</a
      >. mergulho longo, sem pressa.
    </p>
    <p class="text-texto-3 mt-2 text-xs">
      (a gente finge que vai fazer uma rádio mas nada confirmado ainda)
    </p>
    <div class="border-linha mt-8 max-w-3xl border">
      <iframe
        title="desync no soundcloud"
        class="block w-full"
        height="300"
        loading="lazy"
        allow="autoplay"
        src="https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Fcoletivo-desync&color=%238f8f8f&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false&visual=false"
      ></iframe>
    </div>
  </div>
</section>
