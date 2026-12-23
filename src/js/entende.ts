import { combina } from "../dados/combina.ts";
import { casa, avisoCozinha, agoraSP, links } from "../dados/casa.ts";
import { categorias, catPorId, ehBebida, itemPorId, itens, menorPreco } from "../dados/cardapio.ts";
import type { CatId, Item, Marca } from "../dados/tipos.ts";
import { norma, som } from "./norma.ts";

/*
 * Entende o que a pessoa fala ou escreve, tudo dentro do aparelho.
 * Pega dinheiro ("trintão", "até 20 conto"), gente ("somos 4"), gosto ("docinho e gelado"),
 * o que não pode ("sem bacon"), diva ("drink da Beyoncé"), par ("o que vai bem com coxinha")
 * e monta combo de comida e bebida que cabe no bolso.
 */

export type Humor = "riso" | "sorriso" | "reta" | "triste" | "o";
export interface Combo { itens: Item[]; total: number }
export interface Resposta {
  itens: Item[];
  combos: Combo[];
  /** a frase da Mamadi: linha creme e linha laranja */
  fala: [string, string];
  humor: Humor;
  aviso?: string;
  acao?: { texto: string; href?: string; abre?: string };
}

export { norma };

const un: Record<string, number> = { dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, cincao: 5, dezao: 10, quinzao: 15 };
const dz: Record<string, number> = { vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, vintao: 20, trintao: 30, quarentao: 40, cinquentao: 50, cenzao: 100, cenzinho: 100 };

/** Troca número por extenso por algarismo: "vinte e cinco" vira "25". */
export function numeros(t: string): string {
  const p = t.split(" "), s: string[] = [];
  for (let i = 0; i < p.length; i++) {
    const w = p[i]!;
    if (w in dz) {
      let v = dz[w]!;
      while (p[i + 1] === "e" && (/^uma?$/.test(p[i + 2] ?? "") || (p[i + 2] ?? "") in un || (p[i + 2] ?? "") in dz)) { v += un[p[i + 2]!] ?? dz[p[i + 2]!] ?? 1; i += 2; }
      s.push(String(v));
      if (/ao$|inho$/.test(w)) s.push("reais");
    } else if (w in un) { s.push(String(un[w])); if (/ao$/.test(w)) s.push("reais"); }
    else s.push(w);
  }
  return s.join(" ");
}

const GRANA = "(?:reais|real|contos?|pilas?|mangos|pratas?|dinheiros?)";
function dinheiro(t: string): { min?: number; max?: number; resto: string } {
  let min: number | undefined, max: number | undefined, resto = t;
  const pega = (re: RegExp, f: (m: RegExpMatchArray) => void) => { const m = resto.match(re); if (m) { f(m); resto = resto.replace(m[0], " "); return true; } return false; };
  pega(new RegExp(`\\bentre (?:r )?(\\d+)(?: ${GRANA})? e (?:r )?(\\d+)(?: ${GRANA})?`), (m) => { min = +m[1]!; max = +m[2]!; }) ||
    pega(new RegExp(`\\b(?:mais de|acima de|a partir de) (?:r )?(\\d+)(?: ${GRANA})?`), (m) => { min = +m[1]!; }) ||
    pega(new RegExp(`\\b(?:(?:so |eu |que |tenho |gastar |custa |custe |com |por |de |ate |no maximo |menos de |abaixo de )*)(?:r )?(\\d+) ${GRANA}\\b`), (m) => { max = +m[1]!; }) ||
    pega(/\b(?:(?:ate|no maximo|menos de|abaixo de|tenho|so tenho|gastar) (?:r )?|r )(\d+)\b(?! (?:pessoas?|amig|gente|copos?|garrafas?|litr|cervejas?|cabecas?))/, (m) => { max = +m[1]!; }) ||
    pega(/\b(?:com|por) (?:r )?(\d{2,3})\b(?! (?:pessoas?|amig|gente|anos))/, (m) => { max = +m[1]!; });
  return { ...(min !== undefined ? { min } : {}), ...(max !== undefined ? { max } : {}), resto };
}

function gente(t: string): { n: number; resto: string } {
  const m = t.match(/\b(?:somos|estamos em|em|pra|para|mesa (?:de|pra|para)|entre|servir?) (\d{1,2})(?: pessoas| amig[oa]s| gente| cabecas)?\b/) ?? t.match(/\b(\d{1,2}) (?:pessoas|amig[oa]s|cabecas)\b/);
  if (m) return { n: +m[1]!, resto: t.replace(m[0], " ") };
  if (/\b(casal|nos 2|a 2|date|encontro|namorad[oa]|marido|esposa)\b/.test(t)) return { n: 2, resto: t };
  if (/\b(galera|turma|todo mundo|mesa toda|mesa inteira|grupo|amigos|amigas|familia|pessoal|bonde)\b/.test(t)) return { n: 5, resto: t };
  if (/\b(dividir|divide|compartilhar|rachar|racha|juntos|junto)\b/.test(t)) return { n: 3, resto: t };
  if (/\b(sozinh[oa]|so eu|so pra mim|individual)\b/.test(t)) return { n: 1, resto: t };
  return { n: 0, resto: t };
}

