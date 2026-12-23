import { $, $$, calmo, cena, deitado, entre, px, quica, sai, telaLarga, trecho, vaivem } from "./comum.ts";
import { tela } from "./onde.ts";
import { velocidade } from "./vivo.ts";

/*
 * Da Mamadi na porta até o burger aberto na mesa, numa cena só. Três tempos, medidos em telas de rolagem:
 *   0 a 0,8     os copos passam voando pela pessoa e a foto se fecha em círculo até virar o medalhão do logo
 *   0,74        a moeda salta e gira sozinha (devagar, rápido, devagar); do outro lado está o burger, e COMER acende atrás
 *   1,04 a 2    os anéis passam pela pessoa, o burger cresce e se desmonta em camadas; quando fecha, bate, e o nome e o preço chegam na batida
 * Tudo é desenhado a partir de quatro números (a, g, c, e). Rolar para trás desfaz na ordem certa e nada fica pela metade.
 */
const sec = $("#inicio")!, palco = $("#palco-comer")!, moeda = $("#moeda")!, gira = $("#moeda-gira")!, hero = $("#hero")!, dentro = $("#hero-cena")!, foto = $(".hero-foto", hero)!;
const medalha = $("#medalha")!, verso = $("#moeda-verso")!, copoE = $(".copo-e")!, copoD = $(".copo-d")!, copos = $(".hf-copos--dentro")!, tit = $(".hero-tit")!, pe = $(".hero-pe")!, noite = $(".hero-noite")!;
const monta = $("#monta")!, montaTit = $(".monta-tit")!, pilha = $("#pilha")!, camadas = $(".pilha-dentro")!, nomeE = $(".monta-tit .l")!, nomeD = $(".monta-tit .l + .l")!, montaPe = $(".monta-pe")!;
const topo = $("#topo")!, campo = $(".campo")!, letreiro = $(".letreiro")!, linhas = $$(".letreiro p");
const FLIP = 0.74, GIRO = 540, TEMPO = 1150;

/* ——— medidas ——— */
let W = 0, H = 0, X = 0, Y = 0, R = 1, rx = 0, ry = 0, perto = 1, longe = 1, PX = 0, PY = 0, larg = 1, fimY = 0, fimS = 1, abertoY = 0, abertoS = 1, prontas = false;
function mede(): void {
  W = palco.clientWidth; H = palco.offsetHeight;
  R = verso.offsetWidth / 2; X = verso.offsetLeft + R; Y = verso.offsetTop + R;
  rx = foto.offsetLeft + foto.offsetWidth * 0.47; ry = foto.offsetTop + foto.offsetHeight * 0.318; // a cabeça dela na foto, com a touca
  perto = (R * 2.06) / (foto.offsetHeight * 0.311);
  longe = Math.hypot(Math.max(X, W - X), Math.max(Y, H - Y)) + 20;
  dentro.style.transformOrigin = `${px(rx)}px ${px(ry)}px`;
  gira.style.transformOrigin = `${px(X)}px ${px(Y)}px`;
  larg = pilha.offsetWidth; PX = pilha.offsetLeft + larg / 2; PY = pilha.offsetTop + larg * 0.76; // o meio do burger
  pilha.style.transformOrigin = `50% ${px(larg * 0.76)}px`;
  // fechado, ele fica entre o nome e o preço; aberto, usa a tela inteira, do topo até a barra
  const lado = telaLarga() || deitado(), de = topo.offsetHeight + 8, ate = tela() - (telaLarga() ? 112 : 98), tb = montaTit.offsetTop + montaTit.offsetHeight + 2, pt = montaPe.offsetTop - 6;
  fimS = lado ? 1 : Math.min(1, (pt - tb) / (larg * 1.17)); fimY = lado ? PY : (tb + pt) / 2;
  abertoS = Math.min(1.3, (ate - de) / (larg * 1.6), lado ? 9 : (W / 2 - 8) / (larg * 0.66)); abertoY = (de + ate) / 2;
  prontas = true;
}

