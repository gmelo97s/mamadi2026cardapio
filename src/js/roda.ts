import { $, $$, calmo, cena, deitado, entre, px, quica, sai, telaLarga, trava, trecho, vaivem } from "./comum.ts";
import { fatia, type Caixa } from "./forma.ts";
import { tela } from "./onde.ts";

/*
 * A casa. Um cartão com a rua do Mamadi se divide que nem célula (um, dois, quatro) e vira uma roda de fotos em 3D:
 * a do meio se abre, as outras se encolhem, e a pessoa fotografada sai para fora da moldura. No fim as quatro abrem em leque.
 */
const sec = $("#casa")!, palco = $("#roda-tela")!, mesa = $("#roda-mesa")!, cartas = $$(".cc", mesa), falas = $$(".roda-diz .cartaz"), insta = $(".roda-insta")!, corre = $$(".roda-fala p");
const N = cartas.length;
const partes = cartas.map((el) => ({ el, fundo: $(".cc-fundo", el)!, base: $(".cc-base", el)!, celula: $(".cc-celula", el)!, gente: $(".cc-gente", el), pessoa: $(".cc-gente img", el) }));

let W = 0, C = 0, A = 0, cheia = 0, magra = 0, vao = 10, uniao = 0, ua = 0;
function mede(): void {
  W = palco.clientWidth;
  C = cartas[0]!.offsetWidth; A = cartas[0]!.offsetHeight;
  const pc = telaLarga() || deitado();
  cheia = C; vao = pc ? 14 : 8; magra = pc ? C * (telaLarga() ? 0.3 : 0.5) : (W - C - 5 * vao) / 2.2;
  uniao = pc ? Math.min(W * 0.5, A * 1.35) : W * 0.8; ua = uniao * (pc ? 0.72 : 0.92);
  for (const [n, x] of partes.entries()) { // cada cartão guarda o seu pedaço da mesma rua
    x.celula.style.width = `${px(uniao)}px`; x.celula.style.height = `${px(ua)}px`;
    x.celula.style.left = `${px(C / 2 - uniao / 8 - (uniao / 4) * n)}px`; x.celula.style.top = `${px((A - ua) / 2)}px`;
  }
}

