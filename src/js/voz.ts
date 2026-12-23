import { miniDe } from "../dados/arquivos.ts";
import { catPorId } from "../dados/cardapio.ts";
import { combina } from "../dados/combina.ts";
import type { Item } from "../dados/tipos.ts";
import { cartaz, precoDe, preco } from "../paginas/pecas.ts";
import { $, abre, calmo, fechaTudo, humor, olha } from "./comum.ts";
import { clareza, entende, entendeu, escolhe, type Resposta } from "./entende.ts";
import { escuta, temVoz, type Motivo } from "./ouvido.ts";

/*
 * Conversa com a Mamadi. Grande enquanto escuta: o rosto dela, o que a pessoa está falando escrito na hora
 * e as fotos do que ela já entendeu. Pequena quando responde: a frase dela em cima e a lista embaixo.
 */

const d = $<HTMLDialogElement>("#busca")!, q = $<HTMLInputElement>("#busca-q")!, res = $("#busca-res")!, fala = $("#busca-fala")!, mic = $("#busca-mic")!;
const rosto = $("#busca-rosto")!, dito = $("#busca-dito")!, dica = $("#busca-dica")!, prev = $("#busca-previa")!, cara = $(".mascote", rosto);
const noCardapio = !!$("#ficha"), toque = matchMedia("(pointer: coarse)").matches;
type Estado = "pronta" | "pede" | "ouvindo" | "resposta" | "aviso";
let estado: Estado = "pronta", para: ((joga?: boolean) => void) | undefined, demora = 0, assunto = 0;

const diz = (a: string, b = "", h = "sorriso") => { fala.innerHTML = cartaz("p", b ? [a, `<em>${b}</em>`] : [`<em>${a}</em>`], { risco: false, classe: "ja" }); humor(cara, h); };
/** Como ela chama todo mundo nos vídeos. */
const OI: [string, string] = ["Fala,", "meus Mamores."];
const treme = (ms: number) => { try { navigator.vibrate?.(ms); } catch { /* sem motor */ } };

