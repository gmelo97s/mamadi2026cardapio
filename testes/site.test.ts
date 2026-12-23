import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { itens } from "../src/dados/cardapio.ts";
import { links } from "../src/dados/casa.ts";
import { etiquetaPorId, etiquetas, etiquetasDe, nomeEm, quemTem } from "../src/dados/etiquetas.ts";
import { cabeca } from "../src/paginas/cabeca.ts";
import { paginaSite } from "../src/paginas/site.ts";

const h = paginaSite(), ler = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");

test("todo item tem etiqueta, e toda etiqueta junta pelo menos dois itens", () => {
  for (const i of itens) assert.ok(etiquetasDe(i).length, `${i.id} sem etiqueta`);
  for (const e of etiquetas) assert.ok(quemTem(e.id).length >= 2, `${e.id} leva a um item só`);
});
test("cada linha do cardápio traz a etiqueta como botão, com nome e destino", () => {
  for (const i of itens) {
    const e = etiquetasDe(i)[0]!, de = h.indexOf(`id="i-${i.id}"`), linha = h.slice(de, h.indexOf("</li>", de));
    assert.ok(de > 0, `${i.id} fora da página`);
    assert.match(linha, new RegExp(`<button[^>]*data-etiqueta="${e.id}"[^>]*>${nomeEm(e, i).replace("$", "\\$")}<`), i.id);
  }
  for (const [, e] of h.matchAll(/data-etiqueta="([^"]+)"/g)) assert.ok(etiquetaPorId.has(e!), e);
});
test("o site é uma página só: os dois endereços saem do mesmo corpo e só mudam o começo", () => {
  assert.equal(ler("index.html"), ler("cardapio.html"));
  assert.ok(!cabeca("inicio").includes("dataset.comeco") && cabeca("cardapio").includes('dataset.comeco="comer"'));
  for (const id of ["inicio", "comer", "beber", "casa", "nota", "fim"]) assert.equal(h.split(`id="${id}"`).length, 2, id);
  const lugar = (id: string) => h.indexOf(`id="${id}"`);
  assert.ok(["inicio", "comer", "lanches", "porcoes", "tabuas", "beber", "divas", "drinks", "sem-alcool", "casa", "nota", "fim"].every((id, n, l) => !n || lugar(l[n - 1]!) < lugar(id)));
});
test("menu fala em Pesquisar, e o Instagram está no lugar do iFood", () => {
  const menu = h.slice(h.indexOf('id="menu"'), h.indexOf('id="busca"'));
  assert.match(menu, /Pesquisar/);
  assert.ok(menu.includes(links.instagram));
  assert.ok(!h.includes("ifood.com"), "botão do iFood na página"); // "mamadifood" também tem ifood dentro
});
test("frases que saíram não voltam", () => {
  for (const d of ["src/dados", "src/paginas", "src/js"]) for (const f of readdirSync(new URL(`../${d}`, import.meta.url))) if (f.endsWith(".ts")) assert.doesNotMatch(ler(`${d}/${f}`), /come direito|divid[ea] com (o )?seu irmão/i, `${d}/${f}`);
});
test("endereços antigos e o do QR da mesa continuam valendo", () => {
  const v = JSON.parse(ler("vercel.json")) as { redirects: { source: string; destination: string }[] };
  assert.equal(v.redirects.find((r) => r.source === "/avaliar")?.destination, "/#nota");
  assert.ok(existsSync(new URL("../cardapio.html", import.meta.url)));
});
