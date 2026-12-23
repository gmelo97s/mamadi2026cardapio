import { avisoCozinha } from "../dados/casa.ts";
import { abertura } from "./abertura.ts";
import { $, $$, calmo, cena, comeca, fechaTudo, quica, raizEl, sai, trecho } from "./comum.ts";
import { ligaNota } from "./nota.ts";

const aberta = abertura(true);
void aberta.then(() => { $(".hero-tit .cartaz")?.classList.add("visto"); raizEl.classList.add("chegou"); if (!calmo) $(".hf-copos")?.classList.add("hero-copos-vivo"); });
comeca(aberta);
/* "Como usar" mora no cardápio: é lá que estão as coisas para mostrar. */
document.addEventListener("click", (e) => { if ((e.target as Element).closest("[data-guia]")) fechaTudo(() => { location.href = "/cardapio#como-usar"; }); });
ligaNota();

$("#hero-agora")!.textContent = avisoCozinha().aberta ? "Comidinhas até 19h" : "São Paulo";

/* A barra de baixo só aparece depois da primeira tela: ali os botões grandes já fazem esse papel. */
const doca = $("#doca")!;
new IntersectionObserver(([e]) => doca.classList.toggle("fora", e!.intersectionRatio > 0.42), { threshold: [0.3, 0.42, 0.5] }).observe($("#inicio")!);

const px = (n: number) => n.toFixed(2);
if (!calmo) {
  /* Primeira tela: rolar traz os copos para a frente e o título sobe. */
  const copos = $(".hf-copos")!, tit = $(".hero-tit")!, rua = $(".hf-rua")!, cenaEl = $("#hero-cena")!;
  cena($("#inicio"), "passa", (t) => {
    const p = trecho(t, 0.5, 1);
    copos.style.scale = px(1 + p * 0.34);
    copos.style.translate = `0 ${px(p * -5)}%`;
    tit.style.translate = `0 ${px(p * -46)}%`;
    rua.style.scale = px(1 + p * 0.06);
    cenaEl.style.translate = `0 ${px(p * 12)}%`;
  });

  /* Comidinhas: a página para e os pratos entram rolando. */
  const [churrasco, baiao] = $$("[data-painel]");
  const foto = $(".painel--foto img")!;
  const partes = (el: HTMLElement) => ({ el, prato: $(".prato", el)!, img: $(".prato img", el)!, tit: $(".painel-tit", el)!, selo: $(".bilhete, .carimbo", el)! });
  const A = partes(churrasco!), B = partes(baiao!);
  const entra = (x: ReturnType<typeof partes>, p: number, a: number, giro: number) => {
    const f = sai(trecho(p, a, a + 0.2)), r = sai(trecho(p, a + 0.04, a + 0.3)), s = trecho(p, a + 0.25, a + 0.33);
    x.el.style.translate = `${px((1 - f) * 118)}vw 0`;
    x.prato.style.translate = `${px((1 - r) * 130)}vw 0`;
    x.img.style.transform = `rotate(${px((1 - r) * giro)}deg)`;
    x.tit.style.translate = `${px((1 - f) * 40)}vw 0`;
    x.selo.style.opacity = s > 0 ? "1" : "0";
    x.selo.style.scale = px(s > 0 ? 1.9 - 0.9 * quica(s) : 1.9);
  };
  cena($("#comidinhas"), "presa", (p) => {
    foto.style.scale = px(1 + sai(trecho(p, 0, 0.36)) * 0.08);
    entra(A, p, 0.16, 420);
    entra(B, p, 0.58, 420);
    const foi = trecho(p, 0.58, 0.8);
    A.prato.style.translate = foi > 0 ? `${px(-foi * 60)}vw 0` : A.prato.style.translate;
    if (foi > 0) A.img.style.transform = `rotate(${px(-foi * 160)}deg)`;
  });

  /* Burger: chega aberto em camadas, com os nomes, e se fecha ainda inteiro na tela, com os botões logo embaixo. */
  const pilha = $("#pilha")!;
  cena(pilha, "passa", (t, tela) => {
    const larg = Math.min(innerWidth * 0.66, 400, tela * 0.46); // igual a --larg em inicio.css
    const pronto = (tela - 84 + larg * 0.17) / (tela + (larg * 102) / 66); // a tampa chegando perto do topo da tela
    const p = sai(trecho(t, pronto - 0.5, pronto - 0.24)) * (1 - sai(trecho(t, pronto - 0.12, pronto)));
    pilha.style.setProperty("--p", px(p)); pilha.style.setProperty("--nomes", px(trecho(p, 0.7, 1)));
  });

  /* As fotos da casa andam mais devagar que a página. */
  $$(".rua img").forEach((i) => cena(i, "passa", (t) => { i.style.objectPosition = `${px(48 + t * 26)}% ${px(24 + t * 14)}%`; }));
}

/* Trocar de burger troca as camadas, o nome e o preço. */
const pilha = $("#pilha")!, nome = $("#monta-nome")!, ir = $<HTMLAnchorElement>("#monta-ir")!;
$$<HTMLButtonElement>(".monta-escolha button").forEach((b, _n, todos) => b.addEventListener("click", () => {
  todos.forEach((x) => x.setAttribute("aria-checked", String(x === b)));
  pilha.dataset["burger"] = b.dataset["burger"]!;
  nome.textContent = b.dataset["nome"]!;
  ir.href = `/cardapio#${b.dataset["id"]}`;
  if (!calmo) nome.animate([{ transform: "scale(1.3) rotate(-3deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.16,1,.3,1)" });
}));

/* 3D só carrega quando a pessoa chega perto. */
new IntersectionObserver(([e], o) => { if (!e!.isIntersecting) return; o.disconnect(); void import("./ra.ts").then((m) => m.palco()).catch(() => $("#tamanho")!.setAttribute("hidden", "")); }, { rootMargin: "500px" }).observe($("#tamanho")!);