/* Conceitos: expressão → parte do cardápio, marca ou lista de itens na ordem em que devem aparecer. */
interface Ideia { re: RegExp; cats?: CatId[]; marca?: Marca; ids?: string; grupo?: "comer" | "beber"; fala?: [string, string]; humor?: Humor; /** estes vão na frente, venha o que vier */ frente?: true }
const COMER: CatId[] = ["lanches", "pratos", "porcoes", "tabuas"];
const BEBER: CatId[] = ["divas", "drinks", "copao", "cervejas", "doses", "prontos", "sem-alcool"];
const ideias: Ideia[] = [
  { re: /\b(sem alcool|zero alcool|nao alcoolic[oa]s?|sem birita|nao bebo|nao posso beber|dirigindo|to de carro|gravida|motorista)\b/, marca: "sem-alcool", fala: ["Sem álcool,", "com carinho."] },
  { re: /\b(vegan[oa]s?|vegetarian[oa]s?|veggie|sem carne|nao como carne|plant based)\b/, ids: "lanche-vegano prato-vegano coxinha batata-simples mandioca-frita porcao-de-pao", fala: ["Sem carne,", "com gosto."] },
  { re: /\b(promo|promos|promocao|promocoes|oferta|ofertas|desconto|combo|combos|rodada)\b/, marca: "promo", fala: ["Promoção", "é comigo."] },
  { re: /\b(novidades?|novo|nova|novos|novas|lancamentos?)\b/, marca: "novo", fala: ["Saiu", "agora."] },
  { re: /\b(divas?|cantoras?|musica|hits?|pop)\b/, cats: ["divas"], fala: ["Diva?", "Aqui tem 12."] },
  { re: /\b(cervejas?|brejas?|cervas?|geladas?|loiras?|chopp?|chope|beer|litrao|litroes)\b/, cats: ["cervejas"], fala: ["Tá", "trincando."] },
  { re: /\b(copao|copoes|copo grande)\b/, cats: ["copao"], fala: ["Vem", "de dois."] },
  { re: /\b3 (?:caipis?|caipirinhas?)\b/, ids: "promo-3-caipirinhas", fala: ["Leva três,", "divide."], frente: true },
  { re: /\b3 litr(?:oes|ao)\b/, ids: "promo-3-litrao promo-3-litrao-original", fala: ["Leva três,", "divide."], frente: true },
  { re: /\b(caipis?|caipirinhas?|caipiroskas?)\b/, ids: "caipirinha-viva-o-nordeste caipirinha-limao caipirinha-sabores caipilula promo-3-caipirinhas choro-da-extrema-direita", fala: ["Só mais", "uma."] },
  { re: /\b(drinks?|drinques?|coquete(?:l|is)|bons drinks)\b/, cats: ["divas", "drinks"], fala: ["Drink", "é comigo."] },
  { re: /\b(doses?|shots?|dosinha|pinga|cachaca|cachacinha|branquinha|esquenta)\b/, cats: ["doses"], fala: ["Juízo,", "hein."] },
  { re: /\b(vinhos?|wine)\b/, ids: "vinho-tinto vinho-rose", fala: ["É só", "abrir."] },
  { re: /\b(petiscos?|petiscar|porcao|porcoes|beliscar|belisco|tira gosto|tiragosto|aperitivos?|entrad(?:a|inha))\b/, cats: ["porcoes"], fala: ["Divide com", "seu irmão."] },
  { re: /\b(almoco|almocar|prato feito|pf|marmita|comida caseira|comida de mae|comidinhas?|caseir[oa]|executivo|arroz|feijao|pratos?)\b/, cats: ["pratos"], fala: ["Come", "direito."] },
  { re: /\b(lanches?|sanduiches?|sandubas?|burgers?|burguers?|hamburguer(?:es)?|hamburger|x (?:burger|burguer|bacon|salada|tudo)|xis)\b/, cats: ["lanches"], fala: ["Lava a mão", "antes."] },
  { re: /\b(tabuas?|na brasa|churrasquinho)\b/, cats: ["tabuas"], fala: ["Chama", "todo mundo."] },
  { re: /\b(muita fome|morrendo de fome|morta de fome|morto de fome|faminto|faminta|fome|larica|rango|matar a fome|encher a barriga)\b/, ids: "churrasco-da-mamadi burger-classico prato-executivo burger-bacon burger-original batata-mamadi batata-louca baiao-de-dois lanche-pernil lanche-carne-louca lanche-calabresa lanche-vegano prato-vegano", grupo: "comer", fala: ["Senta que", "eu sirvo."] },
  { re: /\b(comida|comidas|comer|jantar|janta|salgado|salgados)\b/, cats: COMER, grupo: "comer", fala: ["Senta que", "eu sirvo."] },
  { re: /\b(bebidas?|beber|tomar|bebe|sede)\b/, cats: BEBER, grupo: "beber", fala: ["Só mais", "uma."] },
  { re: /\b(doce|doces|docinh[oa]s?|adocicad[oa]|sobremesa|acucarad[oa])\b/, ids: "dangerous-woman bad-romance envolver complicated a-braba dose-licor-43 dose-bananinha-canelinha soda-italiana dose-gengibre-mel", fala: ["Docinho", "que nem eu."] },
  { re: /\b(azed[oa]|azedinh[oa]|citric[oa])\b/, ids: "caipirinha-viva-o-nordeste diamonds a-braba caipirinha-limao texas-hold-em toxic mojito", fala: ["Azedinho", "do bom."] },
  { re: /\b(refrescante|refresco|fresquinh[oa]|gelado|geladinh[oa]|calor|verao|refrescar)\b/, ids: "batidao-tropical mojito cool-for-the-summer o-cha texas-hold-em copao-gin soda-italiana suco-natural litrao-original", fala: ["Tá", "trincando."] },
  { re: /\b(fortes?|pesad[oa]|pra derrubar|ficar louc[oa]|bate forte)\b/, ids: "choro-da-extrema-direita diamonds dose-tequila-ouro whisky-master-gold dose-jambu-dreher dreher-mel-limao cuba-libre dose-51-velho-barreiro", grupo: "beber", fala: ["Juízo,", "hein."] },
  { re: /\b(leves?|levinh[oa]|fracos?|fraquinh[oa])\b/, ids: "soda-italiana suco-natural vibes skol-beats vinho-rose lanche-vegano couvert-da-mamadi prato-vegano", fala: ["Levinho,", "tá bom?"] },
  { re: /\b(picantes?|apimentad[oa]s?|pimenta|ardid[oa]s?|ardente)\b/, ids: "vogue", fala: ["Aguenta", "a pimenta?"] },
  { re: /\b(diferentes?|exotic[oa]s?|inusitad[oa]|estranh[oa]|nunca (?:tomei|comi|provei|vi)|treme|formig\w+)\b/, ids: "choro-da-extrema-direita dose-jambu-dreher vogue caipirinha-viva-o-nordeste texas-hold-em copao-sorrah couvert-da-mamadi", fala: ["Prova", "e me fala."] },
  { re: /\b(acordar|acordad[oa]|pilhad[oa]|cansad[oa]|sono|energeticos?|energia)\b/, ids: "copao-sorrah whisky-master-gold monster red-bull copo-energetico", fala: ["Acorda,", "menino."] },
  { re: /\b(crocantes?|fritura|frituras|frito|fritos|crocancia)\b/, ids: "mini-pasteis coxinha mandioca-frita batata-simples batata-cheddar-bacon batata-mamadi", fala: ["Quentinho", "e crocante."] },
  { re: /\b(ressaca|de ressaca|enjoad[oa]|passando mal)\b/, ids: "agua suco-natural agua-tonica prato-executivo", fala: ["Bebe", "água."], humor: "reta" },
  { re: /\b(romantic[oa]|date|encontro|namorad[oa]|crush)\b/, ids: "vinho-rose bad-romance tabua-dupla-2 baiao-de-dois couvert-da-mamadi", fala: ["Capricha", "nesse encontro."] },
  { re: /\b(sabado|fim de semana|final de semana|fds)\b/, ids: "churrasco-da-mamadi baiao-de-dois", fala: ["Tem", "churrasco."] },
  { re: /\bdomingo\b/, ids: "baiao-de-dois churrasco-da-mamadi", fala: ["Domingo", "tem baião."] },
  { re: /\b(surpreend\w+|surpresa|recomend\w+|indica\w*|sugere|sugest\w+|qualquer coisa|nao sei|tanto faz|escolhe|melhor|especialidade|da casa|famos[oa]|carro chefe)\b/, ids: "burger-classico batata-mamadi bad-romance caipirinha-viva-o-nordeste churrasco-da-mamadi couvert-da-mamadi", fala: ["Vai", "nesses aqui."] },
];