function pinta(p: number): void {
  const y = (p * (sec.offsetHeight - palco.offsetHeight)) / Math.max(1, tela());
  // 1. o cartão inteiro chega deitado e se levanta
  const chega = sai(trecho(y, 0, 0.3));
  mesa.style.transform = `perspective(1100px) rotateX(${px((1 - chega) * 48)}deg) scale(${px(0.62 + 0.38 * chega)}) translate3d(0,${px((1 - chega) * 16)}%,0)`;
  // 2. divide em dois, depois em quatro
  const d1 = trecho(y, 0.3, 0.66), d2 = trecho(y, 0.58, 0.94), j1 = 1 - 2 * d1, j2 = 1 - 2 * d2, g1 = vaivem(d1) * 26, g2 = vaivem(d2) * 18;
  // 3. cada pedaço vira uma foto e a roda começa: "foco" anda de foto em foto, parando em cada uma
  const troca = trecho(y, 0.86, 1.16), anda = trecho(y, 1.24, 2.74) * (N - 1), passo = Math.floor(anda), foco = Math.min(N - 1, passo + vaivem(trecho(anda - passo, 0.3, 1)));
  const roda = vaivem(trecho(y, 0.92, 1.26)), leque = vaivem(trecho(y, 2.84, 3.16));
  // larguras da roda: a do foco é cheia, as outras magras
  const larg = partes.map((_x, n) => entre(magra, cheia, trava(1 - Math.abs(n - foco)))), pos: number[] = [];
  let x = 0;
  for (const l of larg) { pos.push(x + l / 2); x += l + vao; }
  const centro = pos.reduce((s, c, n) => s + c * trava(1 - Math.abs(n - foco)), 0);
  for (const [n, k] of partes.entries()) {
    const esq = n < N / 2 ? -1 : 1, par = n % 2 ? 1 : -1, q = uniao / 4;
    const x0 = (n - (N - 1) / 2) * q + esq * (g1 / 2) + par * (g2 / 2), perto = trava(1 - Math.abs(n - foco)), dist = n - foco;
    const l = entre(q, larg[n]!, roda), a = entre(ua, A * (0.74 + 0.26 * perto), roda);
    // no leque todas ficam do mesmo tamanho, uma por cima da outra
    const fl = Math.min(C * 0.62, W * 0.44), fa = A * 0.62, lf = entre(l, fl, leque), af = entre(a, fa, leque), t = n - (N - 1) / 2;
    const cx = entre(entre(x0, pos[n]! - centro, roda), t * Math.min(W * 0.17, 150), leque), cy = entre(0, Math.abs(t) ** 1.6 * 12 - A * 0.04, leque), z = entre(entre(0, -Math.min(2, Math.abs(dist)) * 90, roda), 0, leque);
    const giro = roda * (1 - leque) * trava(dist, -1, 1) * -24;
    k.el.style.transform = `translate3d(${px(cx)}px,${px(cy)}px,0) perspective(900px) translateZ(${px(z)}px) rotateY(${px(giro)}deg) rotate(${px(leque * t * 9)}deg)`;
    k.el.style.zIndex = String(leque > 0.5 ? n + 1 : 10 - Math.round(Math.abs(dist) * 2));
    // a moldura, com a emenda de gota enquanto divide
    const c: Caixa = { x: (C - lf) / 2, y: (A - af) / 2, l: lf, a: af, r: entre(22, 20, roda) }, fora = 9999;
    const meioD = n === 1 ? c.x + lf + g1 / 2 : n % 2 ? fora : c.x + lf + g2 / 2, meioE = n === 2 ? c.x - g1 / 2 : n % 2 ? c.x - g2 / 2 : -fora;
    const jd = n === N - 1 ? -1 : n === 1 ? j1 : j2, je = n === 0 ? -1 : n === 2 ? j1 : j2;
    k.fundo.style.clipPath = `path("${fatia(c, meioE, je, meioD, jd)}")`;
    k.celula.style.opacity = px(1 - trecho(troca, n * 0.14, 0.58 + n * 0.14)); k.celula.style.visibility = troca >= 1 ? "hidden" : "visible";
    k.base.style.transform = `scale(${(1.16 - 0.12 * perto).toFixed(3)}) translate3d(${px(dist * -3)}%,0,0)`;
    // a pessoa: dos lados acompanha a moldura, em cima passa dela
    if (k.gente && k.pessoa) {
      const sobe = quica(trecho(troca, 0.3 + n * 0.1, 0.7 + n * 0.1)) * trava(troca * 4), b = (C - lf) / 2, salta = perto * (1 - leque);
      k.gente.style.clipPath = `inset(-40% ${px(b)}px ${px((A - af) / 2)}px ${px(b)}px round 0 0 20px 20px)`;
      k.pessoa.style.transform = `translate3d(${px(dist * 7)}%,${px((1 - Math.min(1, sobe)) * 104 + (1 - salta) * 7)}%,0) scale(${(entre(0.94, 1.1, salta) * entre(1, 0.74, leque)).toFixed(3)})`;
      k.pessoa.style.visibility = troca > 0.2 ? "visible" : "hidden";
      k.pessoa.style.translate = `0 ${px(-(A - af) / 2)}px`;
    }
  }
  // 4. as falas trocam junto com a foto
  const tem = trecho(y, 1.06, 1.26) * (1 - trecho(y, 2.84, 2.98));
  falas.forEach((f, n) => { const dist = n - foco, v = trava(1 - Math.abs(dist) * 2.2) * tem; f.style.opacity = px(v); f.style.visibility = v > 0.01 ? "visible" : "hidden"; f.style.translate = `${px(dist * 34)}vw ${px((1 - v) * 18)}px`; });
  const b = quica(trecho(y, 3.02, 3.24));
  insta.style.visibility = b > 0.02 ? "visible" : "hidden"; insta.style.transform = `scale(${px(Math.max(0, b))}) rotate(${px((1 - trava(b)) * -10)}deg)`;
  corre.forEach((l, n) => { l.style.translate = `${px((n % 2 ? 1 : -1) * (y * 26 - 20))}vw 0`; });
}

export function ligaRoda(): void {
  if (calmo) return;
  let p = 0;
  mede();
  cena(sec, "presa", (v) => { p = v; pinta(p); }, palco);
  const refaz = () => { mede(); pinta(p); };
  new ResizeObserver(refaz).observe(palco);
}
