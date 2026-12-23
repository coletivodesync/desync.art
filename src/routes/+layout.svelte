<script lang="ts">
  import "./layout.css";
  import favicon from "$lib/assets/favicon.svg";

  import Sidebar from "$lib/components/layout/Sidebar.svelte";
  import Footer from "$lib/components/layout/Footer.svelte";
  let { children } = $props();
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
  <title>desync, coletivo nordestino de música eletrônica · joão pessoa – natal</title>
  <meta
    name="description"
    content="Coletivo de música eletrônica entre João Pessoa e Natal, no Nordeste. Techno hipnótico, dub, jungle e UK garage em diálogo com a tradição rítmica nordestina. Eventos, mixes e visuais ao vivo."
  />
  <meta
    property="og:title"
    content="desync, coletivo nordestino de música eletrônica"
  />
  <meta
    property="og:description"
    content="Techno hipnótico, dub, jungle e UK garage entre João Pessoa e Natal. A pista é o lugar onde a conversa acontece."
  />
  <meta property="og:type" content="website" />
  <meta name="theme-color" content="#141414" />
</svelte:head>

<div class="min-h-screen lg:grid lg:grid-cols-[230px_1fr]">
  <Sidebar />

  <div class="flex min-h-screen flex-col">
    <main class="flex-1">
      {@render children()}
    </main>
    <Footer />
  </div>
</div>
