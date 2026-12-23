import { $, calmo, chegou, fechaTudo, folha, px, raizEl, trava } from "./comum.ts";
import { chegaBeber, ondeBoia, preparaBeber } from "./beber.ts";
import { chegaComer, lugarDaPalavra } from "./comer.ts";
import { confere, tela } from "./onde.ts";

/*
 * Tocar em Comer ou em Beber é uma passagem, não um pulo: o laranja nasce do botão e toma a tela em círculo;
 * o vermelho sobe do botão que nem drink enchendo o copo. A palavra do botão sai do lugar e cresce junto:
 * a câmera se afasta e "Comer" é uma das linhas do letreiro; "Beber" sobe na onda e fica boiando como título da parte.
 */
const cobre = (classe: string): HTMLElement => {
  const v = document.createElement("div");
  v.className = `passagem ${classe}`;
  v.setAttribute("aria-hidden", "true");
  v.setAttribute("popover", "manual");
  document.body.append(v);
  v.showPopover?.(); // por cima do menu e dos stories
  return v;
};
const pula = (para: string) => {
  raizEl.classList.add("pulando"); // nada anima o caminho
  $(`#${para}`)!.scrollIntoView({ behavior: "instant", block: "start" });
  confere(); chegou(para);
  requestAnimationFrame(() => raizEl.classList.remove("pulando"));
};
/** A palavra do botão, já no tamanho e no lugar em que vai chegar. `saida` é o desenho dela ainda dentro do botão, que fica vazio até a página trocar. */
function palavra(v: HTMLElement, de: HTMLElement, texto: string, y: number, tam: (larg100: number) => number): { el: HTMLElement; saida: Keyframe } {
  const el = document.createElement("b"), rotulo = de.querySelector("b") ?? de.querySelector("span") ?? de, r = rotulo.getBoundingClientRect();
  rotulo.style.visibility = "hidden";
  document.addEventListener("chegou", () => { rotulo.style.visibility = ""; }, { once: true });
  el.className = "pg-nome"; el.textContent = texto; el.style.top = `${px(y)}px`;
  v.append(el);
  el.style.fontSize = `${px(tam(el.offsetWidth))}px`;
  return { el, saida: { transform: `translate(${px(r.left + r.width / 2 - v.clientWidth / 2)}px,${px(r.top + r.height / 2 - y)}px) scale(${(r.width / el.offsetWidth).toFixed(4)}) rotate(0deg)`, color: getComputedStyle(rotulo).color } };
}
let indo = false;

async function comer(x: number, y: number, de: HTMLElement): Promise<void> {
  const v = cobre("passagem--comer"), cor = document.createElement("i"), r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 30, c = (n: number) => `circle(${n}px at ${x}px ${y}px)`;
  cor.className = "pg-cor"; v.append(cor);
  const alvo = lugarDaPalavra(), vezes = Math.max(0.9, Math.min((innerWidth * 0.9) / alvo.larg, (innerHeight * 0.46) / alvo.tam)), meio = tela() * 0.47;
  const { el, saida } = palavra(v, de, "Comer", meio, () => alvo.tam * vezes);
  el.style.letterSpacing = "-0.012em"; // o do letreiro
  el.animate([saida, { color: "#0b0604", offset: 0.3 }, { transform: "scale(1) rotate(-7deg)", color: "#0b0604" }], { duration: 540, easing: "cubic-bezier(.55,0,.12,1)", fill: "both" });
  await cor.animate([{ clipPath: c(0) }, { clipPath: c(r) }], { duration: 460, easing: "cubic-bezier(.6,0,.2,1)", fill: "forwards" }).finished.catch(() => {});
  await troca("comer", () => { // a palavra anda grudada na linha do letreiro enquanto some por cima dela
    const ritmo = chegaComer(alvo, { y: meio, vezes });
    el.animate([{ transform: "scale(1) rotate(-7deg)" }, { transform: `translate(0,${px(alvo.y - meio)}px) scale(${(1 / vezes).toFixed(4)}) rotate(-7deg)` }], { ...ritmo, fill: "forwards" });
  });
  v.style.pointerEvents = "none";
  await v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: "forwards" }).finished.catch(() => {});
  v.remove();
}
async function beber(x: number, de: HTMLElement): Promise<void> {
  const pronto = Promise.race([preparaBeber(), new Promise((ok) => setTimeout(ok, 1500))]);
  const v = cobre("passagem--beber"), W = innerWidth, H = innerHeight;
  v.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><path class="pg-fundo"/><path class="pg-frente"/></svg>`;
  const [atras, frente] = [...v.querySelectorAll("path")] as [SVGPathElement, SVGPathElement];
  /** A crista nasce em cima do botão tocado e se espalha enquanto sobe. */
  const onda = (n: number, t: number, atraso: number) => {
    const q = trava((n - atraso) / (1 - atraso)), base = H * 1.06 - q ** 1.5 * (H * 1.24), morro = Math.sin(Math.PI * Math.min(1, q * 1.15)) * H * 0.2 * (1 - q * 0.6), larg = 90 + q * W * 0.7;
    let d = `M0 ${H}`;
    for (let i = 0; i <= 26; i++) { const px0 = (i / 26) * W, h = base - morro * Math.exp(-(((px0 - x) / larg) ** 2)) + Math.sin(px0 * 0.017 + t * 7 + atraso * 20) * 13 * (1 - q * 0.4) + Math.sin(px0 * 0.034 - t * 9) * 6; d += `L${px(px0)} ${px(h)}`; }
    return `${d}L${W} ${H}Z`;
  };
  const b = ondeBoia(), { el, saida } = palavra(v, de, "Beber", b.y, (l) => Math.min(b.teto, (b.cabe / l) * 100)), creme = "#f4e8d0";
  // dentro do drink a palavra pega a cor dele, igual à que está boiando na cena
  el.animate([saida, { transform: "translate(0,-3svh) scale(1.05) rotate(-9deg)", color: creme, offset: 0.7 }, { transform: "scale(1) rotate(-4deg)", color: "#f68f79" }], { duration: 860, easing: "cubic-bezier(.5,0,.2,1)", fill: "both" });
  const t0 = performance.now(), dur = 640;
  await new Promise<void>((ok) => { const f = (t: number) => { const n = trava((t - t0) / dur); atras.setAttribute("d", onda(n, (t - t0) / 1000, 0)); frente.setAttribute("d", onda(n, (t - t0) / 1000, 0.12)); if (n < 1) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
  await pronto;
  await troca("beber", chegaBeber);
  v.style.pointerEvents = "none";
  await v.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: "forwards" }).finished.catch(() => {});
  v.remove();
}
/** Com a tela coberta: fecha o que estiver aberto, muda de lugar e acorda a cena. */
const troca = (para: string, chega: () => void) => new Promise<void>((ok) => { const vai = () => { pula(para); chega(); history.replaceState(history.state, "", `#${para}`); requestAnimationFrame(() => requestAnimationFrame(() => ok())); }; if (folha()) fechaTudo(vai, true); else vai(); });

export function ligaViagem(): void {
  document.addEventListener("viaja", (e) => {
    const { para, de } = (e as CustomEvent<{ para: "comer" | "beber"; de: HTMLElement }>).detail;
    if (indo) return;
    if (calmo) { fechaTudo(() => { pula(para); }); return; }
    indo = true;
    const r = de.getBoundingClientRect();
    navigator.vibrate?.(10);
    const x = r.left + r.width / 2;
    void (para === "comer" ? comer(x, r.top + r.height / 2, de) : beber(x, de)).finally(() => { indo = false; });
  });
}