let abriu = 0;
/** Troca entre a Mamadi grande e a pequena; o rosto anda de um lugar para o outro. */
function arruma(): void {
  const modo = estado === "resposta" || (toque && document.activeElement === q) ? "pequena" : "grande";
  if (d.dataset["modo"] === modo) return;
  const a = rosto.getBoundingClientRect();
  d.dataset["modo"] = modo;
  if (calmo || !a.width || performance.now() - abriu < 520) return; // a folha ainda está subindo: o rosto já sobe no lugar certo
  const b = rosto.getBoundingClientRect();
  rosto.animate([{ transformOrigin: "0 0", transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 480, easing: "cubic-bezier(.16,1,.3,1)" });
  fala.animate([{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: 60, fill: "backwards", easing: "cubic-bezier(.16,1,.3,1)" });
}
function muda(e: Estado): void {
  estado = e;
  d.dataset["estado"] = e;
  mic.setAttribute("aria-label", e === "ouvindo" || e === "pede" ? "Pronto, já falei" : e === "resposta" || e === "aviso" ? "Falar de novo" : "Falar");
  arruma();
}

/* ——— enquanto a pessoa fala ——— */

/** O que ela está dizendo, palavra por palavra. */
function escreve(t: string): void {
  const p = t.split(/\s+/).filter(Boolean);
  while (dito.children.length > p.length) dito.lastElementChild!.remove();
  p.forEach((w, i) => { const s = dito.children[i] ?? dito.appendChild(document.createElement("span")); if (s.textContent !== w) s.textContent = w; });
}
const achados = (r: Resposta) => [...new Set([...r.combos.flatMap((c) => c.itens), ...r.itens])];
/** As fotos do que já deu para entender. */
function previa(t: string): void {
  const l = t && clareza(t) > 0 ? achados(entende(t)).slice(0, 4) : [];
  for (const el of [...prev.children] as HTMLElement[]) if (!l.some((i) => i.id === el.dataset["id"])) el.remove();
  l.forEach((i, n) => {
    let el = [...prev.children].find((x) => (x as HTMLElement).dataset["id"] === i.id) as HTMLImageElement | undefined;
    if (!el) { el = new Image(72, 72); el.alt = ""; el.src = miniDe(i.foto); el.dataset["id"] = i.id; }
    if (prev.children[n] !== el) prev.insertBefore(el, prev.children[n] ?? null);
  });
}

function solta(): void { para = undefined; clearTimeout(assunto); d.classList.remove("falando"); }
/** Silêncio: ela puxa assunto, que nem mãe. */
function puxa(l: [string, string][] = [["Tá com", "fome?"], ["Ou é", "sede?"]]): void {
  const [f, ...resto] = l;
  if (f) assunto = window.setTimeout(() => { diz(f[0], f[1], "sorriso"); puxa(resto); }, 2900);
}

function ouve(): void {
  if (para) { para(); return; }
  zera();
  if (!temVoz()) { semMicrofone("falhou"); return; }
  let primeira = true;
  para = escuta({
    pede: () => { muda("pede"); diz("Deixa eu", "te ouvir?"); },
    comecou: () => { muda("ouvindo"); diz("Tô", "ouvindo.", "o"); treme(14); puxa(); },
    voz: (f) => d.classList.toggle("falando", f),
    parcial: (t) => {
      if (primeira) { primeira = false; clearTimeout(assunto); diz("Aham.", "", "o"); }
      escreve(t); previa(t);
      if (!calmo) rosto.animate([{ scale: "1.07" }, { scale: "1" }], { duration: 300, easing: "ease-out" });
    },
    fim: (v) => { solta(); treme(8); const t = escolhe(v); escreve(t); if (!entendeu(t)) return repete(t); q.value = t; procura(t, true); },
    erro: (m) => { solta(); semMicrofone(m); },
  });
}

/** Veio torto (barulho, outra conversa): mostra o que ouviu e pede de novo, sem inventar resposta. */
function repete(t: string): void {
  escreve(""); previa("");
  diz("Não", "peguei.", "reta");
  dica.innerHTML = `<p class="busca-ouvi"></p><p>Toca e fala de novo.</p>`;
  dica.firstElementChild!.textContent = `“${t}”`;
  dica.hidden = false;
  muda("aviso");
}

/* ——— quando o microfone não abre, ela mostra o outro caminho ——— */
const ua = navigator.userAgent, iphone = /iPad|iPhone|iPod/.test(ua), dentroDeApp = /Instagram|FBAN|FBAV|FB_IAB|; wv\)|Line\/|TikTok|musical_ly/i.test(ua);
const TECLADO = "Pra falar, toca no campo e usa o microfone do teclado.";
function semMicrofone(m: Motivo): void {
  const [a, b, h, texto] = ({
    silencio: ["Não", "te ouvi.", "reta", "Toca e fala de novo."],
    negado: ["Libera", "o microfone.", "reta", "Toca no ícone ao lado do endereço, em Microfone e em Permitir."],
    semservico: ["Escreve", "que eu acho.", "sorriso", iphone && !dentroDeApp ? "Pra falar, liga o Ditado nos Ajustes do iPhone, em Teclado." : TECLADO],
    semrede: ["Sem sinal", "pra te ouvir.", "triste", "Escreve que eu acho do mesmo jeito."],
    semmic: ["Escreve", "que eu acho.", "sorriso", "Não achei um microfone neste aparelho."],
    falhou: ["Escreve", "que eu acho.", "sorriso", toque ? TECLADO : "Este navegador não tem microfone. No Chrome tem."],
  } as const)[m];
  diz(a, b, h);
  // no Android, de dentro do Instagram dá para pular para o Chrome, onde o microfone funciona
  const chrome = dentroDeApp && /android/i.test(ua) && m !== "silencio" ? `<a class="botao" href="intent://${location.host}${location.pathname}#Intent;scheme=https;package=com.android.chrome;end">Abrir no Chrome</a>` : "";
  dica.innerHTML = `<p>${texto}</p>${chrome}`;
  dica.hidden = false;
  muda("aviso");
  if (!toque && m !== "silencio" && m !== "negado") q.focus({ preventScroll: true }); // no celular o teclado taparia o recado
}

/* ——— a resposta ——— */
const item = (i: Item) => `<li><a href="#${i.id}" data-item="${i.id}"><img src="${miniDe(i.foto)}" width="76" height="86" loading="lazy" alt=""><span><b>${i.nome}</b><small>${i.diva ? i.diva.artista : i.desc ?? i.un ?? catPorId.get(i.cat)!.nome}</small></span>${precoDe(i)}</a></li>`;

function mostra(r: Resposta): void {
  diz(r.fala[0], r.fala[1], r.humor);
  dica.hidden = true;
  const extra = (r.aviso ? `<li class="busca-aviso">${r.aviso}</li>` : "") + (r.acao ? `<li class="busca-acao">${r.acao.href ? `<a class="botao" href="${r.acao.href}"${r.acao.href.startsWith("http") ? ' target="_blank" rel="noopener"' : ""}>${r.acao.texto}</a>` : `<button class="botao" type="button" data-abre="${r.acao.abre}">${r.acao.texto}</button>`}</li>` : "");
  const combos = r.combos.map((c) => `<li class="combo"><div class="combo-itens">${c.itens.map((i) => `<a href="#${i.id}" data-item="${i.id}"><img src="${miniDe(i.foto)}" width="132" height="158" loading="lazy" alt=""><b>${i.nome}</b></a>`).join('<i aria-hidden="true">+</i>')}</div><p>${preco(c.total)}</p></li>`).join("");
  // achou uma coisa só: já mostra o que acompanha
  const par = r.itens.length === 1 && !r.combos.length ? combina(r.itens[0]!, catPorId.get(r.itens[0]!.cat)!.grupo === "beber") : [];
  res.innerHTML = extra + combos + r.itens.map(item).join("") + (par.length ? `<li class="busca-par"><span class="etiqueta etiqueta--linha">Vai bem com</span></li>${par.map(item).join("")}` : "");
  d.scrollTop = 0;
  muda("resposta");
}

export function procura(t: string, agora = false): void {
  clearTimeout(demora);
  demora = window.setTimeout(() => { if (t.trim()) mostra(entende(t)); else zera(); }, agora ? 0 : 160);
}

/** Tudo limpo, ela esperando a pessoa falar. */
function zera(): void {
  clearTimeout(demora);
  q.value = "";
  res.innerHTML = "";
  dica.hidden = true;
  escreve(""); previa("");
  diz(...OI);
  muda("pronta");
}

export function abreBusca(o: { ouvir?: boolean; escrever?: boolean } = {}): void {
  const segue = () => {
    abriu = performance.now();
    if (toque) d.dataset["modo"] = o.escrever ? "pequena" : "grande"; // já abre do jeito que vai ficar
    abre("busca");
    if (o.escrever || (!toque && !para)) q.focus({ preventScroll: true });
    arruma();
  };
  if (para) { para(true); solta(); }
  zera();
  // liga o microfone ainda dentro do toque, antes de qualquer animação: alguns navegadores só deixam assim
  if (o.ouvir) ouve();
  const aberta = $<HTMLDialogElement>("dialog[open]");
  if (aberta && aberta !== d) fechaTudo(segue); else segue();
}

$("#busca-form")!.addEventListener("submit", (e) => { e.preventDefault(); q.blur(); procura(q.value, true); });
q.addEventListener("focus", arruma);
q.addEventListener("blur", () => setTimeout(arruma, 60));
q.addEventListener("input", () => { if (para) { para(true); solta(); } procura(q.value); const r = q.getBoundingClientRect(); olha(r.left + 20 + q.value.length * 9, r.top); });
mic.addEventListener("click", ouve);
rosto.addEventListener("click", ouve);
res.addEventListener("click", (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>("a[data-item]");
  if (!a || !noCardapio || e.ctrlKey || e.metaKey) return;
  e.preventDefault(); e.stopPropagation();
  document.dispatchEvent(new CustomEvent("pede", { detail: a.dataset["item"] }));
});
d.addEventListener("fechou", () => { para?.(true); solta(); });
