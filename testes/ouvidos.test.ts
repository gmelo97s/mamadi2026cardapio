import assert from "node:assert/strict";
import { test } from "node:test";
import { entende, entendeu, escolhe } from "../src/js/entende.ts";

const d = new Date("2026-12-23T13:00:00-03:00");
const primeiro = (t: string) => entende(t, d).itens[0]?.id;

/* Frases que o reconhecedor de voz escreveu de verdade quando alguém pediu estes itens com barulho de bar. */
const tortas: [string, string][] = [
  ["que era um bad romance", "bad-romance"], ["tem ideia de romance", "bad-romance"], ["que era o dangeroso humano", "dangerous-woman"], ["um Dangerous Human", "dangerous-woman"],
  ["quero a brava", "a-braba"], ["quero o Texas holding", "texas-hold-em"], ["um Texas Road", "texas-hold-em"], ["que era um tóxico", "toxic"], ["quero compliquê-te isso", "complicated"],
  ["me dá um diamond", "diamonds"], ["quero um diamante", "diamonds"], ["quero uma pílula", "caipilula"], ["O Mojito", "mojito"], ["um morrito", "mojito"], ["copão de ginho", "copao-gin"],
  ["Poupão de vodka", "copao-vodka"], ["um chevete", "chevette"], ["o mitrão da Petra", "litrao-petra"], ["litrão da Amistel", "litrao-amstel"], ["Nitrão de Budweiser", "litrao-budweiser-duplo-malte"],
  ["três litrões das colas", "promo-3-litrao"], ["uma reine aqui", "heineken-600"], ["uma raineken", "heineken-600"], ["uma aisenban", "eisenbahn-600"], ["uma Cacildes", "cacildis-600"], ["uma longue neck", "cerveja-long-neck"],
  ["dose de 50 mil", "dose-51-velho-barreiro"], ["dose de cinquenta e um", "dose-51-velho-barreiro"], ["de cor 43", "dose-licor-43"], ["umas colbeadas", "skol-beats"], ["uma escola bits", "skol-beats"], ["um checkmate", "xeque-mate"],
  ["cheque mate", "xeque-mate"], ["um drafti", "draft"], ["uns vaibes", "vibes"], ["um monstro", "monster"], ["um rede bul", "red-bull"], ["uma Coca-Cola", "refrigerante"], ["três caipirinhas de limão", "promo-3-caipirinhas"],
  ["quero um mamadinha original", "burger-original"], ["o cu for de samer", "cool-for-the-summer"], ["um drink da bionce", "texas-hold-em"], ["drink da riana", "diamonds"], ["um cuvert", "couvert-da-mamadi"],
];
test("nome falado com sotaque e barulho ainda acha o item certo", () => {
  const errou = tortas.filter(([t, id]) => primeiro(t) !== id).map(([t, id]) => `${t}: esperava ${id}, veio ${primeiro(t)}`);
  assert.deepEqual(errou, []);
});
test("o conserto não inventa: o que não existe continua não existindo", () => {
  for (const t of ["sushi", "pizza", "picanha", "feijoada", "açaí", "sorvete", "yakisoba", "strogonoff", "salada", "café"]) assert.match(entende(t, d).fala.join(" "), /não tem/i, t);
});
test("pedido comum continua igual depois do conserto", () => {
  const certo: [string, string][] = [["coxinha", "coxinha"], ["batata louca", "batata-louca"], ["caipirinha de limão", "caipirinha-limao"], ["heineken", "heineken-600"], ["vinho tinto", "vinho-tinto"], ["lanche de pernil", "lanche-pernil"], ["água com gás", "agua"], ["o chá", "o-cha"], ["envolver", "envolver"], ["churrasco da mamadi", "churrasco-da-mamadi"], ["dose de jambu", "dose-jambu-dreher"], ["suco de laranja", "suco-natural"]];
  for (const [t, id] of certo) assert.equal(primeiro(t), id, t);
});
test("quando vem torto demais, ela pede para repetir em vez de chutar", () => {
  for (const t of ["eu quero voto", "concordo só rápido", "mas vai lixo", "então ganhamos", "acabou gente"]) assert.equal(entendeu(t), false, t);
  for (const t of ["oi mamadi", "mãe", "quero sushi", "onde fica", "tô com fome", "tenho 20 reais", "uma coxinha", "me surpreende", "quanto deu"]) assert.equal(entendeu(t), true, t);
});
test("com várias versões, a certa ganha mesmo vindo por último", () => {
  assert.equal(escolhe(["quero o voto", "quero o voguei", "quero o bogue"]), "quero o voguei");
  assert.equal(escolhe(["uma reino", "uma heineken"]), "uma heineken");
});
