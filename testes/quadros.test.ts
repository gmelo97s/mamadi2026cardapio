import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { categorias, itens } from "../src/dados/cardapio.ts";
import { medida, modelos, quadrosDa } from "../src/dados/quadros.ts";
import { paginaCardapio } from "../src/paginas/cardapio.ts";

const publico = new URL("../public", import.meta.url).pathname;
const medidas = JSON.parse(readFileSync(new URL("../src/dados/quadros.json", import.meta.url), "utf8")) as Record<string, { nome: number }>;
const todos = categorias.flatMap((c) => quadrosDa(c.id));

test("todo item do cardápio aparece uma vez nos destaques, na ordem do cardápio", () => {
  assert.deepEqual(categorias.flatMap((c) => quadrosDa(c.id).flatMap((q) => q.itens.map((i) => i.id))), categorias.flatMap((c) => itens.filter((i) => i.cat === c.id).map((i) => i.id)));
});
test("cada quadro tem foto em pé, recorte da frente e a altura do nome", () => {
  const faltam: string[] = [];
  for (const q of todos) {
    for (const u of [`/stories/${q.foto}.webp`, `/stories/m/${q.foto}.webp`]) if (!existsSync(publico + u)) faltam.push(u);
    if (!medidas[q.foto]) faltam.push(`medida de ${q.foto}`);
    assert.ok(medida(q.foto).nome > 0.15 && medida(q.foto).nome < 0.75, `${q.foto}: nome fora do quadro`);
  }
  assert.deepEqual(faltam, []);
});
test("quadros leves para o 4G", () => {
  for (const q of todos) {
    assert.ok(statSync(`${publico}/stories/${q.foto}.webp`).size < 190e3, q.foto);
    assert.ok(statSync(`${publico}/stories/m/${q.foto}.webp`).size < 26e3, `recorte de ${q.foto}`);
  }
});
test("só divide o quadro quem tem a mesma foto, e o quadro dividido tem título próprio", () => {
  for (const q of todos) {
    assert.ok(q.itens.every((i) => i.foto === q.foto), q.foto);
    if (q.itens.length > 1) assert.ok(!q.itens.some((i) => i.nome === q.titulo), `${q.foto} sem título próprio`);
  }
});
test("a página traz um destaque por categoria, com nome, e o texto que o leitor de tela lê", () => {
  const h = paginaCardapio();
  for (const c of categorias) { assert.ok(h.includes(`data-story="${c.id}"`), c.id); assert.ok(modelos[c.id], c.id); }
  assert.ok(/id="st-aviso"[^>]*aria-live/.test(h) || /aria-live[^>]*id="st-aviso"/.test(h));
});