/* ——— o letreiro ——— */
const PALAVRA = 4; // a linha preta logo abaixo do meio: é nela que pousa a palavra que saiu do botão
let desvio = 0;
const linha = (n: number, y: number, vem: number) => { const s = n % 2 ? 1 : -1; return `translate3d(${px(s * (1 - vem) * W * 1.05 + s * (y - 0.9) * W * 0.12 + (n === PALAVRA ? desvio : 0))}px,0,0)`; };
/** Acerta a linha para ter uma palavra bem no meio da tela, e diz onde ela fica e de que tamanho é (viagem.ts). */
export function lugarDaPalavra(): { y: number; tam: number; larg: number } {
  const l = linhas[PALAVRA]!, texto = $("span", l)!.firstChild!, r = document.createRange(), cena = palco.getBoundingClientRect();
  const onde = (k: number) => { r.setStart(texto, k * 6); r.setEnd(texto, k * 6 + 5); const q = r.getBoundingClientRect(); return { x: q.left + q.width / 2 - cena.left, y: q.top + q.height / 2 - cena.top }; };
  desvio = 0; l.style.transform = linha(PALAVRA, 1, 1);
  const k = [0, 1, 2, 3, 4, 5].reduce((m, n) => (Math.abs(onde(n).x - W / 2) < Math.abs(onde(m).x - W / 2) ? n : m));
  desvio = (W / 2 - onde(k).x) / Math.cos((7 * Math.PI) / 180); l.style.transform = linha(PALAVRA, 1, 1);
  const tam = parseFloat(getComputedStyle(l).fontSize), mede = document.createElement("canvas").getContext("2d")!;
  mede.font = `italic 900 condensed ${tam}px Cartaz, Impact, sans-serif`;
  return { y: onde(k).y, tam, larg: mede.measureText("COMER").width * 0.97 };
}

