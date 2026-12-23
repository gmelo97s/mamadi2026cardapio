import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { categorias, catPorId, ehBebida, itemPorId, itens, menorPreco, modelo } from "../src/dados/cardapio.ts";
import { avisoCozinha } from "../src/dados/casa.ts";
import { combina } from "../src/dados/combina.ts";
import { paginaSite } from "../src/paginas/site.ts";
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
test("só estes itens podem seguir marcados para confirmar o preço", () => {
  const falta = ["coxinha", "promo-3-litrao", "promo-3-litrao-original"];
  assert.deepEqual(itens.filter((i) => i.confirmar && !falta.includes(i.id)).map((i) => i.id), []);
});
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
  const h = paginaSite();
  for (const c of categorias) assert.ok(h.includes(`id="${c.id}"`), c.id);
  for (const i of itens) assert.ok(h.includes(`data-item="${i.id}"`), i.id);
});
test("todo arquivo citado nas páginas existe", () => {
  const faltam = new Set<string>();
  for (const [, u] of paginaSite().matchAll(/(\/(?:fotos|selos|casa|stories|videos|3d|icones)\/[\w./-]+)/g)) if (!existsSync(publico + u)) faltam.add(u!);
  for (const i of itens) for (const u of [`/fotos/${i.foto}.webp`, `/fotos/p/${i.foto}.webp`, `/3d/${modelo(i)}.glb`, `/3d/${modelo(i)}.usdz`]) if (!existsSync(publico + u)) faltam.add(u);
  assert.deepEqual([...faltam], []);
});
test("modelos 3D leves para o 4G", () => {
  for (const i of itens) for (const e of ["glb", "usdz"]) assert.ok(statSync(`${publico}/3d/${modelo(i)}.${e}`).size < 2.2e6, `${modelo(i)}.${e}`);
});
test("todo item pode ir para a mesa: modelo que a câmera do Android e do iPhone aceitam", () => {
  const vistos = new Set(itens.map((i) => modelo(i)!));
  for (const n of vistos) {
    // Android (Scene Viewer): glTF 2 com até 10 materiais, 100 mil triângulos e sem compressão especial
    const b = readFileSync(`${publico}/3d/${n}.glb`);
    assert.equal(b.toString("latin1", 0, 4), "glTF", n);
    assert.equal(b.readUInt32LE(8), b.length, n);
    const g = JSON.parse(b.toString("utf8", 20, 20 + b.readUInt32LE(12))) as { nodes: { mesh?: number }[]; meshes: { primitives: { indices: number }[] }[]; accessors: { count: number }[]; materials: unknown[]; extensionsUsed?: string[] };
    const tri = g.nodes.reduce((t, x) => t + (x.mesh === undefined ? 0 : g.meshes[x.mesh]!.primitives.reduce((s, p) => s + g.accessors[p.indices]!.count / 3, 0)), 0);
    assert.ok(tri > 1000 && tri <= 100_000, `${n}: ${tri} triângulos`);
    assert.ok(g.materials.length <= 10, `${n}: ${g.materials.length} materiais`);
    assert.deepEqual(g.extensionsUsed ?? [], [], n);
    // iPhone (Visualização Rápida): pacote zip sem compressão, com o .usdc na frente
    const u = readFileSync(`${publico}/3d/${n}.usdz`);
    assert.equal(u.toString("latin1", 0, 4), "PK\u0003\u0004", n);
    assert.equal(u.readUInt16LE(8), 0, `${n}: usdz comprimido`);
    assert.match(u.toString("latin1", 30, 30 + u.readUInt16LE(26)), /\.usdc$/, n);
  }
  assert.ok(vistos.size >= 80);
});
test("horário das comidinhas segue São Paulo", () => {
  const em = (s: string) => avisoCozinha(new Date(s));
  assert.equal(em("2026-12-23T15:00:00-03:00").aberta, true); // quarta à tarde
  assert.equal(em("2026-12-22T15:00:00-03:00").texto, "Comidinhas voltam amanhã, 12h"); // terça
  assert.equal(em("2026-12-27T19:30:00-03:00").texto, "Comidinhas voltam quarta, 12h"); // domingo à noite
  assert.equal(em("2026-12-26T09:00:00-03:00").texto, "Comidinhas hoje, a partir das 12h"); // sábado cedo
});
