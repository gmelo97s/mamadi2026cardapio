import { $, $$, calmo, raizEl, trava } from "./comum.ts";

/*
 * Onde a pessoa está: a parte da página (início, comer, beber, casa) e a categoria do cardápio.
 * Daqui saem as cores da barra de baixo e as bolinhas do topo: a da categoria acende, vai para o meio e enche conforme a pessoa rola.
 */
export type Parte = "inicio" | "comer" | "beber" | "casa";
const comer = $("#comer")!, atoBeber = $("#ato-beber")!, casa = $("#casa")!;
/** Uma tela de celular com a barra do navegador aberta, em px: a medida de todas as cenas. */
export const tela = () => comer.offsetTop;

interface Trecho { id: string; de: number; ate: number }
let cats: Trecho[] = [], beber = 0, fim = 0, parte: Parte | "" = "", cat = "", ouvintes: ((p: Parte) => void)[] = [];
export const agora = () => ({ parte: (parte || "inicio") as Parte, cat });
export const quandoMudar = (f: (p: Parte) => void) => { ouvintes.push(f); };

const topoDe = (el: Element) => el.getBoundingClientRect().top + scrollY;
function mede(): void {
  beber = topoDe(atoBeber); fim = topoDe(casa);
  cats = $$("[data-cat]").map((el) => { const r = el.getBoundingClientRect(), de = r.top + scrollY; return { id: el.dataset["cat"]!, de, ate: de + r.height }; });
  // o burger da segunda dobra já é Lanches; o mergulho já é Divas
  const l = cats.find((c) => c.id === "lanches"), d = cats.find((c) => c.id === "divas");
  if (l) l.de = tela() * 0.72;
  if (d) d.de = beber;
}

const bolas = new Map($$(".dq").map((b) => [b.dataset["story"]!, b]));
function acende(id: string): void {
  if (id === cat) return;
  const antes = bolas.get(cat), b = bolas.get(id);
  antes?.classList.remove("agora"); antes?.removeAttribute("aria-current");
  cat = id;
  if (!b) return;
  b.classList.add("agora"); b.setAttribute("aria-current", "true");
  const rola = b.closest("ul")!, li = b.parentElement!;
  rola.scrollTo({ left: li.offsetLeft - (rola.clientWidth - li.offsetWidth) / 2, behavior: calmo ? "instant" : "smooth" });
}

/** Confere de novo onde a pessoa está. Chamado a cada rolagem, e na hora quando a página pula de lugar. */
export function confere(): void {
  const y = scrollY, vh = innerHeight, olho = y + vh * 0.45;
  const p: Parte = y < tela() * 0.72 ? "inicio" : olho < beber ? "comer" : olho < fim ? "beber" : "casa";
  if (p !== parte) { parte = p; raizEl.dataset["parte"] = p; for (const f of ouvintes) f(p); }
  const c = p === "comer" || p === "beber" ? cats.findLast((x) => olho >= x.de) ?? cats[0] : undefined;
  acende(c?.id ?? "");
  if (c) bolas.get(c.id)?.style.setProperty("--pr", trava((olho - c.de) / Math.max(1, c.ate - c.de)).toFixed(3));
}
let marcado = false;
addEventListener("scroll", () => { if (!marcado) { marcado = true; requestAnimationFrame(() => { marcado = false; confere(); }); } }, { passive: true });
new ResizeObserver(() => { mede(); confere(); }).observe(document.body);
addEventListener("resize", () => { mede(); confere(); });
document.addEventListener("chegou", confere);
mede(); confere();
