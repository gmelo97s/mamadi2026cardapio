/** Informações da casa. Um lugar só para mudar endereço, telefone, links e horário. */
export const casa = {
  nome: "Mamadi Food",
  slogan: "Comida de mãe, drink de diva.",
  rua: "Rua João Guimarães Rosa, 241",
  bairro: "Praça Roosevelt, Consolação",
  cidade: "São Paulo, SP",
  cep: "01303-030",
  lat: -23.5481395,
  lng: -46.6477009,
  /** ficha do bar no Google (conferida em 12/2026) */
  placeId: "ChIJYxLfYc1ZzpQRbPcE1AxgMTE",
  instagram: "mamadifood",
  ifood: "https://www.ifood.com.br/delivery/sao-paulo-sp/mamadi-food-consolacao/1d7dc9b1-0e05-4c75-8baf-bbdd8356e60f",
  /** WhatsApp que recebe as avaliações */
  whatsapp: "5511958984481",
  desde: 2019,
  site: "https://mamadi2026cardapio.vercel.app",
} as const;

export const links = {
  mapa: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent("Bar Mamadi Food, " + casa.rua + ", São Paulo")}&destination_place_id=${casa.placeId}`,
  ficha: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Bar Mamadi Food, " + casa.rua + ", São Paulo")}&query_place_id=${casa.placeId}`,
  avaliarGoogle: `https://search.google.com/local/writereview?placeid=${casa.placeId}`,
  instagram: `https://www.instagram.com/${casa.instagram}/`,
  ifood: casa.ifood,
  whats: (texto: string) => `https://wa.me/${casa.whatsapp}?text=${encodeURIComponent(texto)}`,
} as const;

/** Comidinhas da Mamadi: quarta a domingo, 12h às 19h (cardápio em PDF). 0 = domingo. */
export const cozinha = { dias: [3, 4, 5, 6, 0], abre: 12, fecha: 19 } as const;

/** Data e hora em São Paulo, mesmo que o celular esteja em outro fuso. */
export function agoraSP(d = new Date()) {
  const p = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(d);
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? "";
  return { dia: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(v("weekday")), hora: (Number(v("hour")) % 24) + Number(v("minute")) / 60 };
}

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];

/** Frase curta sobre as comidinhas agora. */
export function avisoCozinha(d = new Date()): { aberta: boolean; texto: string } {
  const { dia, hora } = agoraSP(d);
  const tem = (x: number) => (cozinha.dias as readonly number[]).includes(x);
  if (tem(dia) && hora >= cozinha.abre && hora < cozinha.fecha) return { aberta: true, texto: `Comidinhas saindo agora, até ${cozinha.fecha}h` };
  if (tem(dia) && hora < cozinha.abre) return { aberta: false, texto: `Comidinhas hoje, a partir das ${cozinha.abre}h` };
  let n = 1;
  while (!tem((dia + n) % 7)) n++;
  return { aberta: false, texto: `Comidinhas voltam ${n === 1 ? "amanhã" : DIAS[(dia + n) % 7]}, ${cozinha.abre}h` };
}
