import { $, calmo, raizEl } from "./comum.ts";
import { lugarDaMoeda, viraMoeda } from "./comer.ts";

/*
 * Saída da abertura. O logo se forma sozinho no CSS (estilo/abertura.css); aqui ele dá lugar à página.
 * No alto da página o selo vira como moeda: do outro lado está a Mamadi de verdade e o círculo cresce até tomar a tela.
 * Quem abre o endereço do cardápio cai em COMER: o logo pousa na moeda, os dois viram juntos, e a moeda segue girando até o burger.
 * Nos outros casos o logo voa para o lugar dele no topo. Um toque pula.
 */
const SAI = "cubic-bezier(.16,1,.3,1)", espera = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

/** Resolve na hora de a página entrar em cena. Sem abertura (voltou, ou veio pelo código da mesa), resolve já. */
export function abertura(emComer = false): Promise<void> {
  const cx = $("#abertura");
  if (!cx || !raizEl.classList.contains("abrindo")) { cx?.remove(); return Promise.resolve(); }
  const caixa = cx, logo = $("#ab-logo")!, veu = $("#ab-veu")!, oi = $("#ab-oi")!, topo = $(".topo-marca .logo")!;
  return new Promise((entra) => {
    const feitas: Animation[] = [];
    let saiu = false;
    const anima = (el: Element, k: Keyframe[], duration: number, delay = 0, easing = SAI) => { const a = el.animate(k, { duration, delay, easing, fill: "both" }); feitas.push(a); return a; };
    const limpa = () => {
      feitas.forEach((a) => a.cancel());
      raizEl.classList.remove("abrindo", "pousando", "virou", "soltou");
      caixa.remove();
      entra();
    };

    /** O logo vai para o topo, ou some crescendo quando o topo não está à vista. */
    const voa = (pressa = false) => {
      const de = logo.getBoundingClientRect(), para = topo.getBoundingClientRect(), dur = pressa ? 300 : 600;
      raizEl.classList.add("pousando");
      anima(oi, [{ opacity: 1 }, { opacity: 0 }], 120, 0, "linear");
      if (calmo) anima(caixa, [{ opacity: 1 }, { opacity: 0 }], 260, 0, "linear");
      else if (para.bottom > 0 && para.top < innerHeight) {
        anima(logo, [{ transform: "none" }, { transform: `translate(${para.left + para.width / 2 - de.left - de.width / 2}px, ${para.top + para.height / 2 - de.top - de.height / 2}px) scale(${para.width / de.width})` }], dur, 0, "cubic-bezier(.6,0,.12,1)");
        anima(veu, [{ opacity: 1 }, { opacity: 0 }], dur * 0.6, dur * 0.3, "linear");
      } else {
        raizEl.classList.remove("pousando");
        anima(logo, [{ transform: "none", opacity: 1 }, { transform: "scale(1.16)", opacity: 0 }], dur * 0.7, 0, "ease-in");
        anima(veu, [{ opacity: 1 }, { opacity: 0 }], dur * 0.7, dur * 0.2, "linear");
      }
      setTimeout(entra, dur * 0.5);
      setTimeout(limpa, calmo ? 270 : dur);
    };

    const moeda = async (foto: HTMLImageElement) => {
      await Promise.race([foto.decode().catch(() => {}), espera(1500)]);
      if (saiu) return;
      saiu = true;
      const hero = $("#hero")!, cena = $("#hero-cena")!, tras = $("#ab-tras")!, frente = $("#ab-frente")!;
      const L = tras.getBoundingClientRect(), k = L.width / 1020, X = L.left + 510 * k, Y = L.top + 451 * k, R = 361 * k;
      const h = hero.getBoundingClientRect(), f = foto.getBoundingClientRect();
      const rx = f.left + f.width * 0.47, ry = f.top + f.height * 0.318; // a cabeça dela na foto, com a touca
      const perto = (R * 2.06) / (f.height * 0.311), cX = X - h.left, cY = Y - h.top;
      const longe = Math.hypot(Math.max(cX, h.width - cX), Math.max(cY, h.height - cY)) + 20;
      cena.style.transformOrigin = `${rx - h.left}px ${ry - h.top}px`;
      tras.style.transformOrigin = "50% 41.76%";
      const inicio = `translate(${X - rx}px,${Y - ry}px)`, elipse = (a: number, b: number) => `ellipse(${a}px ${b}px at ${cX}px ${cY}px)`;
      raizEl.classList.add("soltou");
      anima(oi, [{ opacity: 1 }, { opacity: 0 }], 140, 0, "linear");
      anima(frente, [{ transform: "none" }, { transform: "translateY(75vh) rotate(9deg)" }], 420, 0, "cubic-bezier(.6,0,.9,.4)");
      anima($(".ab-burger", tras)!, [{ opacity: 1 }, { opacity: 0 }], 120, 0, "linear");
      await anima(tras, [{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }], 180, 0, "ease-in").finished.catch(() => {});
      if (!caixa.isConnected) return;
      raizEl.classList.add("virou");
      $("#ab-meio")!.style.display = veu.style.display = "none";
      const abre = 400; // o tempo de reconhecer a Mamadi antes de o círculo crescer
      anima(tras, [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], 280);
      anima(hero, [{ clipPath: elipse(0, R) }, { clipPath: elipse(R, R) }], 280); // o círculo achatado abre junto com o anel
      anima(cena, [{ transform: `${inicio} scale(${perto * 1.07})` }, { transform: `${inicio} scale(${perto})` }], abre, 0, "linear");
      anima(tras, [{ transform: "scale(1)", opacity: 1 }, { transform: "scale(4.6)", opacity: 0 }], 700, abre, "cubic-bezier(.5,0,.2,1)");
      anima(hero, [{ clipPath: elipse(R, R) }, { clipPath: elipse(longe, longe) }], 700, abre, "cubic-bezier(.62,0,.2,1)");
      anima(cena, [{ transform: `${inicio} scale(${perto})` }, { transform: "none" }], 760, abre, "cubic-bezier(.5,0,.1,1)");
      setTimeout(limpa, abre + 740);
    };

    /** Do endereço do cardápio: o disco do logo desce até a moeda, no mesmo tamanho, e a cena de COMER continua dele. */
    const pousaNaMoeda = () => {
      const de = $("#ab-tras")!.getBoundingClientRect(), k = de.width / 1020, m = lugarDaMoeda(), s = m.r / (361 * k);
      const x = m.x - (de.left + 510 * k), y = m.y - (de.top + 451 * k), tras = $("#ab-tras")!;
      raizEl.classList.add("pousando", "soltou");
      tras.style.transformOrigin = "50% 41.76%";
      anima(oi, [{ opacity: 1 }, { opacity: 0 }], 120, 0, "linear");
      anima($("#ab-frente")!, [{ transform: "none" }, { transform: "translateY(75vh) rotate(9deg)" }], 420, 0, "cubic-bezier(.6,0,.9,.4)");
      anima($(".ab-burger", tras)!, [{ opacity: 1 }, { opacity: 0 }], 160, 0, "linear");
      const la = `translate(${x}px,${y}px)`, meia = 170;
      anima(tras, [{ transform: "none" }, { transform: `${la} scale(${s})` }], 520, 0, "cubic-bezier(.6,0,.12,1)");
      anima(veu, [{ opacity: 1 }, { opacity: 0 }], 320, 140, "linear");
      setTimeout(() => {
        void anima(tras, [{ transform: `${la} scale(${s})` }, { transform: `${la} scale(0,${s})` }], meia, 0, "ease-in").finished.then(limpa, () => {});
        viraMoeda(meia);
      }, 540);
    };

    const pula = () => { if (caixa.isConnected && !saiu) { saiu = true; voa(true); } else if (raizEl.classList.contains("virou")) limpa(); };
    caixa.addEventListener("pointerdown", pula);
    addEventListener("keydown", pula, { once: true });
    addEventListener("wheel", pula, { once: true, passive: true });

    // o logo terminou de se formar (ou já tinha terminado, em aparelho lento)
    void Promise.allSettled(caixa.getAnimations({ subtree: true }).map((a) => a.finished)).then(async () => {
      await espera(calmo ? 260 : 60);
      if (saiu) return;
      const foto = !calmo && scrollY < 8 && !location.hash ? $<HTMLImageElement>(".hf-rua") : null;
      if (foto && !emComer) return moeda(foto);
      saiu = true;
      if (emComer && !calmo) pousaNaMoeda(); else voa();
    });
  });
}
