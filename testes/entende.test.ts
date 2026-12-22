import assert from "node:assert/strict";
import { test } from "node:test";
import { ehBebida, menorPreco } from "../src/dados/cardapio.ts";
import { clareza, entende, escolhe } from "../src/js/entende.ts";

const quarta = new Date("2026-12-23T15:00:00-03:00");
const e = (t: string, d = quarta) => entende(t, d);
const ids = (t: string, n = 6) => e(t).itens.slice(0, n).map((i) => i.id);

test("dinheiro falado do jeito que se fala", () => {
  for (const t of ["tô com fome e tenho 30 reais", "to com fome e tenho trintão", "comida até 30 conto"]) {
    const r = e(t);
    assert.ok(r.itens.length >= 3, t);
    assert.ok(r.itens.every((i) => menorPreco(i) <= 3000), `${t}: ${r.itens.map((i) => i.id)}`);
  }
});
test("diva pelo nome da artista, mesmo escrito errado", () => {
  assert.equal(ids("drink da Beyoncé")[0], "texas-hold-em");
  assert.equal(ids("quero o da biyonce")[0], "texas-hold-em");
  assert.equal(ids("lady gaga")[0], "bad-romance");
  assert.equal(ids("anita")[0], "envolver");
  assert.equal(ids("betidao tropicau")[0], "batidao-tropical");
});
test("ingrediente encontra o item", () => {
  assert.ok(ids("maracujá", 8).some((i) => ["diamonds", "envolver", "a-braba", "choro-da-extrema-direita"].includes(i)));
  assert.equal(ids("alguma coisa com jambu", 5).some((i) => i.includes("jambu") || i === "choro-da-extrema-direita"), true);
});
test("sem carne não mostra carne", () => {
  const r = e("algo sem carne");
  assert.ok(r.itens.length >= 3);
  assert.ok(!r.itens.some((i) => /burger|calabresa|pernil|churrasco|espetinho|carne/.test(i.id)), r.itens.map((i) => i.id).join());
});
test("alergia filtra e avisa para falar com a equipe", () => {
  const r = e("tenho alergia a queijo");
  assert.ok(r.aviso);
  assert.ok(!r.itens.some((i) => /queijo|cheddar|catupiry/i.test(i.desc ?? i.nome)), r.itens.map((i) => i.id).join());
});
test("combo cabe no bolso e junta comida com bebida", () => {
  for (const [frase, teto, gente] of [["comer e beber com 50 reais", 5000, 1], ["somos 4 com cem reais pra comer e beber", 10000, 1]] as const) {
    const r = e(frase);
    assert.ok(r.combos.length > 0, frase);
    for (const c of r.combos) {
      assert.ok(c.itens.length > gente, frase);
      assert.ok(c.total <= teto, `${frase}: ${c.total}`);
      assert.ok(c.itens.some(ehBebida) && c.itens.some((i) => !ehBebida(i)), frase);
    }
  }
});
test("o que não existe mostra o que tem, não vira tela vazia", () => {
  const r = e("sushi");
  assert.ok(r.itens.length > 0);
  assert.match(r.fala.join(" "), /não tem/i);
});
test("pergunta de lugar e de horário responde com a casa", () => {
  assert.ok(e("onde fica?").acao);
  assert.match(e("que horas fecha a cozinha?").fala.join(" "), /\d+h|hoje|agora|até/i);
});
test("frase vazia ou estranha não quebra", () => {
  for (const t of ["", "   ", "???", "aaaaaaaaaaaaaaaaaaaaaa", "🍔", "R$", "0 reais", "-5", "<img src=x onerror=1>"]) assert.doesNotThrow(() => e(t), t);
});
test("jeitos comuns de pedir sempre acham alguma coisa", () => {
  for (const d of [quarta, new Date("2026-12-26T23:30:00-03:00"), new Date("2026-12-21T13:00:00-03:00")]) for (const s of ["tô com fome e tenho 30 reais", "o que tem hoje?", "algo sem carne", "drink da Beyoncé", "docinho e gelado", "pra dividir em quatro", "comer e beber com 50", "o mais barato", "o que vai bem com coxinha?", "me surpreende"]) { const r = e(s, d); assert.ok(r.itens.length + r.combos.length > 0, s); }
});
test("entre as versões que o microfone ouviu, fica com a que existe no cardápio", () => {
  assert.equal(escolhe(["quero um bebê do mês", "quero um bad romance"]), "quero um bad romance");
  assert.equal(escolhe(["uma caixinha", "uma coxinha"]), "uma coxinha");
  assert.equal(escolhe(["tô com fome e tenho 30 reais", "tô com fone e tenho 30 reais"]), "tô com fome e tenho 30 reais");
  assert.equal(escolhe([]), "");
  assert.ok(clareza("sushi de salmão") < 0.3);
});
