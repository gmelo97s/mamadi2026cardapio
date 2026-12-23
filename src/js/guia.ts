import { mascote } from "../marca/logo.ts";
import { icone } from "../paginas/pecas.ts";
import { $, $$, abre, calmo, chegou, daVida, fecha, fechaTudo, folha, raizEl } from "./comum.ts";

/*
 * Guia: a Mamadi mostra como o cardápio funciona. Quatro toques, um de cada vez, com a luz em cima do lugar certo.
 * Quem chega pela primeira vez na lista recebe um convite pequeno; depois, o guia fica no menu, em "Como usar".
 */

const CHAVE = "mamadi-guia";
const vezes = () => { try { return Number(localStorage.getItem(CHAVE) ?? 0); } catch { return 9; } };
const marca = (n: number) => { try { localStorage.setItem(CHAVE, String(n)); } catch { /* aba privada */ } };

/* ——— o convite: um balão saindo do botão da Mamadi ——— */
export function convida(): void {
  const n = vezes();
  if (n >= 2) return;
  setTimeout(() => {
    if (folha()) return; // a pessoa já está usando
    marca(n + 1);
    const b = document.createElement("div");
    b.className = "convite";
    b.innerHTML = `<button class="convite-sim" type="button"><b>Primeira vez, meus Mamores?</b><span>Te mostro como usa</span></button><button class="convite-nao" type="button" aria-label="Agora não">${icone.fecha}</button>`;
    $("#doca")!.append(b);
    const some = () => { clearTimeout(t); document.removeEventListener("abriu", some, true); if (!b.isConnected) return; b.classList.add("some"); setTimeout(() => b.remove(), calmo ? 0 : 220); };
    const t = setTimeout(some, 11000);
    document.addEventListener("abriu", some, true); // abriu qualquer outra coisa: não insiste
    $(".convite-sim", b)!.addEventListener("click", () => { some(); guia(); });
    $(".convite-nao", b)!.addEventListener("click", () => { marca(9); some(); });
  }, 1200);
}

/* ——— o passo a passo ——— */
interface Passo { alvo: () => HTMLElement | null; diz: string; explica: string; folga?: number; redondo?: boolean }
const card = () => $("#lanches .linha");
const passos: Passo[] = [
  { alvo: () => $("[data-bolas=comer] .dq-anel"), diz: "Toca na bolinha", explica: "e vê as fotos, que nem story.", folga: 8, redondo: true },
  { alvo: card, diz: "Toca no prato", explica: "pra escolher e adicionar. A comanda soma tudo pra você.", folga: 10 },
  { alvo: () => $(".fav", card()!), diz: "Toca no coração", explica: "e o item fica guardado pra ver depois.", folga: 6, redondo: true },
  { alvo: () => $(".barra-voz"), diz: "Ou só fala", explica: "o que você quer. Eu acho.", folga: 8, redondo: true },
];

let passo = 0, d: HTMLDialogElement | undefined;
function cria(): HTMLDialogElement {
  const x = document.createElement("dialog");
  x.id = "guia"; x.className = "guia";
  x.setAttribute("aria-label", "Como usar o cardápio");
  x.innerHTML = `<div class="guia-luz" aria-hidden="true"></div><div class="guia-fala"><div class="guia-rosto">${mascote("", "riso")}</div><div class="guia-txt" aria-live="polite"><p class="guia-diz"></p><p class="guia-explica"></p></div>
<div class="guia-pe"><button class="guia-pula" type="button" data-fecha>Pular</button><span class="guia-pontos" aria-hidden="true">${passos.map(() => "<i></i>").join("")}</span><button class="botao" type="button" id="guia-vai">Próximo</button></div></div>`;
  document.body.append(x);
  daVida(x);
  x.addEventListener("click", (e) => { if (!(e.target as Element).closest("[data-fecha]")) anda(); });
  x.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") anda(); });
  x.addEventListener("sumiu", () => removeEventListener("resize", ilumina));
  return x;
}
function anda(): void { if (++passo >= passos.length) fecha(); else mostra(); }

/** Põe a luz em cima do alvo e a fala do lado que tem mais espaço. */
function ilumina(): void {
  const p = passos[passo]!, r = p.alvo()?.getBoundingClientRect();
  if (!d || !r) return;
  const g = p.folga ?? 8, luz = $(".guia-luz", d)!, fala = $(".guia-fala", d)!;
  const lado = Math.max(r.width, r.height), l = p.redondo ? lado : r.width, a = p.redondo ? lado : r.height, x = r.left + (r.width - l) / 2, y = r.top + (r.height - a) / 2;
  luz.style.cssText = `left:${x - g}px;top:${y - g}px;width:${l + 2 * g}px;height:${a + 2 * g}px;border-radius:${p.redondo ? "50%" : "22px"}`;
  const embaixo = r.top + r.height / 2 < innerHeight * 0.52;
  fala.style.top = embaixo ? `${Math.min(r.bottom + g + 22, innerHeight - fala.offsetHeight - 14)}px` : "auto";
  fala.style.bottom = embaixo ? "auto" : `${Math.min(innerHeight - r.top + g + 22, innerHeight - fala.offsetHeight - 14)}px`;
}
function mostra(): void {
  const p = passos[passo]!, el = p.alvo();
  if (!d || !el) return anda();
  const fixo = !!el.closest(".doca, .topo");
  $(".guia-diz", d)!.textContent = p.diz;
  $(".guia-explica", d)!.textContent = p.explica;
  // o alvo fica um terço abaixo do topo; em tela baixa sobe mais, para a fala caber embaixo dele
  if (!fixo) { const r = el.getBoundingClientRect(), y = Math.max(104, Math.min(innerHeight * 0.3, innerHeight - r.height - $(".guia-fala", d)!.offsetHeight - 62)); scrollTo({ top: Math.max(0, r.top + scrollY - y), behavior: "instant" }); }
  $("#guia-vai", d)!.textContent = passo === passos.length - 1 ? "Entendi" : "Próximo";
  $$(".guia-pontos i", d).forEach((x, k) => x.classList.toggle("agora", k === passo));
  ilumina();
  if (!calmo) $(".guia-txt", d)!.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 360, delay: 90, fill: "backwards", easing: "cubic-bezier(.16,1,.3,1)" });
}

export function guia(): void {
  marca(9);
  fechaTudo(() => {
    d ??= cria();
    passo = 0;
    const jaTem = raizEl.dataset["parte"] === "comer";
    $("#lanches")!.scrollIntoView({ behavior: "instant", block: "start" });
    chegou("lanches");
    // vindo de outra parte, espera as bolinhas do topo caírem no lugar
    setTimeout(() => {
      abre("guia");
      addEventListener("resize", ilumina);
      mostra();
      $("#guia-vai", d)!.focus({ preventScroll: true });
    }, jaTem || calmo ? 0 : 760);
  });
}
