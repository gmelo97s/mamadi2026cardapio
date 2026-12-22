import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { cola, escuta, versoes, type Escuta, type Fala, type Motivo } from "../src/js/ouvido.ts";

/* Microfones de mentira que falham como os de verdade. */
type G = { SpeechRecognition?: unknown };
let vivos: Falso[] = [];
class Falso implements Partial<Fala> {
  lang = ""; interimResults = false; continuous = false; maxAlternatives = 1; parou = false; abortou = false;
  onstart: Fala["onstart"] = null; onspeechstart = null; onspeechend = null; onresult: Fala["onresult"] = null; onerror: Fala["onerror"] = null; onend: Fala["onend"] = null;
  constructor() { vivos.push(this); }
  start() { setTimeout(() => this.onstart?.(), 20); }
  stop() { this.parou = true; }
  abort() { this.abortou = true; this.onend?.(); }
  diz(...pedacos: (string | string[])[]) { this.onresult?.({ results: pedacos.map((p) => Object.assign([p].flat().map((transcript) => ({ transcript })), { isFinal: this.certo })) }); }
  certo = false;
}
const agora = () => vivos.at(-1)!;
/* passo a passo, para os relógios que nascem dentro de outros; no fim deixa as promessas andarem */
const passa = async (ms: number) => { for (let t = 0; t < ms; t += 10) mock.timers.tick(10); for (let k = 0; k < 6; k++) await Promise.resolve(); };
const ouve = () => { const v = { fim: [] as string[][], erro: [] as Motivo[], parcial: [] as string[], pede: 0, comecou: 0 }; const para = escuta({ fim: (l) => v.fim.push(l), erro: (m) => v.erro.push(m), parcial: (t) => v.parcial.push(t), pede: () => { v.pede++; }, comecou: () => { v.comecou++; } } satisfies Escuta); return { v, para }; };
const navegador = (ua: string) => Object.defineProperty(globalThis, "navigator", { value: { userAgent: ua }, configurable: true });

beforeEach(() => { vivos = []; mock.timers.enable({ apis: ["setTimeout", "Date"] }); (globalThis as G).SpeechRecognition = Falso; navegador("iPhone"); });
afterEach(async () => { await passa(1000); mock.timers.reset(); });

test("junta pedaços sem repetir", () => {
  assert.equal(cola("tô com fome", "tô com fome e tenho 30"), "tô com fome e tenho 30");
  assert.equal(cola("quero um drink", "drink da Beyoncé"), "quero um drink da Beyoncé");
  assert.equal(cola("tô com fome", "tô com"), "tô com fome");
  assert.equal(cola("", "oi"), "oi");
  assert.equal(cola("quero coxinha", "e uma cerveja"), "quero coxinha e uma cerveja");
  assert.equal(cola("Tô com", "to com fome"), "to com fome");
});
test("Android manda a frase repetida a cada pedaço: sai uma vez só", () => {
  const p = (...t: string[]) => Object.assign(t.map((transcript) => ({ transcript })), { isFinal: true });
  assert.deepEqual(versoes("", [p("quero"), p("quero um"), p("quero um drink"), p("quero um drink de morango")]), ["quero um drink de morango"]);
  assert.deepEqual(versoes("", [p("bed romance", "bad romance")]), ["bed romance", "bad romance"]);
});
test("iPhone nunca avisa que acabou: a contagem de silêncio fecha a frase", async () => {
  const { v } = ouve(); await passa(30);
  assert.equal(v.comecou, 1);
  agora().diz("tô"); await passa(300); agora().diz("tô com fome"); await passa(1200);
  assert.equal(agora().parou, false, "ainda está esperando");
  await passa(100); assert.equal(agora().parou, true, "pediu para fechar");
  assert.equal(v.fim.length, 0); await passa(800);
  assert.deepEqual(v.fim, [["tô com fome"]]);
  assert.equal(vivos[0]!.abortou, true, "soltou o microfone");
});
test("frase que ficou no meio ganha mais tempo", async () => {
  const { v } = ouve(); await passa(30);
  agora().diz("tô com fome e tenho"); await passa(2000);
  assert.equal(agora().parou, false);
  agora().diz("tô com fome e tenho 30 reais"); await passa(1300 + 800);
  assert.deepEqual(v.fim, [["tô com fome e tenho 30 reais"]]);
});
test("Android desliga cedo: religa sem a pessoa perceber e continua a frase", async () => {
  navegador("Android 15"); const { v } = ouve(); await passa(30);
  assert.equal(agora().continuous, false);
  agora().onerror?.({ error: "no-speech" }); agora().onend?.(); await passa(200);
  assert.equal(vivos.length, 2, "religou"); assert.equal(v.erro.length, 0);
  agora().certo = true; agora().diz("tô com fome e"); agora().onend?.(); await passa(200);
  assert.equal(vivos.length, 3, "a frase ficou no meio, religou");
  agora().certo = true; agora().diz("tenho 30 reais"); agora().onend?.();
  assert.deepEqual(v.fim, [["tô com fome e tenho 30 reais"]]);
  assert.equal(v.comecou, 1);
});
test("ninguém falou: avisa uma vez e solta o microfone", async () => {
  const { v } = ouve(); await passa(30); await passa(8000 + 1700);
  assert.deepEqual(v.erro, ["silencio"]); assert.equal(v.fim.length, 0); assert.equal(vivos[0]!.abortou, true);
});
test("cada bloqueio tem o seu nome", async () => {
  for (const [e, m] of [["not-allowed", "negado"], ["service-not-allowed", "semservico"], ["network", "semrede"], ["audio-capture", "semmic"]] as const) {
    const { v } = ouve(); await passa(500); agora().onerror?.({ error: e }); agora().onend?.();
    assert.deepEqual(v.erro, [m]);
  }
});
test("pedido de licença aparece só se o navegador demorar", async () => {
  const { v } = ouve(); await passa(30); await passa(600); assert.equal(v.pede, 0);
  class Lento extends Falso { override start() { /* esperando a pessoa permitir */ } }
  (globalThis as G).SpeechRecognition = Lento;
  const b = ouve(); await passa(1000); assert.equal(b.v.pede, 1); b.para(); assert.deepEqual(b.v.erro, ["silencio"]);
});
test("fechar a folha joga fora o que ouviu", async () => {
  const { v, para } = ouve(); await passa(30); agora().diz("quero"); const r = agora(); para(true); await passa(5000);
  assert.equal(r.abortou, true); assert.deepEqual([v.fim, v.erro], [[], []]);
});
test("tocar de novo encerra na hora com o que ouviu", async () => {
  const { v, para } = ouve(); await passa(30); agora().diz("coxinha"); para(); assert.equal(agora().parou, true);
  agora().certo = true; agora().diz(["coxinha", "caixinha"]);
  assert.deepEqual(v.fim, [["coxinha", "caixinha"]]);
});