/* Perguntas sobre a casa. */
const casaResponde: { re: RegExp; r: () => Omit<Resposta, "itens" | "combos"> }[] = [
  { re: /\b(onde fica|endereco|como (?:chego|chegar|faco pra chegar)|rota|localizacao|qual a rua|metro mais perto)\b/, r: () => ({ fala: ["Em frente", "à Roosevelt."], humor: "sorriso", aviso: `${casa.rua}`, acao: { texto: "Me leva", href: links.mapa } }) },
  { re: /\b(ifood|entrega|entregam|delivery|em casa|motoboy|pedir de casa)\b/, r: () => ({ fala: ["Mando", "pelo iFood."], humor: "riso", acao: { texto: "Pedir no iFood", href: casa.ifood } }) },
  { re: /\b(que horas|horarios?|abre|aberto|fecha|funciona|funcionamento|ta aberto)\b/, r: () => ({ fala: ["Comidinhas", "das 12h às 19h."], humor: "sorriso", aviso: `De quarta a domingo. ${avisoCozinha().texto}.` }) },
  { re: /\b(minha conta|a conta|comanda|quanto deu|quanto ta dando|total|fechar a conta)\b/, r: () => ({ fala: ["Tá aqui", "a sua lista."], humor: "sorriso", acao: { texto: "Ver a comanda", abre: "comanda" } }) },
  { re: /\b(avaliar|avaliacao|reclamar|reclamacao|elogiar|elogio|nao gostei|falar com (?:o |a )?(?:dono|dona|gerente))\b/, r: () => ({ fala: ["Fala", "a verdade."], humor: "sorriso", acao: { texto: "Avaliar", href: "/#nota" } }) },
  { re: /\b(wi ?fi|senha|banheiro|reserva|reservar|aniversario|estacionamento|pet|cachorro|aceita (?:cartao|pix|vale)|vale refeicao|pix|cartao)\b/, r: () => ({ fala: ["Essa é com", "a equipe."], humor: "reta", aviso: "Pergunta pra quem tá no balcão." }) },
  { re: /\b(te amo|amo voce|casa comigo|linda|maravilhosa)\b/, r: () => ({ fala: ["Eu amo", "meus Mamores."], humor: "riso" }) },
  { re: /\b(obrigad[oa]|valeu|brigad[oa]|tmj)\b/, r: () => ({ fala: ["Imagina,", "meus Mamores."], humor: "riso" }) },
];

