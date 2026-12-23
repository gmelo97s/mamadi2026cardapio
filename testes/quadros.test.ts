import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { fotoDe } from "../src/dados/arquivos.ts";
import { categorias, itens } from "../src/dados/cardapio.ts";
import { medida, modelos, quadrosDa } from "../src/dados/quadros.ts";
import { paginaSite } from "../src/paginas/site.ts";

const publico = new URL("../public", import.meta.url).pathname;
const medidas = JSON.parse(readFileSync(new URL("../src/dados/quadros.json", import.meta.url), "utf8")) as Record<string, { nome: number; faixa?: [number, number] }>;
const todos = categorias.flatMap((c) => quadrosDa(c.id));

test("todo item do cardápio aparece uma vez nos destaques: quem tem vídeo abre, o resto na ordem do cardápio", () => {
  for (const c of categorias) {
    const l = itens.filter((i) => i.cat === c.id);
    const quadros = quadrosDa(c.id), ids = (x: { id: string }[]) => x.map((i) => i.id);
    assert.deepEqual(quadros.flatMap((q) => ids(q.itens)).sort(), ids(l).sort(), c.id);
    assert.deepEqual(quadros.map((q) => q.itens[0]!.id), ids([...l.filter((i) => i.video), ...l.filter((i) => !i.video)].filter((i, n, t) => t.findIndex((x) => x.foto === i.foto) === n)), c.id);
  }
});
test("item com vídeo tem os dois arquivos, leves, e a faixa do recorte que o story usa", () => {
  for (const i of itens.filter((x) => x.video)) {
    for (const u of [`/videos/${i.foto}.mp4`, `/stories/v/${i.foto}.mp4`]) {
      assert.ok(existsSync(publico + u), u);
      assert.ok(statSync(publico + u).size < 1.6e6, `${u} pesado para o 4G`);
      assert.ok(readFileSync(publico + u).subarray(0, 4096).includes("moov"), `${u}: o índice tem de vir no começo, para tocar enquanto baixa`);
    }
    const [de, ate] = medidas[i.foto]!.faixa ?? [0, 0], nome = medidas[i.foto]!.nome;
    assert.ok(de > 0 && de < nome && ate > nome && ate <= 1, `${i.foto}: faixa fora do lugar`);
  }
});
test("as versões dos arquivos trocados só falam de fotos que existem", () => {
  const versoes = JSON.parse(readFileSync(new URL("../src/dados/versoes.json", import.meta.url), "utf8")) as Record<string, number>, fotos = new Set(itens.map((i) => i.foto));
  for (const [id, n] of Object.entries(versoes)) {
    assert.ok(fotos.has(id), `${id} não é foto de nenhum item`);
    assert.ok(Number.isInteger(n) && n > 1, `${id}: a primeira troca é a versão 2`);
    assert.equal(fotoDe(id), `/fotos/${id}.webp?v=${n}`);
  }
  const igual = itens.find((i) => !(i.foto in versoes)); // quem não foi trocado continua no endereço de sempre
  if (igual) assert.equal(fotoDe(igual.foto), `/fotos/${igual.foto}.webp`);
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
  const h = paginaSite();
  for (const c of categorias) { assert.ok(h.includes(`data-story="${c.id}"`), c.id); assert.ok(modelos[c.id], c.id); }
  assert.ok(/id="st-aviso"[^>]*aria-live/.test(h) || /aria-live[^>]*id="st-aviso"/.test(h));
});
