/* Base das duas páginas: folhas que sobem, menu, títulos que entram, a Mamadi que pisca e acompanha. */

export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
export const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const raizEl = document.documentElement;
export const trava = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Trecho a→b do progresso, de 0 a 1. */
export const trecho = (p: number, a: number, b: number) => trava((p - a) / (b - a));
export const sai = (t: number) => 1 - (1 - t) ** 3;
export const quica = (t: number) => { const c = 1.9; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

/* ——— folhas (menu, busca, comanda, ficha) com o botão voltar do celular ——— */
const pilha: HTMLDialogElement[] = [];
const nivel = () => (history.state as { nivel?: number } | null)?.nivel ?? 0;

export function abre(id: string, url?: string): HTMLDialogElement {
  const d = document.getElementById(id) as HTMLDialogElement;
  if (d.classList.contains("saindo")) fim(d); // ainda estava fechando
  if (d.open) return d;
  d.tabIndex = -1;
  d.showModal();
  d.focus({ preventScroll: true }); // o leitor de tela anuncia a folha, sem acender o contorno do botão fechar
  d.scrollTop = 0;
  pilha.push(d);
  history.pushState({ nivel: pilha.length }, "", url ?? location.href);
  raizEl.classList.add("travada");
  d.dispatchEvent(new CustomEvent("abriu"));
  return d;
}

const relogio = new WeakMap<HTMLDialogElement, number>(), SAIDA = 280; // um pouco mais que as animações de saída em folhas.css
function fim(d: HTMLDialogElement) { clearTimeout(relogio.get(d)); d.classList.remove("saindo", "voa", "pousada"); d.close(); d.dispatchEvent(new CustomEvent("sumiu")); }
function some(d: HTMLDialogElement, seco: boolean) {
  d.dispatchEvent(new CustomEvent("fechou"));
  if (calmo || seco) return fim(d);
  d.classList.add("saindo");
  relogio.set(d, window.setTimeout(fim, SAIDA, d));
}

let depois: (() => void) | undefined;
export function fecha(): void { if (pilha.length) history.back(); }
/** Fecha tudo que estiver aberto e só então segue. */
export function fechaTudo(f?: () => void): void {
  if (!pilha.length) { f?.(); return; }
  depois = f;
  history.go(-pilha.length);
}
addEventListener("popstate", (e) => {
  const n = nivel(), seco = !!(e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition; // o iPhone já animou o voltar com o dedo
  while (pilha.length > n) some(pilha.pop()!, seco);
  if (!pilha.length) raizEl.classList.remove("travada");
  const f = depois;
  depois = undefined;
  if (f) setTimeout(f, 30);
});
/* recarregou a página com uma folha aberta: volta ao nível zero sem mudar o endereço */
if (nivel()) history.replaceState(null, "", location.href);

/** A folha que está na frente agora (a que está fechando já não conta). */
export const folha = () => pilha.at(-1);

/** Leva até um ponto da página. Perto, rola; longe, troca de cena sem atravessar o cardápio inteiro. */
let indo = 0;
export function vai(id: string, url = `#${id}`): void {
  const el = document.getElementById(id);
  if (!el) return;
  history.replaceState(history.state, "", url);
  const dist = el.getBoundingClientRect().top;
  const pula = () => el.scrollIntoView({ behavior: "instant", block: "start" });
  // tem folha saindo da frente: a página muda por baixo e a própria folha revela o lugar novo
  if (calmo || $("dialog[open]")) return pula();
  if (Math.abs(dist) < innerHeight * 1.6 || !document.startViewTransition) { el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  const eu = ++indo;
  raizEl.dataset["vai"] = dist > 0 ? "desce" : "sobe";
  void document.startViewTransition(pula).finished.finally(() => { if (eu === indo) delete raizEl.dataset["vai"]; });
}

/* A busca chega logo depois da página, para o microfone e o teclado abrirem no mesmo toque. */
let voz: typeof import("./voz.ts") | undefined;
const trazVoz = () => import("./voz.ts").then((m) => (voz = m));
export function busca(o: Parameters<typeof import("./voz.ts")["abreBusca"]>[0] = {}): void { if (voz) voz.abreBusca(o); else void trazVoz().then((m) => m.abreBusca(o)); }
addEventListener("load", () => setTimeout(() => void trazVoz().catch(() => {}), 1200));

document.addEventListener("click", (e) => {
  const alvo = e.target as Element;
  const b = alvo.closest<HTMLElement>("[data-abre]");
  if (b) {
    const id = b.dataset["abre"]!;
    if (id === "busca") busca({ ouvir: "voz" in b.dataset, escrever: "escreve" in b.dataset });
    else if (b.closest("dialog")) fechaTudo(() => abre(id));
    else abre(id);
    return;
  }
  if (alvo.closest("[data-fecha]")) return fecha();
  if (alvo instanceof HTMLDialogElement && alvo.open && alvo.id !== "guia") return fecha(); // toque fora (no guia, tocar em qualquer lugar passa para o próximo)
  const a = alvo.closest<HTMLAnchorElement>("a[href]");
  if (!a || a.target || e.ctrlKey || e.metaKey || a.dataset["item"]) return;
  const u = new URL(a.href);
  if (u.origin !== location.origin || u.pathname.replace(/\.html$/, "") !== location.pathname.replace(/\.html$/, "")) return;
  const id = u.hash.slice(1);
  e.preventDefault();
  fechaTudo(() => { if (id && document.getElementById(id)) vai(id); else if (id) document.dispatchEvent(new CustomEvent("pede", { detail: id })); else scrollTo({ top: 0, behavior: calmo ? "instant" : "smooth" }); });
});
document.addEventListener("cancel", (e) => { if (e.target instanceof HTMLDialogElement) { e.preventDefault(); fecha(); } }, true);

/* ——— cenas ligadas à rolagem ——— */
export interface Cena { el: HTMLElement; fn: (p: number, alt: number) => void; tipo: "presa" | "passa"; topo: number; alt: number; p: number; alvo: number }
const cenas: Cena[] = [];
let vh = innerHeight, larg = innerWidth, rodando = false;
function mede() {
  vh = raizEl.clientHeight;
  for (const c of cenas) { const r = c.el.getBoundingClientRect(); c.topo = r.top + scrollY; c.alt = r.height; }
}
function alvos() {
  const y = scrollY;
  for (const c of cenas) c.alvo = c.tipo === "presa" ? trava((y - c.topo) / Math.max(1, c.alt - vh)) : trava((y + vh - c.topo) / (vh + c.alt));
}
let antes = 0;
function quadro(t: number) {
  const dt = Math.min(50, t - antes || 16);
  antes = t;
  let mexe = false;
  for (const c of cenas) {
    const d = c.alvo - c.p;
    if (Math.abs(d) < 0.0004) { if (c.p !== c.alvo) { c.p = c.alvo; c.fn(c.p, vh); } continue; }
    c.p += d * (1 - Math.exp(-dt / 90));
    c.fn(c.p, vh);
    mexe = true;
  }
  if (mexe) requestAnimationFrame(quadro); else rodando = false;
}
const acorda = () => { alvos(); if (!rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); } };
/** "presa": enquanto a cena fica parada na tela. "passa": da entrada à saída da tela. */
export function cena(el: HTMLElement | null, tipo: Cena["tipo"], fn: Cena["fn"]): void {
  if (!el) return;
  const c: Cena = { el, tipo, fn, topo: 0, alt: 1, p: 0, alvo: 0 };
  cenas.push(c);
  mede(); alvos();
  c.p = c.alvo;
  fn(c.p, vh);
}
addEventListener("scroll", () => { acorda(); raizEl.classList.toggle("desceu", scrollY > 60); }, { passive: true });
addEventListener("resize", () => { if (innerWidth !== larg || !matchMedia("(pointer: coarse)").matches) { larg = innerWidth; mede(); acorda(); } });
addEventListener("load", () => { mede(); acorda(); });
new ResizeObserver(() => { mede(); acorda(); }).observe(document.body);

/* ——— títulos e selos entram quando aparecem ——— */
/** O selo espera a foto chegar: sem ela a entrada acontecia vazia e o prato pipocava depois. */
const fotoPronta = (el: Element) => { const i = $<HTMLImageElement>("img", el); return !i || (i.complete && i.naturalWidth) ? undefined : Promise.race([i.decode().catch(() => {}), new Promise((ok) => setTimeout(ok, 1500))]); };
export const olho = new IntersectionObserver((l) => {
  for (const { isIntersecting, target } of l) if (isIntersecting) {
    olho.unobserve(target);
    const falta = target.matches(".cat-cab") ? fotoPronta(target) : undefined, entra = () => target.classList.add("visto");
    if (falta) void falta.then(entra); else entra();
  }
}, { threshold: 0.35, rootMargin: "0px 0px -6% 0px" });
export const observa = (r: ParentNode = document) => $$(".cartaz:not(.ja), .cat-cab, [data-entra]", r).filter((el) => !el.closest(".hero")).forEach((el) => olho.observe(el));

/* ——— a Mamadi pisca e acompanha o dedo ——— */
export function humor(el: Element | null, h: string): void { el?.setAttribute("data-humor", h); }
const vivos = new Set<SVGElement>();
const perto = new IntersectionObserver((l) => l.forEach((e) => (e.isIntersecting ? vivos.add(e.target as SVGElement) : vivos.delete(e.target as SVGElement))));
export const daVida = (r: ParentNode = document) => $$<SVGElement>(".mascote", r).forEach((m) => perto.observe(m));
function pisca() {
  for (const m of vivos) { m.classList.add("piscando"); setTimeout(() => m.classList.remove("piscando"), 210); }
  setTimeout(pisca, 2400 + Math.random() * 3200);
}
let olhando = 0;
export function olha(x: number, y: number): void {
  cancelAnimationFrame(olhando);
  olhando = requestAnimationFrame(() => {
    for (const m of vivos) {
      const r = m.getBoundingClientRect();
      const dx = trava((x - r.left - r.width / 2) / (innerWidth * 0.5), -1, 1), dy = trava((y - r.top - r.height / 2) / (innerHeight * 0.5), -1, 1);
      m.style.setProperty("--ox", `${(dx * 11).toFixed(1)}px`);
      m.style.setProperty("--oy", `${(dy * 8).toFixed(1)}px`);
    }
  });
}

/** Liga o que as duas páginas têm em comum. Os títulos só entram depois que a abertura sai da frente. */
export function comeca(aberta: Promise<void> = Promise.resolve()): void {
  void aberta.then(() => observa());
  daVida();
  if (!calmo) setTimeout(pisca, 1800);
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") olha(e.clientX, e.clientY); }, { passive: true });
  addEventListener("pointerdown", (e) => olha(e.clientX, e.clientY), { passive: true });
  $("#abre-menu")?.addEventListener("click", () => abre("menu"));
  void import("./comanda.ts").then((m) => m.liga());
  void import("./favoritos.ts").then((m) => m.liga());
}