/* Nome em inglês e marca, do jeito que o microfone escreve quando a gente fala com o nosso sotaque.
   Lista tirada de pedidos falados em voz alta, com barulho de bar, e do que o reconhecedor devolveu. */
const ouvidos: [RegExp, string][] = ([
  ["b[ea]d[ei]? (?:rom[ae]n[cs][ei]s?|romans?|romes)|b[eia]b[ei] romance|ideia de romance", "bad romance"],
  ["vogu?i|voguei|voge|vog|vou gui|voguem?", "vogue"],
  ["d[ae]i?n[gj]e?r[aeo]\\w*(?: (?:h?uman\\w*|uma|uman|homem|woman|umano))?", "dangerous woman"],
  ["a ?brava|brava|abraba", "a braba"],
  ["texas? (?:hol\\w*|fold|ro\\w+|old\\w*)(?: (?:em|them|ing))?", "texas hold em"],
  ["envolv\\w+", "envolver"],
  ["toxi\\w+|tocsi\\w+", "toxic"],
  ["compli(?:c|qu)\\w*(?: te\\w*)?", "complicated"],
  ["(?:cool|cul|kul|cu|que o) fo\\w*(?: (?:the|de|da|do|di|o))?(?: (?:s[ao]m\\w*|sum\\w*|same|ame))?|(?:the )?summer|samer", "cool for the summer"],
  ["d(?:ia|ai|aia)m[aou]n\\w*", "diamonds"],
  ["mocha", "o cha"],
  ["b(?:ey?|i) ?on[cs][ei]\\w*|bionci", "beyonce"], ["l[ea][iy]?d[iey] ga\\w*|lei de (?:gaga|gada|guarde)", "lady gaga"], ["r[hi]+ ?an+a", "rihanna"],
  ["brit(?:n\\w+|anica)", "britney"], ["pab[lo]\\w*(?: v?\\w*tt?ar)?", "pabllo vittar"], ["arian[ae]? grand[ei]", "ariana grande"],
  ["ca[ip]+[ei]? ?(?:pi)?lula|pilula", "caipilula"], ["cai?p[ei]?[rl]\\w*nh?a|caipira", "caipirinha"], ["cai?p[ei]?[rl]\\w*nh?as", "caipirinhas"],
  ["mo(?:rr?|h|g)ito|murr?ito", "mojito"], ["cuba li[bv]r[ei]", "cuba libre"],
  ["dre(?:h?er|ia|ie?r|ye?r|a)|drerr?er|dre her", "dreher"], ["poupao|cupao|capao|copon", "copao"], ["gim|jin|jim|ginho|djin", "gin"], ["sor+ah?", "sorrah"],
  ["[mn]itrao|litr[ao]n|litrau|li trao", "litrao"], ["[mn]itroes|litrons", "litroes"],
  ["ba?brah?ma|bh?rama|brahms", "brahma"], ["am[ie]?stel+|hamster", "amstel"], ["bud[ei]?|b[ua]d[ei]? ?(?:w|v|u)\\w*[sz]er", "budweiser"],
  ["[ei]?s[cq]u?ol ?(?:be?[ai]?[dt]?s|bi\\w+)|colbea\\w*|skol bi\\w*", "skol beats"], ["escola|iscola|[ei]?scol|iskol|das colas", "skol"], ["bit[sz]", "beats"],
  ["[hr][ae]i?n[ei]?(?:k|c|qu)\\w*|[hr][ae]ine (?:aqui|quem|ken|que)", "heineken"], ["[aei]+[sz]+[ei](?:n|m) ?ba\\w*|mais em banco?", "eisenbahn"],
  ["lon[gq]?(?:ue|a|i)? ?ne\\w*", "long neck"], ["50 (?:1|um|mil)", "51"], ["de cor 43|licou?r 43", "licor 43"], ["vinho r[ou][sz]\\w*", "vinho rose"],
  ["dr[ae]ft?i?", "draft"], ["(?:ch?e(?:ck?|que|k)|xeque|shek) ?mate", "xeque mate"], ["va?ib[ei]s?", "vibes"], ["monst\\w+", "monster"], ["r[ea]d[ei]? ?bu\\w*", "red bull"],
  ["c(?:u|o|ou|on)ver\\w*", "couvert"], ["caixinha|cochinha", "coxinha"], ["espertinhos?", "espetinho"], ["ched\\w*", "cheddar"], ["(?:a )?(?:mama(?:de|d|do|da|dy| di| de|din?ha)|amadia?)", "mamadi"],
] as [string, string][]).map(([re, por]) => [new RegExp(`\\b(?:${re})\\b`, "g"), por]);
/** Conserta o que o microfone costuma ouvir torto. */
export const apruma = (t: string) => ouvidos.reduce((x, [re, por]) => x.replace(re, por), t);

