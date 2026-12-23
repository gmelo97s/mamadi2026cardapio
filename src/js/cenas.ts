import { $, $$, calmo, cena, folha, px, quica, sai, trecho, vaivem } from "./comum.ts";
import { podeFilme, filmeEmPe, type Filme } from "./filme.ts";

/* As cenas dentro do cardápio: os pratos do fim de semana que rolam pela mesa e o prato que abre cada parte. */

/** Comidinhas: a página para, a foto da Mamadi fica e o churrasco e o baião entram rolando. */
function pregao(): void {
  const sec = $("#pregao")!, tela = $(".pregao-tela", sec)!, foto = $(".painel--foto img", sec)!;
  const partes = (el: HTMLElement) => ({ el, prato: $(".prato", el)!, img: $(".prato img", el)!, tit: $(".painel-tit", el)!, selo: $(".bilhete, .carimbo", el)! });
  const [A, B] = $$("[data-painel]", sec).map(partes) as [ReturnType<typeof partes>, ReturnType<typeof partes>];
  const entra = (x: ReturnType<typeof partes>, p: number, a: number) => {
    const f = sai(trecho(p, a, a + 0.2)), r = sai(trecho(p, a + 0.04, a + 0.3)), s = trecho(p, a + 0.23, a + 0.31);
    x.el.style.visibility = f > 0 ? "visible" : "hidden";
    x.el.style.translate = `${px((1 - f) * 118)}vw 0`;
    x.prato.style.translate = `${px((1 - r) * 130)}vw 0`;
    x.img.style.transform = `rotate(${px((1 - r) * 420)}deg)`;
    x.tit.style.translate = `${px((1 - f) * 40)}vw 0`;
    x.selo.style.opacity = s > 0 ? "1" : "0";
    x.selo.style.scale = px(s > 0 ? 1.9 - 0.9 * quica(s) : 1.9);
  };
  cena(sec, "presa", (p) => {
    foto.style.scale = px(1.12 - sai(trecho(p, 0, 0.36)) * 0.1);
    entra(A, p, 0.14); entra(B, p, 0.56);
    const foi = trecho(p, 0.56, 0.78);
    if (foi > 0) { A.prato.style.translate = `${px(-foi * 60)}vw 0`; A.img.style.transform = `rotate(${px(-foi * 160)}deg)`; }
  }, tela);
}

/** O prato que abre a parte: o quadro cresce até tomar a tela, a foto se aproxima e o nome sobe de trás da comida. */
function abre(el: HTMLElement): void {
  const quadro = $(".edit-quadro", el)!, fotos = $$(".edit-foto", el), nome = $(".edit-nome", el)!, linhas = $$(".edit-nome .l", el), pe = $(".edit-pe", el)!, preco = $(".edit-preco", el)!;
  cena(el, "passa", (t, vh) => {
    const total = vh + el.offsetHeight, y = (t * total) / vh; // em telas, desde que a ponta apareceu embaixo
    const c = vaivem(trecho(y, 0.42, 1.22)), z = sai(trecho(y, 0.3, 1.5)), n = trecho(y, 0.82, 1.42), v = sai(trecho(y, 1.12, 1.46)), fim = trecho(y, 1.5, 2.6);
    quadro.style.clipPath = c >= 1 ? "none" : `inset(${px((1 - c) * 15)}% ${px((1 - c) * 13)}% ${px((1 - c) * 17)}% ${px((1 - c) * 13)}% round ${px((1 - c) * 34)}px)`;
    for (const f of fotos) f.style.transform = `scale(${(1.34 - z * 0.34 + fim * 0.09).toFixed(4)}) translate3d(0,${px((1 - z) * 5 - fim * 2)}%,0)`;
    linhas.forEach((l, k) => { const q = sai(trecho(n, k * 0.22, 0.78 + k * 0.22)); l.style.transform = `translate3d(${px((1 - q) * (k % 2 ? 26 : -26))}%,${px((1 - q) * 120)}%,0) rotate(${px((1 - q) * 9)}deg)`; });
    nome.style.translate = `0 ${px(fim * -26)}px`;
    pe.style.opacity = px(trecho(v, 0, 0.5)); pe.style.transform = `translate3d(0,${px((1 - v) * 80)}px,0)`;
    preco.style.scale = px(0.4 + 0.6 * quica(trecho(y, 1.24, 1.56)));
  });
}

/** Prato com vídeo: carrega quando a pessoa está chegando nele, só toca com ele na tela, sem nada por cima, e longe dali devolve a memória do celular. */
function filma(el: HTMLElement): void {
  let v: Filme | undefined, perto = false;
  const acerta = () => { if (perto && !folha()) v?.toca(); else v?.para(); };
  new IntersectionObserver((l) => { if (v || !l.at(-1)!.isIntersecting) return; v = filmeEmPe($(".edit-foto", el)!, $(".edit-frente", el)!, el.dataset["video"]!); acerta(); }, { rootMargin: "70% 0px" }).observe(el);
  new IntersectionObserver((l) => { perto = l.at(-1)!.isIntersecting; acerta(); }, { rootMargin: "-25% 0px" }).observe(el);
  new IntersectionObserver((l) => { if (!l.at(-1)!.isIntersecting) { v?.larga(); v = undefined; } }, { rootMargin: "300% 0px" }).observe(el);
  document.addEventListener("folhas", acerta);
}

export function ligaCenas(): void {
  if (calmo) return;
  pregao();
  $$("[data-edit]").forEach(abre);
  if (podeFilme()) $$("[data-video]").forEach(filma);
}
