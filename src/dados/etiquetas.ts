import { itens, menorPreco } from "./cardapio.ts";
import type { CatId, Item } from "./tipos.ts";

/*
 * Etiquetas: a palavrinha ao lado do preço que junta itens parecidos. Tocou, aparece todo mundo que tem a ver.
 * Saem sozinhas das marcas, da descrição e das palavras de busca de cada item. A ordem da lista é a ordem de importância:
 * a primeira que serve vai na linha do cardápio; a ficha mostra até quatro.
 */
export interface Etiqueta {
  id: string;
  nome: string;
  /** o título da folha que abre: linha creme e linha laranja */
  titulo: [string, string];
  /** jeito especial de escrever em um item: "Só domingo" em vez de "Fim de semana" */
  em?: Record<string, string>;
  tem: (i: Item) => boolean;
}

const norma = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const textos = new Map(itens.map((i) => [i.id, norma([i.nome, i.desc, i.topo, i.palavras, ...(i.opcoes ?? []).flatMap((o) => o.itens)].filter(Boolean).join(" | "))]));
const fala = (re: RegExp, ...cats: CatId[]) => (i: Item) => re.test(textos.get(i.id)!) && (!cats.length || cats.includes(i.cat));
const lista = (ids: string) => { const s = new Set(ids.split(" ")); return (i: Item) => s.has(i.id); };
const marca = (...m: NonNullable<Item["marcas"]>) => (i: Item) => m.some((x) => i.marcas?.includes(x));

export const etiquetas: Etiqueta[] = [
  { id: "promo", nome: "Promo", titulo: ["Promoção", "da casa."], tem: marca("promo") },
  { id: "vegano", nome: "Vegano", titulo: ["Tem", "vegano."], em: { coxinha: "Tem vegana" }, tem: lista("lanche-vegano prato-vegano coxinha") },
  { id: "fim-de-semana", nome: "Fim de semana", titulo: ["Fim de", "semana."], em: { "churrasco-da-mamadi": "Sáb e dom", "baiao-de-dois": "Só domingo" }, tem: marca("fds", "domingo") },
  { id: "pra-dois", nome: "Serve 2", titulo: ["Pra comer", "a dois."], tem: marca("serve2") },
  { id: "carne-louca", nome: "Carne louca", titulo: ["Carne", "louca."], tem: lista("lanche-carne-louca batata-louca") },
  { id: "da-casa", nome: "Da casa", titulo: ["Só tem", "aqui."], tem: marca("da-casa") },
  { id: "bacon", nome: "Com bacon", titulo: ["Com", "bacon."], tem: fala(/\bbacon\b/) },
  { id: "calabresa", nome: "Calabresa", titulo: ["Com", "calabresa."], tem: fala(/calabresa/) },
  { id: "brasa", nome: "Na brasa", titulo: ["Direto", "da brasa."], tem: lista("espetinho prato-executivo tabua-espetinhos churrasco-da-mamadi") },
  { id: "burger", nome: "Burger", titulo: ["Mamadi", "burger."], tem: lista("burger-original burger-bacon burger-classico") },
  { id: "no-pao", nome: "No pão", titulo: ["Lanche", "no pão."], tem: lista("lanche-calabresa lanche-carne-louca lanche-pernil lanche-vegano") },
  { id: "batata", nome: "Batata", titulo: ["Tem", "batata."], tem: (i) => i.id !== "coxinha" && fala(/\bbatatas?\b|\bfritas\b/, "porcoes", "tabuas", "pratos")(i) },
  { id: "sem-carne", nome: "Sem carne", titulo: ["Sem", "carne."], tem: lista("lanche-vegano prato-vegano coxinha batata-simples mandioca-frita porcao-de-pao") },
  { id: "melancia", nome: "Melancia", titulo: ["Com", "melancia."], tem: fala(/melancia/) },
  { id: "jambu", nome: "Jambu", titulo: ["Treme", "a boca."], tem: fala(/jambu/) },
  { id: "tequila", nome: "Tequila", titulo: ["Com", "tequila."], tem: fala(/tequila/) },
  { id: "refrescante", nome: "Refrescante", titulo: ["Bem", "gelado."], tem: lista("batidao-tropical mojito cool-for-the-summer o-cha texas-hold-em soda-italiana suco-natural") },
  { id: "azedinho", nome: "Azedinho", titulo: ["Azedinho", "do bom."], tem: lista("caipirinha-viva-o-nordeste diamonds a-braba caipirinha-limao texas-hold-em toxic mojito") },
  { id: "docinho", nome: "Docinho", titulo: ["Docinho,", "docinho."], tem: lista("dangerous-woman bad-romance envolver complicated a-braba dose-licor-43 dose-bananinha-canelinha soda-italiana dose-gengibre-mel") },
  { id: "energetico", nome: "Energético", titulo: ["Pra não", "dormir."], tem: fala(/energetico/) },
  { id: "mel", nome: "Com mel", titulo: ["Leva", "mel."], tem: fala(/\bmel\b/) },
  { id: "rum", nome: "Com rum", titulo: ["Com", "rum."], tem: fala(/\brum\b/) },
  { id: "sabores", nome: "Tem sabores", titulo: ["Escolhe", "o sabor."], tem: (i) => !!i.opcoes?.some((o) => /^sabor|^recheio/i.test(o.nome)) },
  { id: "vinho", nome: "Vinho", titulo: ["Abre um", "vinho."], tem: lista("vinho-tinto vinho-rose") },
  { id: "litrao", nome: "1 litro", titulo: ["É litrão", "gelado."], tem: (i) => i.cat === "cervejas" && /\b1 L$/.test(i.un ?? "") },
  { id: "garrafa-600", nome: "600 ml", titulo: ["Garrafa", "de 600."], tem: (i) => i.cat === "cervejas" && /600/.test(i.nome) },
  { id: "latinha", nome: "Latinha", titulo: ["Pega uma", "latinha."], tem: lista("cerveja-lata skol-beats xeque-mate draft vibes monster red-bull") },
  { id: "sem-alcool", nome: "Sem álcool", titulo: ["Sem", "álcool."], tem: marca("sem-alcool") },
  { id: "ate-10", nome: "Até R$ 10", titulo: ["Até", "R$ 10."], tem: (i) => menorPreco(i) <= 1000 },
  { id: "dividir", nome: "Pra dividir", titulo: ["Pra mesa", "toda."], tem: marca("compartilhar") },
  { id: "queijo", nome: "Com queijo", titulo: ["Com muito", "queijo."], tem: fala(/queijo|cheddar|catupiry|parmesao/) },
  { id: "maracuja", nome: "Maracujá", titulo: ["Com", "maracujá."], tem: fala(/maracuja/) },
  { id: "morango", nome: "Morango", titulo: ["Com", "morango."], tem: fala(/morango/) },
  { id: "novo", nome: "Novo", titulo: ["Saiu", "agora."], tem: marca("novo") },
  { id: "cerveja", nome: "Cerveja", titulo: ["Cerveja", "gelada."], tem: (i) => i.cat === "cervejas" },
  { id: "cachaca", nome: "Cachaça", titulo: ["Boa e velha", "cachaça."], tem: fala(/cachaca/) },
  { id: "vodka", nome: "Vodka", titulo: ["Com", "vodka."], tem: fala(/vodka/) },
];

