// o relevo de uma palavra: não o desenho das letras, mas o quanto elas
// empurram a membrana, e para que lado ela inclina em volta.

export interface Letters {
  width: number;
  height: number;
  /** por ponto, de baixo para cima: altura, inclinação (x, y) e halo */
  data: Float32Array;
}

const WIDTH = 512;
const HEIGHT = 192;
/** metade da palavra, em pontos. o resto é margem para a encosta. o shader lê
 * a folha por HALF / WIDTH e HALF / HEIGHT: mudou aqui, muda SHEET lá */
const HALF = 192;

/** média móvel nas duas direções, duas vezes: quase uma gaussiana */
function blur(source: Float32Array, radius: number): Float32Array {
  let from = source;
  let to: Float32Array = new Float32Array(source.length);
  const pass = (step: number, stride: number, lines: number, count: number) => {
    for (let line = 0; line < lines; line++) {
      const start = line * stride;
      let sum = 0;
      for (let k = -radius; k < count; k++) {
        if (k + radius < count) sum += from[start + (k + radius) * step];
        if (k - radius > 0) sum -= from[start + (k - radius - 1) * step];
        if (k >= 0) to[start + k * step] = sum / (radius * 2 + 1);
      }
    }
    [from, to] = [to, from === source ? new Float32Array(source.length) : from];
  };
  for (let i = 0; i < 2; i++) {
    pass(1, WIDTH, HEIGHT, WIDTH);
    pass(WIDTH, 1, WIDTH, HEIGHT);
  }
  return from;
}

export async function press(text: string, family: string): Promise<Letters> {
  await document.fonts.load(`100px ${family}`, text);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.font = `100px ${family}`;
  const size = (100 * HALF * 2) / ctx.measureText(text).width;
  ctx.font = `${size}px ${family}`;
  ctx.textAlign = "center";
  // o meio da folha é o meio da linha de texto, como na página
  const line = ctx.measureText(text);
  const base =
    (line.fontBoundingBoxAscent - line.fontBoundingBoxDescent) / 2 + HEIGHT / 2;
  ctx.fillText(text, WIDTH / 2, base);

  const pixels = ctx.getImageData(0, 0, WIDTH, HEIGHT).data;
  const ink = new Float32Array(WIDTH * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      ink[(HEIGHT - 1 - y) * WIDTH + x] = pixels[(y * WIDTH + x) * 4 + 3] / 255;
    }
  }
  const near = blur(ink, 2);
  const far = blur(ink, 9);
  const halo = blur(ink, 17);
  const h = (x: number, y: number) => {
    const at =
      Math.min(HEIGHT - 1, Math.max(0, y)) * WIDTH +
      Math.min(WIDTH - 1, Math.max(0, x));
    return near[at] * 0.85 + far[at] * 0.25;
  };
  const data = new Float32Array(WIDTH * HEIGHT * 4);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const o = (y * WIDTH + x) * 4;
      data[o] = h(x, y);
      data[o + 1] = ((h(x + 1, y) - h(x - 1, y)) / 2) * HALF;
      data[o + 2] = ((h(x, y + 1) - h(x, y - 1)) / 2) * HALF;
      data[o + 3] = Math.min(1, halo[y * WIDTH + x] * 2.2);
    }
  }
  return { width: WIDTH, height: HEIGHT, data };
}
