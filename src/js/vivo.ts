import { $$, calmo, raizEl } from "./comum.ts";

/*
 * O site sempre vivo. Linhas, fotos e títulos entram em movimento quando chegam na tela, em fila curta e do lado de onde a rolagem vem,
 * e fazem isso de novo cada vez que a pessoa volta. Quem rola depressa não espera: o texto já está lá e as fotos assentam quando a mão solta.
 * O estado escondido só existe com a classe "vivo", posta aqui: se este arquivo não chegar, tudo aparece parado.
 */
const ALVO = "[data-v], .cartaz:not(.ja)";
const naTela = new Set<HTMLElement>();
let olho: IntersectionObserver | undefined, longe: IntersectionObserver | undefined;

/* ——— entrar e sair da tela ——— */
function entra(l: HTMLElement[]): void { l.forEach((el, k) => { naTela.add(el); el.style.setProperty("--vez", String(Math.min(k, 6))); el.classList.add("visto"); }); }
function sai(el: HTMLElement, acima: boolean): void { naTela.delete(el); el.style.setProperty("--de", acima ? "-1" : "1"); el.classList.remove("visto"); }

/** Passa a cuidar dos títulos e das linhas deste pedaço da página. */
export function observa(r: ParentNode = document): void { if (olho) for (const el of $$(ALVO, r)) if (!el.closest(".hero")) olho.observe(el); }

/** A parte que acabou de chegar entra de novo, em fila. */
export function repete(): void {
  if (!olho) return;
  const l = [...naTela].filter((x) => x.isConnected);
  for (const el of l) { el.style.setProperty("--de", "1"); el.classList.remove("visto"); }
  void raizEl.offsetWidth;
  requestAnimationFrame(() => entra(l.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)));
}

/* ——— fotos: aparecem quando estão prontas, e começam a chegar duas telas antes ——— */
const pronta = (i: HTMLImageElement) => i.classList.add("pronta");
function fotos(): void {
  document.addEventListener("load", (e) => { if (e.target instanceof HTMLImageElement) pronta(e.target); }, true);
  document.addEventListener("error", (e) => { if (e.target instanceof HTMLImageElement) pronta(e.target); }, true);
  longe = new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { longe!.unobserve(e.target); (e.target as HTMLImageElement).loading = "eager"; } }, { rootMargin: "220% 0px" });
  for (const i of $$<HTMLImageElement>("main img")) { if (i.complete && i.naturalWidth) pronta(i); if (i.loading === "lazy") longe.observe(i); }
}

/* ——— pressa: acima de duas telas e meia por segundo ——— */
let y = scrollY, quando = 0, v = 0, solta = 0, pressa = false, desce = true;
export const velocidade = () => v;
function mede(): void {
  const t = performance.now(), dt = Math.max(8, t - quando), d = scrollY - y;
  if (dt < 160) v = v * 0.6 + (d / dt) * 0.4; else v = 0;
  y = scrollY; quando = t;
  if (d) desce = d > 0;
  clearTimeout(solta);
  solta = window.setTimeout(() => { v = 0; if (pressa) calma(); }, 90);
  const rapido = Math.abs(v) > (innerHeight * 2.5) / 1000;
  if (rapido && !pressa) { pressa = true; raizEl.classList.add("pressa"); }
  else if (!rapido && pressa && Math.abs(v) < innerHeight / 1000) calma();
}
/** A mão soltou: o que está na tela assenta, uma linha depois da outra. */
function calma(): void {
  pressa = false;
  raizEl.classList.remove("pressa");
  [...naTela].filter((el) => el.matches("[data-v]")).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).slice(0, 9)
    .forEach((el, k) => el.animate([{ transform: `translate3d(0,${desce ? 26 : -26}px,0)` }, { transform: "none" }], { duration: 520, delay: k * 34, easing: "cubic-bezier(.16,1,.3,1)", fill: "backwards" }));
}

/* ——— parado também respira: de tempos em tempos uma foto da tela dá sinal de vida ——— */
let antes: HTMLElement | undefined;
function respira(): void {
  if (!document.hidden && !pressa && !raizEl.classList.contains("travada")) {
    const l = [...naTela].filter((el) => el !== antes && el.matches(".linha, .dv")), el = l[Math.floor(Math.random() * l.length)], i = el?.querySelector<HTMLElement>(".linha-foto, .dv-foto");
    if (i) { antes = el; i.classList.add("brilha"); setTimeout(() => i.classList.remove("brilha"), 1300); }
  }
  setTimeout(respira, 1700 + Math.random() * 1500);
}

export function ligaVivo(aberta: Promise<void>): void {
  if (calmo) { $$("main img").forEach((i) => i.classList.add("pronta")); return; }
  raizEl.classList.add("vivo");
  fotos();
  addEventListener("scroll", mede, { passive: true });
  document.addEventListener("chegou", () => { y = scrollY; v = 0; pressa = false; raizEl.classList.remove("pressa"); requestAnimationFrame(() => requestAnimationFrame(repete)); }); // pular não é rolar depressa
  void aberta.then(() => {
    olho = new IntersectionObserver((l) => {
      entra(l.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top).map((e) => e.target as HTMLElement));
      for (const e of l) if (!e.isIntersecting) sai(e.target as HTMLElement, e.boundingClientRect.top < innerHeight / 2);
    }, { rootMargin: "-60px 0px -4% 0px" });
    observa();
    setTimeout(respira, 2600);
  });
}
