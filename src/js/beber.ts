import { $, calmo, cena, entre, px, quica, sai, telaLarga, trava, trecho, vaivem } from "./comum.ts";
import type { Estado, Liquido } from "./liquido.ts";
import { tela } from "./onde.ts";
import { velocidade } from "./vivo.ts";

/*
 * BEBER: a tela enche de drink. A palavra boia, a caipirinha salta de dentro, o nível sobe e a pessoa mergulha;
 * lá no fundo, já no escuro, sobe a primeira Diva. Medido em telas de rolagem, como a cena de Comer.
 */
const sec = $("#ato-beber")!, palco = $("#palco-beber")!, canvas = $<HTMLCanvasElement>("#liquido")!, um = $(".mergulho--1")!, dois = $(".mergulho--2")!;
const umImg = $("img", um)!, umTxt = $(".mergulho-txt", um)!, doisImg = $("img", dois)!, doisTxt = $(".mergulho-txt", dois)!, tit = $(".mergulho-tit", dois)!, l1 = $(".l", tit)!, l2 = $(".l + .l", tit)!;

let p = 0, entrou = 0, agito = 0, chega = 1, vivo = false, rodando = false, antes = 0, liquido: Liquido | undefined, H = 1, extra = 0;
const andou = () => (p * (sec.offsetHeight - palco.offsetHeight)) / Math.max(1, tela());

function pinta(t: number): void {
  const y = andou(), T = tela();
  // o nível: para no meio da tela com a palavra boiando, depois sobe até cobrir tudo
  const sobe = vaivem(trecho(y, 0.34, 0.86)), cheio = chega < 1 ? quica(trecho(chega, 0.08, 0.6)) : 1, nivel = entre(-0.2, entre(entre(0.1, 0.4, entrou), -0.24, sobe), cheio) * T; // quem tocou em Beber chega com o copo cheio, e ele assenta
  const e: Estado = { superficie: extra + nivel, fundo: trecho(y, 0.6, 1.62) ** 1.15, agito, letra: 1 - trecho(y, 0.6, 1) };
  liquido?.desenha(t, e);
  canvas.style.setProperty("--n", `${px(nivel)}px`); // para quem fica com o fundo pintado
  // a caipirinha salta com a chegada, boia e vai embora com o nível
  const pulo = quica(trava(chega < 1 ? trecho(chega, 0.42, 1) : trecho(entrou, 0.55, 1) + trecho(y, 0, 0.05))), boia = Math.sin(t * 1.5) * 6, vai = trecho(y, 0.42, 0.86);
  um.style.visibility = pulo > 0 && vai < 1 ? "visible" : "hidden";
  umImg.style.transform = `translate3d(0,${px((1 - pulo) * T * 0.5 + boia - vaivem(vai) * T * 0.95)}px,0) rotate(${px(Math.sin(t * 1.1) * 2.4 + (1 - pulo) * -26 + vai * 14)}deg)`;
  const tx = trecho(pulo, 0.7, 1) * (1 - trecho(vai, 0, 0.35));
  umTxt.style.opacity = px(tx); umTxt.style.transform = `translate3d(0,${px((1 - tx) * 34 + boia * 0.4 - vai * T * 0.5)}px,0) scale(${px(0.8 + 0.2 * tx)})`;
  // a Diva sobe do fundo
  const d = sai(trecho(y, 0.74, 1.18)), n = sai(trecho(y, 0.92, 1.22));
  dois.style.visibility = d > 0 ? "visible" : "hidden";
  if (d <= 0) return;
  doisImg.style.transform = `translate3d(0,${px((1 - d) * T * 0.9 + Math.sin(t * 1.3) * 5)}px,0) scale(${px(0.86 + 0.14 * d + trecho(y, 1.2, 1.7) * 0.04)}) rotate(${px((1 - d) * 16 + Math.sin(t * 0.9) * 1.6)}deg)`;
  l1.style.transform = `translate3d(${px((1 - n) * -110)}vw,0,0)`; l2.style.transform = `translate3d(${px((1 - n) * 110)}vw,0,0)`;
  const v = quica(trecho(y, 1.14, 1.34));
  doisTxt.style.opacity = px(trava(v)); doisTxt.style.transform = `translate3d(0,${px((1 - v) * 40)}px,0) scale(${px(0.7 + 0.3 * v)})`;
}

function quadro(t: number): void {
  const dt = Math.min(48, t - antes || 16);
  antes = t;
  const quer = Math.min(1, Math.abs(velocidade()) * 0.34) + (chega < 1 ? (1 - chega) * 1.2 : 0);
  agito += (quer - agito) * (1 - Math.exp(-dt / (quer > agito ? 90 : 620)));
  if (chega < 1) chega = Math.min(1, chega + dt / 1300);
  pinta(t / 1000);
  if (vivo && !document.hidden) requestAnimationFrame(quadro); else rodando = false;
}
const acorda = () => { if (vivo && !rodando) { rodando = true; antes = performance.now(); requestAnimationFrame(quadro); } };

/** Quem tocou em "Beber" chega com a tela cheia: o nível desce, a palavra fica boiando e a caipirinha salta de dentro. */
export function chegaBeber(): void { if (calmo) return; chega = 0; agito = 1.3; vivo = true; pinta(performance.now() / 1000); acorda(); } // desenha já: o vermelho da passagem só sai da frente com o copo cheio atrás

/** Onde a palavra boia. A do botão, que vem crescendo, pousa em cima dela (viagem.ts). */
export const ondeBoia = () => ({ y: tela() * 0.345, cabe: innerWidth * (telaLarga() ? 0.8 : 0.92), teto: tela() * 0.42 });
let enchendo: Promise<void> | undefined;
/** Busca o código do líquido. Chamar de novo devolve a mesma espera. */
export const preparaBeber = () => (enchendo ??= enche().catch(() => palco.classList.add("sem-placa")));
async function enche(): Promise<void> {
  const { criaLiquido } = await import("./liquido.ts");
  liquido = criaLiquido(canvas);
  palco.classList.toggle("sem-placa", !liquido);
  await document.fonts.load("italic 900 100px Cartaz", "BEBER").catch(() => {});
  ajusta();
}
function ajusta(): void {
  H = palco.offsetHeight; extra = canvas.offsetHeight - H;
  liquido?.ajusta();
  const { y, cabe, teto } = ondeBoia();
  liquido?.palavra("BEBER", extra + y, cabe, teto);
}

export function ligaBeber(): void {
  if (calmo) return;
  cena(sec, "presa", (v) => { p = v; }, palco);
  cena(sec, "passa", (v, vh) => { entrou = trava((v * (vh + sec.offsetHeight)) / vh); });
  // o código do líquido só chega quando a pessoa está perto, e a placa só trabalha com a cena na tela
  new IntersectionObserver(([e], o) => { if (e!.isIntersecting) { o.disconnect(); void preparaBeber(); } }, { rootMargin: "300% 0px" }).observe(sec);
  new IntersectionObserver(([e]) => { vivo = e!.isIntersecting; acorda(); }, { rootMargin: "10% 0px" }).observe(sec);
  document.addEventListener("visibilitychange", acorda);
  addEventListener("resize", ajusta);
}
