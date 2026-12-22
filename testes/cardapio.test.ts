import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { test } from "node:test";
import { categorias, catPorId, ehBebida, itemPorId, itens, menorPreco } from "../src/dados/cardapio.ts";
import { avisoCozinha } from "../src/dados/casa.ts";
import { combina } from "../src/dados/combina.ts";
import { paginaCardapio } from "../src/paginas/cardapio.ts";
import { paginaInicio } from "../src/paginas/inicio.ts";
import { precoCurto } from "../src/paginas/pecas.ts";

const publico = new URL("../public", import.meta.url).pathname;

test("93 itens, sem repetir endereço, todos com preço, categoria e foto", () => {
  assert.equal(itens.length, 93);
  assert.equal(itemPorId.size, itens.length);
  for (const i of itens) {
    assert.ok(catPorId.has(i.cat), i.id);
    assert.ok(menorPreco(i) >= 100, `${i.id} sem preço`);
    assert.ok(!(i.preco && i.variantes), `${i.id} com dois preços`);
    assert.ok(i.foto && i.palavras, i.id);
  }
});
test("preços conferidos com os PDFs de 06/11/2026", () => {
  const p = (id: string) => precoCurto(menorPreco(itemPorId.get(id)!));
  assert.deepEqual(
    ["burger-original", "burger-bacon", "burger-classico", "churrasco-da-mamadi", "baiao-de-dois", "prato-executivo", "bad-romance", "caipirinha-limao", "promo-3-caipirinhas", "promo-3-litrao", "copao-gin", "caipilula"].map(p),
    ["29,90", "32,90", "37,90", "29,90", "59,90", "29,99", "25", "15", "30", "45", "30", "13"],
  );
});
test("quatro itens seguem marcados para confirmar o preço", () => assert.equal(itens.filter((i) => i.confirmar).length, 4));
test("doze divas, cada uma com artista e frase", () => {
  const d = itens.filter((i) => i.cat === "divas");
  assert.equal(d.length, 12);
  assert.ok(d.every((i) => i.diva?.artista && i.diva.gancho));
});
test("vai bem com: comida pede bebida, bebida pede comida, nunca o próprio item", () => {
  for (const i of itens) {
    const c = combina(i, ehBebida(i));
    assert.ok(c.length >= 2, `${i.id} sem par`);
    assert.ok(c.every((x) => x && x.id !== i.id), i.id);
  }
});
test("o HTML do cardápio já sai com todos os itens e categorias", () => {
  const h = paginaCardapio();
  for (const c of categorias) assert.ok(h.includes(`id="${c.id}"`), c.id);
  for (const i of itens) assert.ok(h.includes(`data-item="${i.id}"`), i.id);
});
test("todo arquivo citado nas páginas existe", () => {
  const faltam = new Set<string>();
  for (const h of [paginaInicio(), paginaCardapio()])
    for (const [, u] of h.matchAll(/(\/(?:fotos|selos|casa|videos|3d|icones)\/[\w./-]+)/g)) if (!existsSync(publico + u)) faltam.add(u!);
  for (const i of itens) for (const u of [`/fotos/${i.foto}.webp`, `/fotos/p/${i.foto}.webp`, ...(i.ra ? [`/3d/${i.ra}.glb`, `/3d/${i.ra}.usdz`] : [])]) if (!existsSync(publico + u)) faltam.add(u);
  assert.deepEqual([...faltam], []);
});
test("modelos 3D leves para o 4G", () => {
  for (const i of itens) if (i.ra) for (const e of ["glb", "usdz"]) assert.ok(statSync(`${publico}/3d/${i.ra}.${e}`).size < 2.2e6, `${i.ra}.${e}`);
});
test("horário das comidinhas segue São Paulo", () => {
  const em = (s: string) => avisoCozinha(new Date(s));
  assert.equal(em("2026-12-23T15:00:00-03:00").aberta, true); // quarta à tarde
  assert.equal(em("2026-12-22T15:00:00-03:00").texto, "Comidinhas voltam amanhã, 12h"); // terça
  assert.equal(em("2026-12-27T19:30:00-03:00").texto, "Comidinhas voltam quarta, 12h"); // domingo à noite
  assert.equal(em("2026-12-26T09:00:00-03:00").texto, "Comidinhas hoje, a partir das 12h"); // sábado cedo
});
