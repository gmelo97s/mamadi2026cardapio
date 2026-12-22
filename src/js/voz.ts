import { catPorId } from "../dados/cardapio.ts";
import { combina } from "../dados/combina.ts";
import type { Item } from "../dados/tipos.ts";
import { precoDe, preco } from "../paginas/pecas.ts";
import { $, abre, fecha, fechaTudo, humor, olha } from "./comum.ts";
import { entende, sugestoes, type Resposta } from "./entende.ts";

/* Conversa com a Mamadi: escuta (quando o navegador deixa), entende e mostra. */

interface Fala { lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number; start(): void; stop(): void; abort(): void; onstart: (() => void) | null; onresult: ((e: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null }
type FalaCtor = new () => Fala;
const w = window as unknown as { SpeechRecognition?: FalaCtor; webkitSpeechRecognition?: FalaCtor };
const Reconhece = w.SpeechRecognition ?? w.webkitSpeechRecognition;
export const temVoz = !!Reconhece;

/** Escuta uma frase. Devolve uma função que para; com `true`, joga fora o que ouviu. */
export function escuta(o: { parcial: (t: string) => void; fim: (t: string) => void; erro: (motivo: "negado" | "silencio" | "falhou") => void; comecou?: () => void }): (joga?: boolean) => void {
  if (!Reconhece) { o.erro("falhou"); return () => {}; }
  const r = new Reconhece();
  let texto = "", errou = false, jogou = false;
  r.lang = "pt-BR"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  r.onstart = () => o.comecou?.();
  r.onresult = (e) => { if (jogou) return; texto = Array.from(e.results, (x) => x[0].transcript).join(" ").trim(); o.parcial(texto); };
  r.onerror = (e) => { if (jogou || e.error === "aborted") return; errou = true; o.erro(/not-allowed|service/.test(e.error) ? "negado" : e.error === "no-speech" ? "silencio" : "falhou"); };
  r.onend = () => { if (errou || jogou) return; if (texto) o.fim(texto); else o.erro("silencio"); };
  try { r.start(); } catch { o.erro("falhou"); }
  return (joga = false) => { jogou = joga; try { if (joga) r.abort(); else r.stop(); } catch { /* já parou */ } };
}

const d = $<HTMLDialogElement>("#busca")!, q = $<HTMLInputElement>("#busca-q")!, res = $("#busca-res")!, ideias = $("#busca-ideias")!, fala = $("#busca-fala")!;
const cara = $("#busca-rosto .mascote");
const noCardapio = !!$("#ficha");
let para: ((joga?: boolean) => void) | undefined;

const diz = (a: string, b: string, h = "sorriso") => { fala.innerHTML = `${a} <em>${b}</em>`; humor(cara, h); };
const item = (i: Item) => `<li><a href="/cardapio#${i.id}" data-item="${i.id}"><img src="/fotos/p/${i.foto}.webp" width="76" height="86" loading="lazy" alt=""><span><b>${i.nome}</b><small>${i.diva ? i.diva.artista : i.desc ?? i.un ?? catPorId.get(i.cat)!.nome}</small></span>${precoDe(i)}</a></li>`;

function mostra(r: Resposta): void {
  diz(r.fala[0], r.fala[1], r.humor);
  const extra = (r.aviso ? `<li class="busca-aviso">${r.aviso}</li>` : "") + (r.acao ? `<li class="busca-acao">${r.acao.href ? `<a class="botao" href="${r.acao.href}"${r.acao.href.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${r.acao.texto}</a>` : `<button class="botao" type="button" data-abre="${r.acao.abre}">${r.acao.texto}</button>`}</li>` : "");
  const combos = r.combos.map((c) => `<li class="combo"><div class="combo-itens">${c.itens.map((i) => `<a href="/cardapio#${i.id}" data-item="${i.id}"><img src="/fotos/p/${i.foto}.webp" width="132" height="158" loading="lazy" alt=""><b>${i.nome}</b></a>`).join('<i aria-hidden="true">+</i>')}</div><p>${preco(c.total)}</p></li>`).join("");
  // achou uma coisa só: já mostra o que acompanha
  const par = r.itens.length === 1 && !r.combos.length ? combina(r.itens[0]!, catPorId.get(r.itens[0]!.cat)!.grupo === "beber") : [];
  res.innerHTML = extra + combos + r.itens.map(item).join("") + (par.length ? `<li class="busca-par"><span class="etiqueta etiqueta--linha">Vai bem com</span></li>${par.map(item).join("")}` : "");
  ideias.hidden = r.itens.length + r.combos.length > 0;
}

let demora = 0;
export function procura(t: string, agora = false): void {
  clearTimeout(demora);
  demora = window.setTimeout(() => { if (t.trim()) mostra(entende(t)); else inicio(); }, agora ? 0 : 160);
}

function inicio(): void {
  diz("Fala,", "meu bem.");
  res.innerHTML = "";
  ideias.hidden = false;
  ideias.innerHTML = sugestoes().map((s) => `<button type="button">${s}</button>`).join("");
}

function ouve(): void {
  if (para) { para(); return; }
  if (!temVoz) { diz("Escreve", "que eu acho."); q.focus(); return; }
  q.blur();
  res.innerHTML = "";
  ideias.hidden = false;
  para = escuta({
    comecou: () => { d.classList.add("ouvindo"); diz("Tô", "ouvindo.", "o"); },
    parcial: (t) => { q.value = t; },
    fim: (t) => { solta(); q.value = t; procura(t, true); },
    erro: (m) => { solta(); if (m === "negado") { diz("Libera", "o microfone.", "reta"); q.placeholder = "ou escreve aqui"; } else if (m === "silencio") diz("Não", "te ouvi.", "reta"); else { diz("Escreve", "que eu acho."); q.focus(); } },
  });
}
function solta(): void { para = undefined; d.classList.remove("ouvindo"); }

export function abreBusca(o: { ouvir?: boolean; diz?: string } = {}): void {
  const segue = () => { abre("busca"); q.value = o.diz ?? ""; if (o.diz) procura(o.diz, true); else { inicio(); if (o.ouvir) ouve(); else if (matchMedia("(pointer: fine)").matches) q.focus(); } };
  const aberta = $<HTMLDialogElement>("dialog[open]");
  if (aberta && aberta !== d) fechaTudo(segue); else segue();
}

$("#busca-form")!.addEventListener("submit", (e) => { e.preventDefault(); q.blur(); procura(q.value, true); });
q.addEventListener("input", () => { if (para) { para(true); solta(); } procura(q.value); const r = q.getBoundingClientRect(); olha(r.left + 20 + q.value.length * 9, r.top); });
$("#busca-mic")!.addEventListener("click", ouve);
ideias.addEventListener("click", (e) => { const b = (e.target as Element).closest("button"); if (b) { q.value = b.textContent!; procura(q.value, true); } });
res.addEventListener("click", (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>("a[data-item]");
  if (!a || !noCardapio || e.ctrlKey || e.metaKey) return;
  e.preventDefault(); e.stopPropagation();
  document.dispatchEvent(new CustomEvent("pede", { detail: a.dataset["item"] }));
});
d.addEventListener("fechou", () => { para?.(true); solta(); });
export { fecha };