export const etiquetaPorId = new Map(etiquetas.map((e) => [e.id, e]));
/** Quem tem esta etiqueta, na ordem do cardápio. */
export const quemTem = (id: string): Item[] => { const e = etiquetaPorId.get(id); return e ? itens.filter(e.tem) : []; };
/** Como a etiqueta se chama neste item. */
export const nomeEm = (e: Etiqueta, i: Item) => e.em?.[i.id] ?? e.nome;

/* Em cada parte do cardápio, a etiqueta que mais ajuda a escolher vem na frente das outras. */
const antes: Partial<Record<CatId, string[]>> = { drinks: ["da-casa", "sabores", "refrescante", "rum", "mel"], divas: ["melancia", "tequila", "refrescante", "azedinho", "docinho"], "sem-alcool": ["energetico", "sem-alcool", "tequila"], prontos: ["vinho", "latinha"], cervejas: ["promo", "litrao", "garrafa-600", "latinha"], doses: ["jambu", "tequila", "docinho"], tabuas: ["pra-dois", "brasa", "dividir"] };
const porItem = new Map(itens.map((i) => {
  const l = etiquetas.filter((e) => e.tem(i)), a = antes[i.cat] ?? [];
  const peso = (e: Etiqueta) => { const k = a.indexOf(e.id); return e.id === "promo" ? -99 : k < 0 ? etiquetas.indexOf(e) : k - 50; };
  return [i.id, l.sort((x, y) => peso(x) - peso(y))] as const;
}));
export const etiquetasDe = (i: Item): Etiqueta[] => porItem.get(i.id)!;
