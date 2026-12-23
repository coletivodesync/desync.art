// por onde a obra, o nome na barra e a legenda se encontram.

export const descompasso = $state({
  /** o atraso agora, em milissegundos. negativo: a cópia está adiantada */
  atraso: 0,
  /** o quanto as cores do nome se separam, -1..1. longe da obra, nada */
  fresta: 0,
  /** o nome na página: as fibras dão a volta nele */
  nome: null as HTMLElement | null,
});
