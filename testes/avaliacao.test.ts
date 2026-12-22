import assert from "node:assert/strict";
import { test } from "node:test";
import { linkWhats, mensagem, ordem, reacao } from "../src/dados/avaliacao.ts";
import { casa, links } from "../src/dados/casa.ts";
import { paginaInicio } from "../src/paginas/inicio.ts";

test("qualquer nota oferece os dois caminhos", () => {
  for (const n of [1, 2, 3, 4, 5]) assert.deepEqual([...ordem(n)].sort(), ["google", "whats"], `nota ${n}`);
});
test("nota baixa fala primeiro com a casa, nota alta vai primeiro ao Google", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => ordem(n)[0]), ["whats", "whats", "whats", "google", "google"]);
});
test("o WhatsApp é o da casa e leva a nota e o texto", () => {
  assert.equal(casa.whatsapp, "5511958984481");
  const u = new URL(linkWhats(2, "  Demorou um pouco & veio frio  "));
  assert.equal(u.origin + u.pathname, "https://wa.me/5511958984481");
  assert.equal(u.searchParams.get("text"), "Oi, Mamadi! Minha nota: 2 de 5.\n\nDemorou um pouco & veio frio");
  assert.equal(mensagem(5), "Oi, Mamadi! Minha nota: 5 de 5.");
});
test("o Google abre direto na janela de avaliação da ficha certa", () => {
  assert.equal(links.avaliarGoogle, `https://search.google.com/local/writereview?placeid=${casa.placeId}`);
});
test("a página mostra os dois botões iguais, sem prêmio em troca de nota", () => {
  const h = paginaInicio(), s = h.slice(h.indexOf('id="nota"'), h.indexOf('id="fim"'));
  const cl = (id: string) => s.match(new RegExp(`<a class="([^"]+)" id="${id}"`))?.[1];
  assert.ok(cl("nota-google"));
  assert.equal(cl("nota-google"), cl("nota-whats"));
  assert.match(s, /Os dois caminhos valem para qualquer nota/);
  assert.doesNotMatch(s, /brinde|desconto|ganhe|grátis|cortesia/i);
});
test("cada nota tem uma reação da Mamadi", () => assert.equal(reacao.length, 6));

/* Link do perfil compartilhado pela casa: https://maps.app.goo.gl/4LcVRzNus9EyrkAG9 → 0x94ce59cd61df1263:0x3131600cd404f76c */
test("o botão do Google cai na ficha que a casa compartilhou", () => {
  const b = Buffer.from(casa.placeId, "base64url");
  assert.equal(b.readBigUInt64LE(3).toString(16), "94ce59cd61df1263");
  assert.equal(b.readBigUInt64LE(12).toString(16), "3131600cd404f76c");
  for (const l of [links.avaliarGoogle, links.mapa, links.ficha]) assert.ok(l.includes(casa.placeId), l);
});