/* ——— o desenho ——— */
let p = 0, g = 0, e = 1, alvo = 0, primeira = true;
/** Quantas telas a pessoa já rolou dentro desta cena. */
const andou = () => (p * (sec.offsetHeight - palco.offsetHeight)) / Math.max(1, tela());
function pinta(): void {
  if (!prontas) return;
  const y = andou(), a = trecho(y, 0, 0.8), c = trecho(y, 1.04, 2);

  // 1. a foto vira círculo. O raio diminui sempre na mesma proporção, que é como o olho lê uma aproximação
  const t = 1 - (1 - a) ** 1.35, r = longe * (R / longe) ** t, chega = e < 1 ? Math.max(0.001, quica(trecho(e, 0.3, 1))) : 1;
  hero.style.clipPath = a > 0 ? `circle(${px(r)}px at ${px(X)}px ${px(Y)}px)` : "none";
  dentro.style.transform = a > 0 ? `translate3d(${px((X - rx) * t)}px,${px((Y - ry) * t)}px,0) scale(${(perto ** t).toFixed(4)})` : "none";
  const k = trecho(a, 0, 0.78) ** 1.5, voando = a > 0.001 && k < 1;
  copos.style.visibility = a > 0.001 ? "hidden" : "";
  copoE.style.visibility = copoD.style.visibility = voando ? "visible" : "hidden";
  if (voando) {
    copoE.style.transform = `translate3d(${px(k * -W * 0.62)}px,${px(k * H * 0.1)}px,0) scale(${px(1 + k * 1.7)}) rotate(${px(k * -24)}deg)`;
    copoD.style.transform = `translate3d(${px(k * W * 0.62)}px,${px(k * H * 0.16)}px,0) scale(${px(1 + k * 1.9)}) rotate(${px(k * 26)}deg)`;
  }
  tit.style.opacity = px(1 - trecho(a, 0.12, 0.44)); tit.style.transform = voando ? `translate3d(0,${px(k * H * 0.1)}px,0) scale(${px(1 + k * 2.1)}) rotate(${px(k * -7)}deg)` : "none"; // a frase também passa pela pessoa
  pe.style.opacity = px(1 - trecho(a, 0, 0.16));
  noite.style.opacity = px(trecho(a, 0, 0.13));

  // 2. a moeda salta e gira
  const pulo = Math.sin(Math.PI * g), ang = GIRO * vaivem(g), cos = Math.cos((ang * Math.PI) / 180), cara = cos >= 0;
  const salto = `translate3d(0,${px(-pulo * H * 0.12 + (1 - Math.min(1, chega)) * -H * 0.2)}px,0) scale(${px((1 + pulo * 0.14) * chega)})`;
  gira.style.transform = g > 0 || e < 1 ? `${salto} perspective(1100px) rotateY(${px(ang)}deg)` : "none";
  const girando = g > 0 && g < 1;
  for (const [n, l] of bordas.entries()) { l.style.visibility = girando ? "visible" : "hidden"; if (girando) l.style.transform = `${salto} perspective(1100px) rotateY(${px(ang)}deg) translateZ(${(n + 1) * (cara ? -4 : 4)}px)`; }
  hero.style.visibility = cara ? "visible" : "hidden";
  verso.style.visibility = cara ? "hidden" : "visible";

  // 3. os anéis se abrem: o disco preto do medalhão toma a tela
  const q = trecho(c, 0, 0.3), grande = (longe / R) * 0.94;
  medalha.style.transform = `scale(${((r / R) * grande ** vaivem(q)).toFixed(4)})`;
  verso.style.opacity = px(1 - trecho(q, 0.12, 0.6)); verso.style.transform = `scale(${px(1 + q * 0.9)})`;
  const coberto = q > 0.8;
  campo.style.visibility = letreiro.style.visibility = a > 0.12 && !coberto ? "visible" : "hidden";
  palco.classList.toggle("anda", a > 0.12 && !coberto && e > 0.3); // quem veio pelo botão: o letreiro só corre depois que a palavra virou parte dele

  // 4. o letreiro entra pelas beiras e corre com a rolagem
  const vem = sai(trecho(a, 0.3, 0.98));
  if (!coberto) for (const [n, l] of linhas.entries()) l.style.transform = linha(n, y, vem * (e < 1 && n !== PALAVRA ? sai(trecho(e, 0, 0.64)) : 1));

  // 5. o burger: gira colado no verso da moeda, salta para fora dela e cresce até a mesa
  const aparece = g > 0.5 && !cara;
  monta.style.visibility = aparece ? "visible" : "hidden";
  if (!aparece) return;
  const pop = quica(trecho(g, 0.8, 1)), s0 = (R * 1.5) / larg, m = vaivem(trecho(c, 0, 0.3)), f = vaivem(trecho(c, 0.6, 0.76)), s = entre(s0 * entre(0.84, 1.08, pop), entre(abertoS, fimS, f), m), py = entre(Y, entre(abertoY, fimY, f), m);
  const abre = sai(trecho(c, 0.24, 0.42)) * (1 - trecho(c, 0.6, 0.74) ** 1.6), bate = Math.sin(Math.PI * trecho(c, 0.73, 0.84));
  pilha.style.transform = `translate3d(${px((X - PX) * (1 - m))}px,${px(py - PY - pulo * H * 0.12)}px,0) scale(${px(s * Math.abs(cos) * (1 + bate * 0.05))},${px(s * (1 - bate * 0.06))}) rotate(${px((1 - pop) * -14)}deg)`;
  camadas.style.setProperty("--p", px(abre)); camadas.style.setProperty("--nomes", px(trecho(abre, 0.66, 1)));
  const n = sai(trecho(c, 0.62, 0.8)), v = sai(trecho(c, 0.76, 0.92));
  nomeE.style.transform = `translate3d(${px((1 - n) * -W * 1.1)}px,0,0)`; nomeD.style.transform = `translate3d(${px((1 - n) * W * 1.1)}px,0,0)`;
  montaPe.style.transform = `translate3d(0,${px((1 - v) * 90)}px,0)`; montaPe.style.opacity = px(trecho(v, 0, 0.5));
  montaPe.style.visibility = v > 0 ? "" : "hidden";
  monta.style.setProperty("--luz", px(trecho(c, 0.2, 0.44)));
}

/* ——— o relógio da moeda ——— */
let rodando = false, antes = 0;
function quadro(t: number): void {
  const dt = Math.min(48, t - antes || 16), y = andou();
  antes = t;
  if (e < 1) e = Math.min(1, e + dt / 860);
  const ate = e < 0.72 ? 0 : alvo, foi = g;
  if (g !== ate) {
    const passo = (dt / TEMPO) * (y > 1.12 || y < 0.6 ? 2.4 : 1); // quem já seguiu adiante não espera a moeda
    g = ate ? Math.min(1, g + passo) : Math.max(0, g - passo);
    if (foi < 0.93 && g >= 0.93 && y < 1.3) caiu();
  }
  pinta();
  if (e < 1 || g !== alvo) requestAnimationFrame(quadro); else rodando = false;
}
const acorda = () => { if (!rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); } };

