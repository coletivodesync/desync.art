<script lang="ts">
  import { links } from "$lib/data/links";
</script>

<footer
  class="border-linha text-texto-3 flex flex-col justify-between gap-2 border-t px-6 py-6 text-xs md:flex-row lg:px-10"
>
  <p>© {new Date().getFullYear()} desync, joão pessoa – natal</p>
  <a href={links.source} target="_blank" rel="noopener noreferrer">
    código-fonte ↗
  </a>
</footer>