const para = new Set("de da do das dos com e o a os as um uma uns umas pra para pro pros que quero queria queremos gostaria algo alguma algum alguns ate coisa coisas tem tenho voce voces vc me mostra mostre ver opcao opcoes no na nos nas em por favor bem muito bom boa bons boas gostoso gostosa delicioso tipo so ai hoje agora aqui la isso esse essa quais qual como pode ser mais menos to tou estou ta ou r reais real conto contos pila preco valor custa pessoa pessoas oi ola mamadi bar cardapio menu quer pedir peco pede traz traga manda desce vai vou vamos da um posso comprar gastar outro outra meu minha seu sua eu a gente gente somos sou e nao sei fala oque q pq porque quando sem nada tomar beber comer comida bebida bebidas comidas fome sede barato baratinho barata baratos cara caro cada cabe grana dinheiro tudo junto juntos melhor nosso nossa serve servir gosto gosta sabor feito feita dia noite tarde manha era foi ne tambem dividir galera turma casal amigos amigas grupo inteira meia vontade afim fim".split(" "));
const troca: Record<string, string[]> = { fritas: ["batata"], batatinha: ["batata"], aipim: ["mandioca"], macaxeira: ["mandioca"], espeto: ["espetinho"], espetos: ["espetinho"], refri: ["refrigerante"], guarana: ["refrigerante"], vodca: ["vodka"], uisque: ["whisky"], wisky: ["whisky"], saque: ["sake"], mexerica: ["tangerina"], bergamota: ["tangerina"], mirtilo: ["blueberry"], pastel: ["pasteis"], pastelzinho: ["pasteis"], file: ["contra"], bud: ["budweiser"], anita: ["anitta"], pablo: ["pabllo"], beyonce: ["beyonce"], queijinho: ["queijo"], linguicinha: ["linguica"], porco: ["pernil"], camarao: [], peixe: [] };
/* o ingrediente e tudo que é da mesma família: "sem queijo" também tira cheddar e catupiry */
const familia: Record<string, RegExp> = { queijo: /queijo|cheddar|catupiry|parmesao|coalho/, porco: /bacon|calabresa|linguica|pernil|porco/, carne: /carne|burger|contra file|churrasco|bacon|calabresa|linguica|pernil|frango|tabua|sardela/, frango: /frango|coxinha/, leite: /queijo|cheddar|catupiry|parmesao|coalho/, lactose: /queijo|cheddar|catupiry|parmesao|coalho|burger/, gluten: /pao|burger|lanche|pastel|pasteis|coxinha|cerveja|litrao|couvert|farofa/, ovo: /maionese|suspiro|burger|lanche/, vodka: /vodka|caipiroska/, cachaca: /cachaca|jambu|\b51\b|velho barreiro|kariri/, gengibre: /gengibre/, limao: /limao/, energetico: /energetic|monster|red bull/ };

interface Ficha { i: Item; nome: string[]; palavras: string[]; ops: string[]; desc: string[]; tudo: string; sons: string[] }
const quebra = (s: string) => norma(s).split(" ").filter(Boolean);
const fichas: Ficha[] = itens.map((i) => {
  const ops = (i.opcoes ?? []).flatMap((o) => o.itens).join(" ");
  const f = { i, nome: quebra(i.nome), palavras: quebra(i.palavras.replace(/\|/g, " ")), ops: quebra(ops), desc: quebra([i.desc, i.topo, i.diva?.artista, catPorId.get(i.cat)?.nome].filter(Boolean).join(" ")) };
  return { ...f, tudo: norma([i.nome, i.desc, i.topo, i.palavras.replace(/\|/g, " ")].filter(Boolean).join(" ")), sons: [...new Set([...f.nome, ...f.palavras, ...f.ops, ...quebra(i.diva?.artista ?? "")].filter((w) => w.length >= 4 && !para.has(w)).map(som))] };
});