/* ——— a moeda bate: onda, letreiro tremendo e gergelim para todo lado ——— */
const onda = document.createElement("i"), bordas = Array.from({ length: 4 }, () => { const i = document.createElement("i"); i.className = "moeda-borda"; return i; });
function caiu(): void {
  if (Math.abs(velocidade()) > 2) return;
  onda.animate([{ transform: "scale(.7)", opacity: 0.95 }, { transform: "scale(2.7)", opacity: 0 }], { duration: 720, easing: "cubic-bezier(.1,.7,.3,1)" });
  letreiro.animate([{ scale: "1" }, { scale: "1.075", offset: 0.16 }, { scale: ".985", offset: 0.46 }, { scale: "1" }], { duration: 560, easing: "ease-out" });
  for (let n = 0; n < 18; n++) {
    const s = document.createElement("i"), ang = (n / 18) * Math.PI * 2 + Math.random() * 0.4, d = R * (1.5 + Math.random() * 1.5);
    s.className = "gergelim";
    s.style.left = `${X}px`; s.style.top = `${Y}px`;
    palco.append(s);
    const x = Math.cos(ang) * d, y = Math.sin(ang) * d, giro = Math.random() * 720 - 360;
    void s.animate([{ transform: `translate(${x * 0.42}px,${y * 0.42}px) rotate(${ang}rad) scale(.4)`, opacity: 1 }, { transform: `translate(${x}px,${y - 20}px) rotate(${giro * 0.6}deg) scale(1.1)`, opacity: 1, offset: 0.55 }, { transform: `translate(${x * 1.12}px,${y + H * 0.2}px) rotate(${giro}deg) scale(.9)`, opacity: 0 }], { duration: 900 + Math.random() * 420, easing: "cubic-bezier(.15,.7,.4,1)" }).finished.finally(() => s.remove());
  }
}

/**
 * Quem tocou em "Comer" chega aqui com a palavra enorme no meio do laranja. A câmera se afasta: ela é uma das linhas do letreiro.
 * As outras entram pelas beiras, a moeda cai no meio e gira.
 */
export function chegaComer(palavra: { y: number }, de: { y: number; vezes: number }): KeyframeAnimationOptions {
  const ritmo = { duration: 760, easing: "cubic-bezier(.5,0,.12,1)" };
  g = 0; e = 0; alvo = 1; pinta(); acorda();
  const ox = letreiro.offsetLeft + letreiro.offsetWidth / 2, oy = letreiro.offsetTop + letreiro.offsetHeight / 2, k = de.vezes;
  letreiro.animate([{ translate: `${px(W / 2 - ox - k * (W / 2 - ox))}px ${px(de.y - oy - k * (palavra.y - oy))}px`, scale: k.toFixed(4) }, { translate: "0 0", scale: "1" }], ritmo);
  return ritmo;
}

/** A abertura do cardápio pousa o logo em cima da moeda: devolve onde ela está, já com a Mamadi virada para a pessoa. */
export const lugarDaMoeda = () => { mede(); g = 0; e = 1; pinta(); const r = palco.getBoundingClientRect(); return { x: r.left + X, y: r.top + Y, r: R }; };
/** O logo pousou em cima da moeda e as duas viram juntas: de um lado o desenho, do outro a Mamadi de verdade. Um instante para reconhecer, e ela gira até o burger. */
export function viraMoeda(meia: number): void {
  moeda.style.transformOrigin = `${px(X)}px ${px(Y)}px`;
  moeda.animate([{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], { duration: meia, easing: "ease-in" });
  moeda.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 280, delay: meia, easing: "cubic-bezier(.16,1,.3,1)" });
  alvo = 1; setTimeout(acorda, meia + 640);
}

export function ligaComer(): void {
  if (calmo) return;
  onda.className = "moeda-onda";
  moeda.before(onda);
  gira.before(...bordas);
  mede();
  cena(sec, "presa", (v) => {
    p = v;
    const antesAlvo = alvo;
    alvo = andou() >= FLIP ? 1 : 0;
    if (alvo !== antesAlvo) { if (primeira) g = alvo; else acorda(); }
    if (!rodando) pinta();
  }, palco);
  primeira = false;
  const refaz = () => { mede(); pinta(); };
  addEventListener("resize", refaz);
  for (const i of $$<HTMLImageElement>("img", palco)) if (!i.complete) i.addEventListener("load", refaz, { once: true });
  new ResizeObserver(refaz).observe(palco);
}
