import { $, $$, calmo, entre, px, quica, telaLarga, trava, trecho, vaivem } from "./comum.ts";
import { gota, placa, type Caixa } from "./forma.ts";
import { agora, quandoMudar, tela } from "./onde.ts";

/*
 * A barra de baixo. Na primeira tela são dois botões grandes, Comer e Beber. Conforme a pessoa rola eles descem, viram gota, se juntam,
 * a Mamadi nasce da emenda e a luz escorre para o lado em que a pessoa está. É sempre o mesmo botão: nada é trocado por baixo.
 */
const doca = $("#doca")!, barra = $("#barra")!, portas = $("#hero-portas")!, voz = $(".barra-voz")!;
const [esq, dir] = $$(".barra-ir") as [HTMLElement, HTMLElement], textos = $$(".barra-txt");
const luz = $("#df-luz")!, fundo = $("#df-barra")!, cor = $("#g-doca")!;
const ALTO = 66, VAO = 12;

let m = -1, a = 0, b = 0, alvoA = 0, alvoB = 0, rodando = false, antes = 0;
/** 0 na primeira tela, 1 quando já é a barra. */
const morfo = () => { const t = tela(), v = trecho(scrollY, t * 0.06, t * 0.64); return calmo ? Math.round(v) : v; };
/** Onde a luz descansa: debaixo do lado ativo, ou recolhida atrás da Mamadi. */
function descanso(l: number): [number, number] {
  const p = agora().parte;
  return p === "comer" || p === "inicio" ? [5, l / 2 - 38] : p === "beber" ? [l / 2 + 38, l - 5] : [l / 2 - 14, l / 2 + 14];
}

function caixa(el: HTMLElement, x: number, y: number, l: number, h: number): void { el.style.transform = `translate(${px(x)}px,${px(y)}px)`; el.style.width = `${px(l)}px`; el.style.height = `${px(h)}px`; }

function desenha(): void {
  const L = barra.offsetWidth, d = { left: doca.offsetLeft, top: doca.offsetTop }; // o lugar dela na tela, sem contar o que estiver animando
  let h = { x: 0, y: 0, l: L, a: 68 };
  if (m < 1) { const r = portas.getBoundingClientRect(); h = { x: r.left - d.left, y: r.top - d.top, l: r.width, a: r.height }; }
  // 1. os dois descem e encolhem; a distância entre eles abre um pouco antes de fechar, para dar para ver a gota
  const k = vaivem(trecho(m, 0, 0.66)), arco = Math.sin(Math.PI * k) * (telaLarga() ? -46 : 0);
  const vao = m < 0.42 ? entre(VAO, 40, vaivem(trecho(m, 0.04, 0.34))) : entre(40, 0, vaivem(trecho(m, 0.42, 0.66)));
  const total = entre(h.l, L - 10, k), cada = (total - vao) / 2, x = entre(h.x, 5, k), y = entre(h.y, 5, k) + arco, alto = entre(h.a, ALTO - 10, k), r = entre(16, 17, k);
  const e: Caixa = { x, y, l: cada, a: alto, r }, f: Caixa = { x: x + cada + vao, y, l: cada, a: alto, r };
  // 2. encostam e viram um só
  const junta = m < 0.42 ? -1 + trecho(m, 0.2, 0.42) ** 1.7 : 1 - (1 - trecho(m, 0.42, 0.64)) ** 2;
  // 3. a luz recolhe para o lado ativo
  const u = vaivem(trecho(m, 0.68, 0.98)), de = entre(5, a, u), ate = entre(L - 5, b, u);
  if (m < 0.68) luz.setAttribute("d", gota(e, f, junta));
  else { const magra = trava((ate - de) / 60, 0.2, 1); luz.setAttribute("d", placa({ x: de, y: ALTO / 2 - ((ALTO - 10) / 2) * magra, l: ate - de, a: (ALTO - 10) * magra, r: Math.min(17, (ate - de) / 2) })); }
  // laranja de um lado, vermelho do outro; a emenda da cor anda junto com a luz
  const lado = trava(((a + b) / 2 - L * 0.25) / (L * 0.5)), g = entre(x, entre(b + 14, a - 14 - L, lado), u);
  cor.setAttribute("x1", px(g)); cor.setAttribute("x2", px(g + entre(total, L, u)));
  // 4. a barra escura aparece por trás e a Mamadi pula da emenda
  const n = vaivem(trecho(m, 0.5, 0.8)), borda = entre(16, 0, n);
  fundo.setAttribute("d", placa({ x: borda, y: borda, l: L - 2 * borda, a: ALTO - 2 * borda, r: 22 }));
  fundo.style.opacity = px(trecho(n, 0, 0.5));
  barra.style.setProperty("--sombra", px(n));
  const q = trecho(m, 0.6, 0.94);
  voz.style.visibility = q > 0.02 ? "visible" : "hidden";
  voz.style.transform = `translate(-50%,${px((1 - Math.min(1, quica(q))) * 34)}px) scale(${px(Math.max(0, quica(q)))}) rotate(${px((1 - q) * -40)}deg)`;
  // os links de verdade acompanham o desenho, para o toque cair onde a pessoa vê o botão
  const largo = entre(h.l / 2 - VAO / 2, L / 2 - 46, k);
  caixa(esq, x, y, largo, alto); caixa(dir, entre(h.x + h.l - largo, L - 5 - largo, k), y, largo, alto);
  for (const t of textos) t.style.transform = `scale(${px(entre(1, 0.68, k))})`;
  const p = agora().parte;
  esq.classList.toggle("acesa", m < 0.8 || p === "comer" || p === "inicio"); dir.classList.toggle("acesa", m < 0.8 || p === "beber");
  doca.classList.toggle("no-hero", m < 0.9);
}

function quadro(t: number): void {
  const dt = Math.min(50, t - antes || 16), alvo = morfo();
  antes = t;
  m = calmo || m < 0 ? alvo : m + (alvo - m) * (1 - Math.exp(-dt / 80));
  if (Math.abs(alvo - m) < 0.0008) m = alvo;
  [alvoA, alvoB] = descanso(barra.offsetWidth);
  // a ponta da frente vai na frente e a de trás vem atrás: a luz estica que nem líquido
  const indo = alvoA + alvoB > a + b, ta = indo ? 150 : 62, tb = indo ? 62 : 150;
  if (calmo || !b) { a = alvoA; b = alvoB; }
  a += (alvoA - a) * (1 - Math.exp(-dt / ta)); b += (alvoB - b) * (1 - Math.exp(-dt / tb));
  const quieta = Math.abs(alvoA - a) < 0.2 && Math.abs(alvoB - b) < 0.2;
  if (quieta) { a = alvoA; b = alvoB; }
  desenha();
  if (m !== alvo || !quieta) requestAnimationFrame(quadro); else rodando = false;
}
const acorda = () => { if (!rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); } };

export function ligaDoca(): void {
  quandoMudar((p) => {
    for (const [el, id] of [[esq, "comer"], [dir, "beber"]] as const) if (p === id) el.setAttribute("aria-current", "true"); else el.removeAttribute("aria-current");
    acorda();
  });
  addEventListener("scroll", () => { if (m !== morfo()) acorda(); }, { passive: true });
  addEventListener("resize", acorda);
  new ResizeObserver(acorda).observe(portas);
  document.addEventListener("chegou", acorda);
  quadro(performance.now());
  doca.classList.add("pronta");
}
