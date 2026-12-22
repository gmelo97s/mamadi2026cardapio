import { $, $$, raizEl } from "./comum.ts";

/*
 * Abertura, uma vez por visita: os anéis se desenham, a Mamadi do logo sobe, a fita abre,
 * o hambúrguer cai no lugar. O selo vira como moeda e do outro lado está a Mamadi de verdade.
 * O círculo cresce até tomar a tela. Um toque pula.
 */
const SAI = "cubic-bezier(.16,1,.3,1)", QUICA = "cubic-bezier(.34,1.56,.64,1)", ENTRA = "cubic-bezier(.6,0,.9,.4)";

export function abertura(pronta: () => void): void {
  const cx = $("#abertura")!, tras = $("#abre-tras")!, frente = $("#abre-frente")!, hero = $("#inicio")!, cenaEl = $("#hero-cena")!, foto = $(".hf-rua", hero)!;
  const feitas: Animation[] = [];
  let acabou = false;
  const anima = (el: Element | null | undefined, k: Keyframe[], delay: number, duration: number, easing = SAI) => { if (el) feitas.push(el.animate(k, { delay, duration, easing, fill: "both" })); };

  const fim = () => {
    if (acabou) return;
    acabou = true;
    try { sessionStorage["abriu"] = "1"; } catch { /* aba privada */ }
    feitas.forEach((a) => a.cancel());
    raizEl.classList.remove("abrindo");
    hero.style.clipPath = "";
    cx.remove();
    pronta();
  };

  // 1. o logo se monta
  anima($(".l-anel", tras), [{ strokeDasharray: "1", strokeDashoffset: "1" }, { strokeDasharray: "1", strokeDashoffset: "0" }], 0, 720);
  $$(".l-arco", tras).forEach((a) => anima(a, [{ strokeDasharray: "1", strokeDashoffset: "1" }, { strokeDasharray: "1", strokeDashoffset: "0" }], 160, 620));
  $$(".l-estrela", tras).forEach((e, n) => anima(e, [{ opacity: 0 }, { opacity: 1 }], 260 + n * 55, 120, "linear"));
  const disco = $(".l-disco", tras)!;
  disco.style.transformOrigin = "510px 451px";
  anima(disco, [{ transform: "scale(0)" }, { transform: "scale(1)" }], 120, 620, QUICA);
  anima($(".l-mascote", tras), [{ transform: "translateY(760px)" }, { transform: "none" }], 420, 620, QUICA);
  anima($(".l-arco-txt", tras), [{ opacity: 0 }, { opacity: 1 }], 700, 260, "linear");
  const fita = $(".af-faixa", frente)!;
  fita.style.transformOrigin = "540px 868px";
  anima(fita, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], 700, 480);
  $$(".af-letra", frente).forEach((l, n) => anima(l, [{ transform: "translateY(60px)", opacity: 0 }, { transform: "none", opacity: 1 }], 860 + n * 26, 260, QUICA));
  [...$$(".af-lanche path", frente)].reverse().forEach((p, n) => anima(p, [{ transform: "translateY(-150px)", opacity: 0 }, { transform: "none", opacity: 1 }], 1040 + n * 90, 340, QUICA));
  const m = $(".l-mascote", tras)!;
  setTimeout(() => m.classList.add("piscando"), 1540);

  // 2. vira a moeda: some o desenho, aparece a pessoa
  const T = 1880;
  setTimeout(() => {
    if (acabou) return;
    const L = tras.getBoundingClientRect(), k = L.width / 1020;
    const X = L.left + 510 * k, Y = L.top + 451 * k, R = 361 * k;
    const h = hero.getBoundingClientRect(), f = foto.getBoundingClientRect();
    const rx = f.left + f.width * 0.47, ry = f.top + f.height * 0.318; // a cabeça dela na foto, com a touca
    const perto = (R * 2.06) / (f.height * 0.311);
    const cX = X - h.left, cY = Y - h.top, longe = Math.hypot(Math.max(cX, h.width - cX), Math.max(cY, h.height - cY)) + 20;
    cenaEl.style.transformOrigin = `${rx - h.left}px ${ry - h.top}px`;
    const inicio = `translate(${X - rx}px,${Y - ry}px)`;
    const meio = 190;
    tras.style.transformOrigin = `${(510 / 1020) * 100}% ${(451 / 1080) * 100}%`;
    const base = "translate(-50%,-50%)";
    anima(frente, [{ transform: base, opacity: 1 }, { transform: `${base} translateY(70vh) rotate(9deg)`, opacity: 1 }], 0, 420, ENTRA);
    anima($(".l-arco-txt", tras), [{ opacity: 1 }, { opacity: 0 }], 0, 120, "linear");
    anima(tras, [{ transform: `${base} scaleX(1)` }, { transform: `${base} scaleX(0)` }], 0, meio, "ease-in");
    setTimeout(() => {
      if (acabou) return;
      raizEl.classList.add("virou");
      $(".l-disco", tras)!.style.display = "none"; m.style.display = "none";
      anima(tras, [{ transform: `${base} scaleX(0)` }, { transform: `${base} scaleX(1)` }], 0, 300);
      // o círculo achatado abre junto com o anel
      const elipse = (rx1: number, ry1: number) => `ellipse(${rx1}px ${ry1}px at ${cX}px ${cY}px)`;
      hero.style.visibility = "visible";
      anima(cenaEl, [{ transform: `${inicio} scale(${perto * 1.07})` }, { transform: `${inicio} scale(${perto})` }], 0, 420, "linear");
      anima(hero, [{ clipPath: elipse(0, R) }, { clipPath: elipse(R, R) }], 0, 300);
      const abreT = 560;
      anima(tras, [{ transform: `${base} scale(1)`, opacity: 1 }, { transform: `${base} scale(4.6)`, opacity: 0 }], abreT, 820, "cubic-bezier(.5,0,.2,1)");
      anima(hero, [{ clipPath: elipse(R, R) }, { clipPath: elipse(longe, longe) }], abreT, 820, "cubic-bezier(.62,0,.2,1)");
      anima(cenaEl, [{ transform: `${inicio} scale(${perto})` }, { transform: "none" }], abreT, 900, "cubic-bezier(.5,0,.1,1)");
      setTimeout(fim, abreT + 860);
    }, meio);
  }, T);

  const pula = () => fim();
  addEventListener("pointerdown", pula, { once: true });
  addEventListener("keydown", pula, { once: true });
  addEventListener("wheel", pula, { once: true, passive: true });
}
