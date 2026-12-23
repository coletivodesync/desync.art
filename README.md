# desync.art

website of the desync collective, nordestino electronic music, joão pessoa – natal.

a quiet charcoal interface, sidebar, hairlines, text-only program, with one
piece of art carrying all the color and motion: **descompasso**.

the same image twice, up to 80 ms apart. only the difference between the two is
shown; when they coincide, nothing is left. the image itself is grey: red, green
and blue are each late by a different amount, so every color on screen is time.
80 ms is the collective's swing. every sixteen bars the delay crosses zero, the
screen empties, and it comes back as another form. the formula under the caption
is that subtraction, with the delay of the instant.

the image is a tissue: fibres running between two points, splitting where they
spread apart, like the gills of a mushroom.

the wordmark is part of it. its red, green and blue are late by the same
amounts, the fibres bend around its letters, and sometimes it leaves the
sidebar, crosses the screen made of fibres, and goes back.

the longer you look, the more there seems to be: an eye, wings, a hand, someone
standing. nothing is drawn, the fibres only bend. sometimes a larger presence
comes close, or the view narrows into a tunnel.

visitors who ask for reduced motion get a single still frame.

## stack

- svelte 5 + sveltekit (static adapter)
- tailwind css 4
- webgl2, no libraries, for the artwork:
  - `src/lib/descompasso/stage.ts`, time: the delay, the forms, the visits
  - `src/lib/descompasso/letters.ts`, the wordmark as a relief
  - `src/lib/shaders/descompasso/diferenca.frag.glsl`, the image, minus itself
  - `src/lib/shaders/descompasso/revelacao.frag.glsl`, glow and grain

## announcing an event

edit `src/lib/data/events.ts` and add one object to `eventos`, with date, série,
lineup, venue, entrada, shotgun/ra links. future dates appear in the program;
past dates sink to the archive automatically.

## dev

```sh
bun install
bun run dev
```

## build

```sh
bun run build
```

output goes to `build/`. serve it with any static file server (caddy, nginx, etc).

## checks

```sh
bun run check   # svelte-check
bun run lint    # prettier + eslint
```

these run automatically on pre-commit via lefthook.

## deploy

pushes to `main` trigger a github actions workflow that checks, builds, and deploys to the vps via ssh.