function distancia(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let ant = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const at = [i];
    for (let j = 1; j <= b.length; j++) at[j] = Math.min(ant[j]! + 1, at[j - 1]! + 1, ant[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    ant = at;
  }
  return ant[b.length]!;
}
const raiz = (w: string) => w.replace(/(oes|aes)$/, "ao").replace(/(is)$/, "il").replace(/s$/, "");

function pesoPalavra(f: Ficha, w: string, solto: boolean): number {
  const r = raiz(w);
  const bate = (l: string[]) => l.some((x) => x === w || raiz(x) === r);
  const comeca = (l: string[]) => w.length >= 4 && l.some((x) => x.startsWith(w) || (x.length >= 5 && w.startsWith(x)));
  if (bate(f.nome)) return 10;
  if (bate(f.palavras)) return 8;
  if (bate(f.ops)) return 7;
  if (bate(f.desc)) return 6;
  if (comeca(f.nome) || comeca(f.palavras) || comeca(f.ops) || comeca(f.desc)) return 4;
  if (familia[r]?.test(f.tudo)) return 5;
  if (solto && w.length >= 4 && !FALTA.test(w)) {
    // parecido na escrita ou no som
    if (w.length >= 5) { const m = w.length >= 8 ? 2 : 1; if ([...f.nome, ...f.palavras, ...f.ops].some((x) => x.length >= 4 && distancia(w, x, m) <= m)) return 3; }
    const k = som(w), m = k.length >= 8 ? 2 : k.length >= 4 ? 1 : 0;
    if (f.sons.some((x) => x === k)) return 3.5;
    if (m && f.sons.some((x) => x.length >= 4 && distancia(k, x, m) <= m)) return 2.5;
  }
  return 0;
}

const centavos = (n: number) => n * 100;
const cabe = (i: Item, min?: number, max?: number) => { const ps = i.variantes ? i.variantes.map((v) => v.preco) : [i.preco ?? 0]; return ps.some((p) => (max === undefined || p <= centavos(max)) && (min === undefined || p >= centavos(min))); };
const acessorio = (i: Item) => /^(extra-|maionese|copo-|gelo-|shot-)/.test(i.id);
const refeicao = (i: Item) => !ehBebida(i) && !/^(extra-|maionese|porcao-de-pao)/.test(i.id);
const gole = (i: Item) => ehBebida(i) && !/^(copo-|gelo-|shot-)/.test(i.id);

/** Comida + bebida que cabem no dinheiro, da combinação mais caprichada para a mais simples. */
export function combos(max: number, n = 1, serve: (i: Item) => boolean = () => true): Combo[] {
  const div = n >= 2;
  const c = itens.filter((i) => refeicao(i) && serve(i) && (div ? i.marcas?.includes("compartilhar") || i.marcas?.includes("serve2") : ["lanches", "pratos"].includes(i.cat) && !i.marcas?.includes("serve2")));
  const b = itens.filter((i) => gole(i) && serve(i) && !i.confirmar && (div ? i.marcas?.includes("compartilhar") || i.cat === "cervejas" : i.cat !== "cervejas" || /long|lata|600/.test(i.id)));
  const todos = c.flatMap((x) => b.map((y) => ({ itens: [x, y], total: menorPreco(x) + menorPreco(y) }))).filter((k) => k.total <= centavos(max)).sort((p, q) => q.total - p.total);
  const s: Combo[] = [], usados = new Set<string>();
  for (const k of todos) { if (k.itens.some((i) => usados.has(i.id))) continue; k.itens.forEach((i) => usados.add(i.id)); s.push(k); if (s.length === 3) break; }
  return s;
}

const OI = /^(oi+|ola|opa|e ai|eai|bom dia|boa tarde|boa noite|tudo bem|alo|salve|oi mamadi|ola mamadi)( tudo bem| mamadi| mae)*$/, MAE = /^(mae|mamae|mamadi)$/;
/* O que o povo pede em bar e aqui não tem. Serve para a Mamadi saber que ouviu certo. */
const FALTA = /\b(sushi|temaki|sashimi|pizzas?|picanha|feijoada|acai|sorvetes?|macarrao|macarronada|lasanha|saladas?|camarao|camaroes|peixe|hot dog|cachorro quente|tapioca|cafe|cha gelado|milk ?shake|yakisoba|kebab|esfih?as?|esfirra|kibe|quibe|torresmo|caldinho|caldo|sopa|ostras?|polvo|lula|bolinho|pudim|bolo|brigadeiro|chopp|moscow mule|negroni|aperol|spritz|margarita|pina colada|batida|absinto|saque|sake|champanhe|espumante|narguile|cigarro|acaraje|moqueca|strogonoff|estrogonofe|parmegiana|bife|costela|cupim|nuggets?|onion rings|taco|burrito|nachos)\b/;
/** Falso quando a frase veio tão torta do microfone que é melhor pedir para repetir. */
export function entendeu(texto: string): boolean {
  const t = norma(texto);
  return OI.test(t) || MAE.test(t) || FALTA.test(t) || clareza(texto) >= 0.2;
}

const vazio: Pick<Resposta, "itens" | "combos"> = { itens: [], combos: [] };
const daCasa = () => "burger-classico batata-mamadi bad-romance caipirinha-viva-o-nordeste churrasco-da-mamadi".split(" ").map((x) => itemPorId.get(x)!);

export function entende(texto: string, agora = new Date()): Resposta {
  const t0 = numeros(apruma(norma(texto)));
  if (!t0) return { ...vazio, fala: ["Fala,", "meus Mamores."], humor: "sorriso" };
  if (OI.test(t0)) return { ...vazio, fala: ["Oi,", "meus Mamores."], humor: "riso" };
  if (MAE.test(t0)) return { ...vazio, fala: ["Mãe", "só tem uma."], humor: "riso" };

  // par: "o que vai bem com coxinha?"
  const par = t0.match(/\b(?:combina|vai bem|acompanha\w*|casa bem|harmoniza|junto) (?:com |um |uma |o |a |do |da |de |bem com )*(.+)$/);
  if (par) {
    const alvo = busca(par[1]!.split(" ").filter((w) => !para.has(w)), itens, true)[0];
    if (alvo) return { ...vazio, itens: combina(alvo.i, ehBebida(alvo.i)), fala: ["Vai bem", "com isso."], humor: "riso" };
  }

  const g = dinheiro(t0);
  const p = gente(g.resto);
  let resto = p.resto;

  // o que não pode
  const alergia = /\b(alergi\w+|intoleran\w+|celiac\w+)\b/.test(resto);
  const nao: RegExp[] = [];
  resto = resto.replace(/\b(?:sem|nada de|tira o|tira a|tirando|nao pode ter|nao gosto de|nao como|nao quero|alergi\w+ (?:a|ao|de)|intoleran\w+ (?:a|ao)|odeio) (?:o |a |de )?([a-z]+)(?: (?:e|nem|ou) (?:sem )?([a-z]+))?/g, (tudo, a: string, b?: string) => {
    for (const w of [a, b]) {
      if (!w || para.has(w) || ["alcool", "carne", "gas", "birita", "bebo"].includes(w)) continue;
      const r = familia[raiz(w)] ?? familia[w] ?? new RegExp(`\\b${raiz(w)}`);
      if (fichas.some((f) => r.test(f.tudo))) nao.push(r);
    }
    return a === "alcool" || a === "carne" || a === "birita" ? tudo : " ";
  });
  if (/\bceliac/.test(resto)) nao.push(familia["gluten"]!);

  // perguntas sobre a casa, quando não falou de dinheiro nem de comida
  if (g.max === undefined && !nao.length) for (const q of casaResponde) if (q.re.test(resto)) { const r = q.r(); return { ...vazio, ...r }; }

  const marcadas = ideias.filter((d) => d.re.test(resto));
  let tokens = resto;
  for (const d of marcadas) tokens = tokens.replace(new RegExp(d.re.source, "g"), " ");
  const palavras = tokens.split(" ").filter((w) => w && !para.has(w) && !/^\d$/.test(w));
  const barato = /\b(barat\w+|em conta|econom\w+|mais barat\w+|pobre|quebrad[oa]|liso|lisa|sem grana)\b/.test(resto);
  const caro = /\b(mais car[oa]s?|ostentar|ostentacao|chique|luxo)\b/.test(resto);
  const querComer = marcadas.some((d) => d.grupo === "comer" || d.cats?.some((c) => COMER.includes(c)));
  const querBeber = marcadas.some((d) => d.grupo === "beber" || (d.cats?.some((c) => BEBER.includes(c)) ?? false));

  const serve = (i: Item) => { const f = fichas.find((x) => x.i === i)!; return !nao.some((r) => r.test(f.tudo)); };
  const pagavel = (i: Item) => cabe(i, g.min, g.max);
  const aviso = alergia ? "Tem alergia? Confirma com a equipe antes de pedir." : undefined;

  // comer e beber com o dinheiro que tem
  if (g.max !== undefined && querComer && querBeber && !palavras.length) {
    const c = combos(g.max, p.n || 1, serve);
    if (c.length) return { itens: [], combos: c, fala: [`Com ${g.max}`, "dá, sim."], humor: "riso", ...(aviso ? { aviso } : {}) };
  }

  // 1. palavras soltas (nomes, ingredientes, artistas)
  const achados = palavras.length ? busca(palavras, itens, true) : [];
  let lista: Item[] = [];
  let fala: [string, string] | undefined;
  let humor: Humor = "riso";
  if (achados.length) {
    const topoPeso = achados[0]!.peso;
    lista = achados.filter((a) => a.peso >= topoPeso * 0.55).map((a) => a.i);
    // se também falou um tipo ("drink de morango", "porção com queijo"), respeita o tipo
    const cats = new Set(marcadas.flatMap((d) => d.cats ?? []));
    const ids = new Set(marcadas.flatMap((d) => d.ids?.split(" ") ?? []));
    const marcas = marcadas.flatMap((d) => (d.marca ? [d.marca] : []));
    if (cats.size || ids.size || marcas.length) {
      const f = lista.filter((i) => cats.has(i.cat) || ids.has(i.id) || marcas.some((m) => i.marcas?.includes(m)));
      if (f.length) lista = f;
    }
    if (lista[0]?.cat === "divas" && lista.length <= 2) fala = ["Diva", "é diva."];
  } else if (marcadas.length) {
    // 2. só ideias: cruza todas; se nada passar por todas, fica com quem passa em mais
    const nota = new Map<Item, number>();
    marcadas.forEach((d) => {
      const ids = d.ids?.split(" ");
      itens.forEach((i) => {
        const k = ids ? ids.indexOf(i.id) : d.marca ? (i.marcas?.includes(d.marca) ? 0 : -1) : d.cats?.includes(i.cat) ? 0 : d.grupo && catPorId.get(i.cat)?.grupo === d.grupo ? 2 : -1;
        if (k >= 0) nota.set(i, (nota.get(i) ?? 0) + 10 - k * 0.2);
      });
    });
    const max = Math.max(0, ...nota.values());
    const ordem = [...nota].filter(([i]) => !acessorio(i)).sort((a, b) => b[1] - a[1]);
    const bons = ordem.filter(([, v]) => v >= max - 6);
    lista = (bons.length >= 3 || marcadas.length < 2 ? bons : ordem.slice(0, 8)).map(([i]) => i);
    const comFala = marcadas.find((d) => d.fala);
    fala = comFala?.fala;
    humor = comFala?.humor ?? "riso";
  } else if (g.max !== undefined || g.min !== undefined || p.n || barato || caro || nao.length) {
    lista = itens.filter((i) => refeicao(i) || gole(i));
  }

  // "três litrões", "três caipirinhas": a promoção vai na frente
  const frente = marcadas.filter((d) => d.frente).flatMap((d) => d.ids!.split(" ")).map((x) => itemPorId.get(x)!);
  if (frente.length) {
    const peso = (i: Item) => achados.find((a) => a.i === i)?.peso ?? 0;
    lista = [...frente.sort((a, b) => peso(b) - peso(a)), ...lista.filter((i) => !frente.includes(i))];
  }

  // hoje tem o quê?
  if (/\b(hoje|agora)\b/.test(t0) && (!marcadas.length || marcadas.some((d) => d.cats?.includes("pratos") || d.grupo === "comer")) && !achados.length) {
    const { dia } = agoraSP(agora);
    const doDia = dia === 0 ? "baiao-de-dois churrasco-da-mamadi" : dia === 6 ? "churrasco-da-mamadi" : dia >= 3 ? "prato-executivo prato-vegano" : "burger-classico batata-mamadi";
    const d = doDia.split(" ").map((x) => itemPorId.get(x)!);
    lista = [...d, ...lista.filter((i) => !d.includes(i))];
    fala ??= ["Hoje", "tem isso."];
  }

  if (!lista.length) return { itens: daCasa(), combos: [], fala: ["Isso não tem.", "Mas tem isso."], humor: "triste", ...(aviso ? { aviso } : {}) };

  const semNao = lista.filter(serve);
  if (nao.length && !semNao.length) return { itens: daCasa().filter(serve), combos: [], fala: ["Desse jeito", "não tem."], humor: "triste", ...(aviso ? { aviso } : {}) };
  lista = semNao;

  // gente na mesa
  if (p.n >= 2) {
    const peso = (i: Item) => (i.marcas?.includes("serve2") ? (p.n === 2 ? 3 : p.n >= 4 ? -2 : 1) : 0) + (i.marcas?.includes("compartilhar") ? 2 : 0) + (p.n >= 4 && i.cat === "tabuas" ? 3 : 0) + (!marcadas.length && !achados.length && ehBebida(i) ? -2 : 0);
    const f = lista.filter((i) => peso(i) > 0);
    if (f.length) lista = f.sort((a, b) => peso(b) - peso(a));
    if (!fala || !achados.length) fala = p.n === 2 ? ["Dá pros", "dois."] : ["Dá pra", "todo mundo."];
  }

  // dinheiro
  if (g.max !== undefined || g.min !== undefined) {
    const f = lista.filter(pagavel);
    if (f.length) {
      lista = marcadas.length || achados.length || p.n ? f : f.filter(refeicao).concat(f.filter(gole)).sort((a, b) => menorPreco(b) - menorPreco(a));
      if (g.max !== undefined) fala = [`Com ${g.max}`, "dá, sim."];
    } else {
      const perto = [...lista].sort((a, b) => menorPreco(a) - menorPreco(b))[0]!;
      const v = Math.ceil(menorPreco(perto) / 100);
      return { itens: [...lista].sort((a, b) => menorPreco(a) - menorPreco(b)).slice(0, 5), combos: [], fala: [`Com ${v}`, "já dá."], humor: "reta", ...(aviso ? { aviso } : {}) };
    }
  }
  if (barato) { lista = [...lista].filter((i) => refeicao(i) || gole(i) || achados.length > 0).sort((a, b) => menorPreco(a) - menorPreco(b)); fala = ["Baratinho", "e bom."]; }
  if (caro) { lista = [...lista].sort((a, b) => menorPreco(b) - menorPreco(a)); fala = ["Tá podendo,", "hein?"]; }
  if (!fala) fala = nao.length ? ["Assim", "pode."] : lista.length === 1 ? ["Tem,", "sim."] : ["Olha", "esses."];
  return { itens: lista.slice(0, 12), combos: [], fala, humor, ...(aviso ? { aviso } : {}) };
}

/** Procura palavras soltas e devolve do mais parecido ao menos. Palavra que não existe no cardápio é ignorada. */
function busca(palavras: string[], onde: Item[], solto: boolean): { i: Item; peso: number }[] {
  const ok = fichas.filter((f) => onde.includes(f.i));
  const soma = new Map<Item, number>();
  let conhecidas = 0;
  const ts = palavras.flatMap((w) => (troca[w] ? (troca[w]!.length ? [troca[w]!] : [[w]]) : [[w]]));
  for (const alternativas of ts) {
    let r = ok.map((f) => [f.i, Math.max(...alternativas.map((w) => pesoPalavra(f, w, false)))] as const).filter((x) => x[1] > 0);
    if (!r.length && solto) r = ok.map((f) => [f.i, Math.max(...alternativas.map((w) => pesoPalavra(f, w, true)))] as const).filter((x) => x[1] > 0);
    if (r.length) conhecidas++;
    for (const [i, v] of r) soma.set(i, (soma.get(i) ?? 0) + v + 12);
  }
  if (!conhecidas) return [];
  return [...soma].map(([i, peso]) => ({ i, peso })).sort((a, b) => b.peso - a.peso);
}

/** Quanto da frase faz sentido aqui dentro, de 0 a 1. */
export function clareza(texto: string): number {
  const t = numeros(apruma(norma(texto)));
  if (!t) return 0;
  if (casaResponde.some((q) => q.re.test(t))) return 1;
  const g = dinheiro(t);
  let soma = g.max !== undefined || g.min !== undefined ? 1 : 0, n = soma, resto = gente(g.resto).resto;
  for (const d of ideias) if (d.re.test(resto)) { soma++; n++; resto = resto.replace(new RegExp(d.re.source, "g"), " "); }
  for (const w of resto.split(" ")) {
    if (!w || para.has(w) || /^\d+$/.test(w)) continue;
    n++;
    soma += Math.max(...(troca[w]?.length ? troca[w]! : [w]).flatMap((x) => fichas.map((f) => pesoPalavra(f, x, true)))) / 10;
  }
  return n ? Math.min(1, soma / n) : 0;
}

/** O microfone devolve mais de uma versão da mesma frase: fica com a que mais faz sentido no cardápio. */
export function escolhe(versoes: string[]): string {
  return versoes.map((v, k) => ({ v, n: clareza(v) - k * 0.03 - (apruma(norma(v)) === norma(v) ? 0 : 0.05) })).sort((a, b) => b.n - a.n)[0]?.v ?? "";
}
export const nomesCategorias = categorias.map((c) => c.curto);
