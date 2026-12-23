import { avisoCozinha } from "../dados/casa.ts";
import { itemPorId, itens, modelo } from "../dados/cardapio.ts";
import { abertura } from "./abertura.ts";
import { $, $$, abre, busca, calmo, cena, comeca, trecho, sai, vai } from "./comum.ts";
import { abreFicha } from "./ficha.ts";

const aberta = abertura();
comeca(aberta);

/* Tocar em qualquer item abre a ficha. */
document.addEventListener("click", (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>("a[data-item]");
  if (!a || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  abreFicha(a.dataset["item"]!, a.closest("dialog") ? null : $<HTMLImageElement>("img", a));
});
document.addEventListener("pede", (e) => pede((e as CustomEvent<string>).detail));

function pede(id: string): void {
  if (id === "busca") { busca(); return; }
  if (itemPorId.has(id)) { abreFicha(id); return; }
  if (document.getElementById(id)) vai(id);
}

/* Destaques: o disco abre os stories daquela parte. O código chega junto com o primeiro toque ou logo depois da página. */
const trazStories = () => import("./stories.ts");
document.addEventListener("click", (e) => { const b = (e.target as Element).closest<HTMLElement>("[data-story]"); if (b) void trazStories().then((m) => m.abreStory(b.dataset["story"]!, b)); });
addEventListener("load", () => setTimeout(() => void trazStories().catch(() => {}), 700));

/* "Como usar" e o convite de quem chega pela primeira vez. */
const trazGuia = () => import("./guia.ts");
document.addEventListener("click", (e) => { if ((e.target as Element).closest("[data-guia]")) void trazGuia().then((m) => m.guia()); });

/* Abas: descem quando os destaques saem da tela e acendem o nome da parte em que a pessoa está. */
new IntersectionObserver(([e]) => $("#abas")!.classList.toggle("vem", !e!.isIntersecting && e!.boundingClientRect.top < 0)).observe($(".destaques")!);
const rola = $("#abas-rola")!;
const links = new Map($$<HTMLAnchorElement>("[data-vai]", rola).map((a) => [a.dataset["vai"]!, a]));
let ativo = "";
function acende(id: string): void {
  if (id === ativo) return;
  links.get(ativo)?.classList.remove("ativo");
  links.get(ativo)?.removeAttribute("aria-current");
  ativo = id;
  const a = links.get(id);
  if (!a) return;
  a.classList.add("ativo");
  a.setAttribute("aria-current", "true");
  rola.scrollTo({ left: a.offsetLeft - (rola.clientWidth - a.offsetWidth) / 2, behavior: calmo ? "instant" : "smooth" });
}
const cats = $$("[data-cat]");
const qual = new IntersectionObserver((l) => l.forEach((e) => { if (e.isIntersecting) acende((e.target as HTMLElement).dataset["cat"]!); }), { rootMargin: "-34% 0px -62% 0px" });
const perto = new IntersectionObserver((l) => l.forEach((e) => e.target.classList.toggle("perto", e.isIntersecting)), { rootMargin: "120px" });
cats.forEach((c) => { qual.observe(c); perto.observe(c); });

/* Hora da cozinha. */
const hora = $("#porta-hora")!, aviso = avisoCozinha();
hora.textContent = aviso.texto;
hora.classList.toggle("aberta", aviso.aberta);

if (!calmo) {
  /* A foto do pôster anda um pouco mais devagar que a página. */
  $$(".poster").forEach((p) => { const i = $("img", p)!; cena(p, "passa", (t) => { i.style.transform = `scale(1.12) translate3d(0,${((t - 0.5) * 9).toFixed(2)}%,0)`; }); });
  const [a, b] = $$(".virada .l"), r = $(".virada .risco")!;
  cena($(".virada"), "passa", (t) => {
    const x = sai(trecho(t, 0.12, 0.36)); // pronto quando a tela encosta em cima, que é onde o menu "Beber" chega
    a!.style.transform = `translate3d(${(1 - x) * -90}vw,0,0)`;
    b!.style.transform = `translate3d(${(1 - x) * 90}vw,0,0)`;
    r.style.clipPath = `inset(0 ${(1 - trecho(t, 0.31, 0.4)) * 100}% 0 0)`;
  });
}

/* Em telas grandes, passar o mouse na lista troca a foto do lado. */
$$(".tipos").forEach((t) => {
  const f = $(".tipos-foto", t)!;
  t.addEventListener("pointerover", (e) => {
    const n = (e.target as Element).closest<HTMLElement>("[data-foto]")?.dataset["foto"];
    if (!n || e.pointerType !== "mouse") return;
    const src = `/fotos/${n}.webp`, de = f.lastElementChild as HTMLImageElement;
    if (de.getAttribute("src") === src) return;
    const i = new Image(704, 880);
    i.alt = ""; i.src = src;
    void i.decode().then(() => { f.append(i); void i.animate([{ opacity: 0, transform: "scale(1.06)" }, { opacity: 1, transform: "none" }], { duration: calmo ? 1 : 420, easing: "ease-out" }).finished.then(() => { while (f.children.length > 1) f.firstElementChild!.remove(); }); }).catch(() => {});
  });
});

/* Na página do cardápio, o hambúrguer da barra abre o menu. */
$(".barra-item[aria-current]")?.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); abre("menu"); });

/* Quem leu o código no computador chega aqui já com o item aberto e o botão da mesa chamando. */
const pedido = new URLSearchParams(location.search), mesa = pedido.get("mesa"), daMesa = mesa && (itemPorId.get(mesa) ?? itens.find((i) => modelo(i) === mesa));
if (daMesa) {
  history.replaceState(null, "", "/cardapio");
  abreFicha(daMesa.id);
  if (pedido.has("visor")) void import("./ra.ts").then((m) => m.naMesa(daMesa.id, true));
  else $(".ficha-mesa")?.classList.add("chama");
}

/* Endereço com # : parte do cardápio, item ou busca. */
const id = daMesa ? "" : decodeURIComponent(location.hash.slice(1));
if (id === "como-usar") {
  history.replaceState(null, "", "/cardapio");
  void aberta.then(trazGuia).then((m) => m.guia());
} else if (id) {
  if (document.getElementById(id) && !itemPorId.has(id) && id !== "busca") requestAnimationFrame(() => document.getElementById(id)!.scrollIntoView({ behavior: "instant" }));
  else { history.replaceState(null, "", "/cardapio"); $(`#i-${CSS.escape(id)}`)?.scrollIntoView({ behavior: "instant", block: "center" }); void aberta.then(() => pede(id)); }
} else if (!daMesa) void aberta.then(trazGuia).then((m) => m.convida());
/* Alguém mandou o link de um item e o cardápio já estava aberto nesta aba. */
addEventListener("hashchange", () => {
  const novo = decodeURIComponent(location.hash.slice(1));
  if (history.state || !itemPorId.has(novo)) return; // voltar e avançar guardam estado; link novo, não
  history.replaceState(null, "", "/cardapio");
  pede(novo);
});
