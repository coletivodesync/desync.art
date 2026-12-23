// programa da desync, para anunciar um evento novo, adicione um objeto
// ao array `eventos`. eventos com data futura entram no programa; eventos
// passados descem sozinhos para o arquivo. nada mais precisa mudar.

import { base } from "$app/paths";

export type Serie = "deep" | "jungle" | "especial";

export interface DesyncEvent {
  /** data no formato iso: "2026-06-05" */
  date: string;
  serie: Serie;
  /** nome da noite, se tiver (ex: "desync convida fulano") */
  nome?: string;
  /** linha de gêneros exibida no programa */
  generos: string;
  /** artistas confirmados, na ordem do flyer */
  lineup?: string[];
  local: {
    nome: string;
    cidade: string;
    endereco?: string;
    url?: string;
  };
  entrada: "livre" | "paga";
  links?: {
    shotgun?: string;
    ra?: string;
  };
  /** caminho do flyer em static/, ex: "/flyers/05-jun.webp" */
  flyer?: string;
}

export const eventos: DesyncEvent[] = [
  {
    date: "2026-06-05",
    serie: "deep",
    generos: "hypnotic · deep · dub techno + experimental",
    local: {
      nome: "caravela cultural",
      cidade: "joão pessoa_pb",
      endereco: "av. general osório, 63, centro",
      url: "https://www.instagram.com/caravelacultural",
    },
    entrada: "livre",
    flyer: `${base}/flyers/05-jun.webp`,
  },
];

const fmtSemana = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  timeZone: "America/Fortaleza",
});

export function partesData(iso: string) {
  const d = new Date(`${iso}T12:00:00-03:00`);
  const [ano, mes, dia] = iso.split("-");
  return {
    semana: fmtSemana.format(d).replace(".", ""),
    dia,
    mes,
    ano,
    curta: `${dia}.${mes}.${ano}`,
  };
}

/** iso de hoje no fuso do eixo jp–natal */
export function hojeIso(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Fortaleza",
  }).format(new Date());
}

export function proximos(hoje: string): DesyncEvent[] {
  return eventos
    .filter((e) => e.date >= hoje)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function arquivo(hoje: string): DesyncEvent[] {
  return eventos
    .filter((e) => e.date < hoje)
    .sort((a, b) => b.date.localeCompare(a.date));
}
