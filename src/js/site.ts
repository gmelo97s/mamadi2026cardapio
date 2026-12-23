import { avisoCozinha } from "../dados/casa.ts";
import { itemPorId, itens, modelo } from "../dados/cardapio.ts";
import { abertura } from "./abertura.ts";
import { ligaBeber } from "./beber.ts";
import { ligaCenas } from "./cenas.ts";
import { ligaComer } from "./comer.ts";
import { $, busca, chegou, comeca, raizEl, vai } from "./comum.ts";
import { ligaDoca } from "./doca.ts";
import { abreFicha } from "./ficha.ts";
import { abreGrupo, escolheNoGrupo } from "./grupo.ts";
import { ligaNota } from "./nota.ts";
import { confere, quandoMudar } from "./onde.ts";
import { ligaRoda } from "./roda.ts";
import { ligaViagem } from "./viagem.ts";
import { ligaVivo } from "./vivo.ts";

const pedido = new URLSearchParams(location.search), limpo = () => history.replaceState(null, "", location.pathname);
const navega = (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type;
/* O endereço do cardápio começa em COMER, a não ser que a pessoa tenha recarregado ou voltado: aí ela fica onde estava. */
const emComer = raizEl.dataset["comeco"] === "comer" && !location.hash && !pedido.has("mesa") && navega !== "back_forward" && navega !== "reload";
if (emComer) $("#comer")!.scrollIntoView({ behavior: "instant" });

ligaComer();
ligaBeber();
ligaCenas();
ligaRoda();
ligaDoca();
ligaViagem();
const aberta = abertura(emComer);
ligaVivo(aberta);
comeca();
ligaNota();
void aberta.then(() => { raizEl.classList.add("chegou"); $(".hero-tit .cartaz")?.classList.add("visto"); });

/* Tocar em qualquer item abre a ficha; na etiqueta, todo mundo que tem a ver. */
document.addEventListener("click", (e) => {
  const alvo = e.target as Element, t = alvo.closest<HTMLElement>("[data-etiqueta]");
  if (t) { abreGrupo(t.dataset["etiqueta"]!); return; }
  const a = alvo.closest<HTMLAnchorElement>("a[data-item]");
  if (!a || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  const id = a.dataset["item"]!;
  if (a.closest("#grupo")) escolheNoGrupo(id); else abreFicha(id, a.closest("dialog") ? null : $<HTMLImageElement>(".linha-foto img, .dv-foto img", a.closest(".linha, .dv") ?? a));
});
function pede(id: string): void {
  if (id === "busca") { busca(); return; }
  if (itemPorId.has(id)) { abreFicha(id); return; }
  if (document.getElementById(id)) vai(id);
}
document.addEventListener("pede", (e) => pede((e as CustomEvent<string>).detail));

/* Bolinhas do topo: abrem os stories daquela parte, e a página vai para ela por baixo. O código chega logo depois da página. */
const trazStories = () => import("./stories.ts");
document.addEventListener("click", (e) => { const b = (e.target as Element).closest<HTMLElement>("[data-story]"); if (b) void trazStories().then((m) => m.abreStory(b.dataset["story"]!, b)); });
addEventListener("load", () => setTimeout(() => void trazStories().catch(() => {}), 900));

/* "Como usar" e o convite de quem chega pela primeira vez na lista. */
const trazGuia = () => import("./guia.ts");
document.addEventListener("click", (e) => { if ((e.target as Element).closest("[data-guia]")) void trazGuia().then((m) => m.guia()); });
new IntersectionObserver(([e], o) => { if (e!.isIntersecting) { o.disconnect(); void trazGuia().then((m) => m.convida()).catch(() => {}); } }, { rootMargin: "0px 0px -50% 0px" }).observe($("#lanches .itens")!);

/* Hora da cozinha. */
const aviso = avisoCozinha();
$("#hero-agora")!.textContent = aviso.aberta ? "Comidinhas até 19h" : "São Paulo";
const hora = $("#hora-cozinha");
if (hora) { hora.textContent = aviso.texto; hora.classList.toggle("aberta", aviso.aberta); }

/* No computador, tocar no logo do topo volta ao começo; nas partes do meio o logo dá lugar às bolinhas. */
quandoMudar((p) => { if (p === "inicio" && location.hash && !history.state) limpo(); });

/* Quem leu o código no computador chega aqui já com o item aberto e o botão da mesa chamando. */
const mesa = pedido.get("mesa"), daMesa = mesa && (itemPorId.get(mesa) ?? itens.find((i) => modelo(i) === mesa));
const mostraNaLista = (id: string) => { $(`#i-${CSS.escape(id)}`)?.scrollIntoView({ behavior: "instant", block: "center" }); confere(); chegou(id); };
if (daMesa) {
  limpo();
  mostraNaLista(daMesa.id);
  abreFicha(daMesa.id);
  if (pedido.has("visor")) void import("./ra.ts").then((m) => m.naMesa(daMesa.id, true));
  else $(".ficha-mesa")?.classList.add("chama");
}

/* Endereço com # : parte do site, item ou busca. */
const id = daMesa ? "" : decodeURIComponent(location.hash.slice(1));
if (id === "como-usar") { limpo(); void aberta.then(trazGuia).then((m) => m.guia()); }
else if (id === "busca" || itemPorId.has(id)) { limpo(); mostraNaLista(id); void aberta.then(() => pede(id)); }
else if (id && document.getElementById(id)) requestAnimationFrame(() => { document.getElementById(id)!.scrollIntoView({ behavior: "instant" }); confere(); chegou(id); });
/* Alguém mandou o link de um item e o site já estava aberto nesta aba. */
addEventListener("hashchange", () => {
  const novo = decodeURIComponent(location.hash.slice(1));
  if (history.state || !itemPorId.has(novo)) return; // voltar e avançar guardam estado; link novo, não
  limpo();
  pede(novo);
});
