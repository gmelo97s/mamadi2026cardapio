import { casa } from "../dados/casa.ts";
import { combina } from "../dados/combina.ts";
import { ehBebida, itemPorId, modelo } from "../dados/cardapio.ts";
import type { Item } from "../dados/tipos.ts";
import { cartaz, icone, linhasNome, preco, precoCurto, precoDe } from "../paginas/pecas.ts";
import { etiquetas } from "../paginas/cardapio.ts";
import { $, $$, abre, calmo, fecha, folha, observa } from "./comum.ts";
import { poe, precoLinha, quantosDe, type Linha } from "./comanda.ts";
import { guardado } from "./favoritos.ts";

/*
 * Ficha do item: foto grande, o essencial, escolhas e "adicionar".
 * No celular a foto tocada na lista cresce até virar a da ficha, e volta para o lugar dela ao fechar.
 */

const d = $<HTMLDialogElement>("#ficha")!, corpo = $("#ficha-corpo")!, botao = $("#f-poe")!, ja = $("#f-ja")!, coracao = $("#f-fav")!;
let item: Item | undefined, v = 0, q = 1;
let escolhas: string[][] = [];

const quantas = (nome: string) => Number(nome.match(/\d/)?.[0] ?? 1);
/** "Sabores" vira "o sabor"; "Escolha 2 espetinhos" vira "2 espetinhos"; só "Escolha" vira "qual". */
const nomes: Record<string, string> = { Sabor: "o sabor", Sabores: "o sabor", Recheio: "o recheio", Cachaça: "a cachaça", Base: "a base", Escolha: "qual" };
const escolhe = (nome: string) => `Escolhe ${nomes[nome] ?? nome.replace(/^Escolha /, "").toLowerCase()}`;

function html(i: Item): string {
  const foto = i.video && !calmo ? `<video src="/videos/${i.video}.mp4" poster="/fotos/${i.foto}.webp" autoplay muted loop playsinline></video>` : `<img src="/fotos/${i.foto}.webp" width="832" height="1040" decoding="async" alt="${i.nome}">`;
  return `<div class="ficha-foto" style="background-image:url(/fotos/p/${i.foto}.webp)">${foto}${modelo(i) ? `<button class="ficha-mesa" type="button" data-ra="${i.id}">${icone.cubo}<span>Ver na mesa</span></button>` : ""}</div>
<div class="ficha-txt">
${cartaz("h3", linhasNome(i.nome), { risco: false, classe: "ja" }).replace("<h3", '<h3 id="f-nome"')}
${i.diva ? `<p class="ficha-diva">${i.diva.artista}</p><p class="ficha-gancho">${i.diva.gancho}</p>` : ""}
${i.desc ? `<p class="ficha-desc">${i.desc}${i.topo ? ` ${i.topo}` : ""}</p>` : ""}
${i.un ? `<p class="ficha-un">${i.un[0]!.toUpperCase()}${i.un.slice(1)}</p>` : ""}
${i.marcas?.length ? `<p class="ficha-marcas">${etiquetas(i)}</p>` : ""}
${i.confirmar ? `<p class="ficha-aviso">Confirma com a equipe se tá valendo hoje.</p>` : ""}
${i.variantes ? `<fieldset class="ficha-op"><legend class="etiqueta">Tamanho</legend><div class="ficha-chips" role="radiogroup">${i.variantes.map((x, n) => `<button type="button" role="radio" aria-checked="${n === 0}" data-v="${n}">${x.nome} • ${precoCurto(x.preco)}</button>`).join("")}</div></fieldset>` : ""}
${(i.opcoes ?? []).map((o, n) => `<fieldset class="ficha-op" id="f-op-${n}"><legend class="etiqueta">${escolhe(o.nome)}</legend><div class="ficha-chips">${o.itens.map((x) => `<button type="button" aria-pressed="false" data-g="${n}" data-o="${x}">${x}</button>`).join("")}</div></fieldset>`).join("")}
<div class="ficha-par"><p class="etiqueta etiqueta--linha">Vai bem com</p><ul>${combina(i, ehBebida(i)).map((x) => `<li><a href="#${x.id}" data-item="${x.id}"><img src="/fotos/p/${x.foto}.webp" width="132" height="158" loading="lazy" alt=""><b>${x.nome}</b>${precoDe(x)}</a></li>`).join("")}</ul></div>
<p class="ficha-nota">Foto ilustrativa.</p>
</div>`;
}

/** Manda o link do item: abre o compartilhar do celular ou, sem ele, copia. */
export async function manda(i: Item, b: HTMLElement): Promise<void> {
  const url = `${location.origin}/cardapio#${i.id}`, texto = `${i.nome}, no ${casa.nome}`;
  try {
    if (navigator.share) return await navigator.share({ title: texto, text: texto, url });
    await navigator.clipboard.writeText(url);
    b.classList.add("foi");
    setTimeout(() => b.classList.remove("foi"), 1400);
  } catch { /* desistiu de mandar */ }
}

/** Primeiro grupo em que ainda falta escolher; -1 quando está tudo escolhido. */
const falta = () => escolhas.findIndex((l) => !l.length);
function valor(): void {
  if (!item) return;
  const c = precoLinha(item, v) * q, f = falta(), n = quantosDe(item.id);
  $("#f-q", d)!.textContent = String(q);
  // enquanto falta escolher, o botão diz o que falta e leva até lá
  botao.innerHTML = f >= 0 ? escolhe(item.opcoes![f]!.nome) : `Adicionar ${preco(c)}`;
  botao.classList.toggle("ficha-poe--falta", f >= 0);
  if (f >= 0) botao.removeAttribute("aria-label"); else botao.setAttribute("aria-label", `Adicionar na comanda, R$ ${precoCurto(c)}`);
  ja.hidden = !n;
  ja.textContent = `Já tem ${n} na comanda`;
}

function monta(i: Item): void {
  item = i; v = 0; q = 1; escolhas = (i.opcoes ?? []).map((o) => (o.itens.length === 1 ? [o.itens[0]!] : []));
  corpo.innerHTML = html(i);
  corpo.scrollTop = 0;
  $(".ficha-txt", d)!.scrollTop = 0;
  coracao.dataset["fav"] = i.id;
  coracao.setAttribute("aria-pressed", String(guardado(i.id)));
  coracao.setAttribute("aria-label", `Guardar nos favoritos: ${i.nome}`);
  valor();
  observa(corpo);
}

/* ——— a foto voa da lista para a ficha e volta ——— */
const FOTO = 0.8; // as fotos do cardápio são todas 4:5
interface Quadro { caixa: DOMRect; x: number; y: number; l: number; raio: number }
/** Onde a foto inteira está na tela (mesmo cortada pelo "cover") e que pedaço dela aparece. */
function mede(img: Element, caixa: Element = img): Quadro {
  const r = img.getBoundingClientRect(), [px, py] = getComputedStyle(img).objectPosition.split(" ").map((x) => parseFloat(x) / 100);
  const l = Math.max(r.width, r.height * FOTO), a = l / FOTO;
  return { caixa: caixa.getBoundingClientRect(), x: r.left + (r.width - l) * (px ?? 0.5), y: r.top + (r.height - a) * (py ?? 0.5), l, raio: parseFloat(getComputedStyle(caixa).borderTopLeftRadius) || 0 };
}
/** O quadro da ficha posto exatamente em cima da foto da lista: mesma escala, mesmo recorte. */
function encaixa(ficha: Quadro, lista: Quadro): Keyframe {
  const k = lista.l / ficha.l, f = ficha.caixa, c = lista.caixa;
  const x = lista.x - (f.left + (ficha.x - f.left) * k), y = lista.y - (f.top + (ficha.y - f.top) * k); // origem no canto de cima
  const borda = (a: number) => `${Math.max(0, a / k).toFixed(1)}px`;
  return { transformOrigin: "0 0", transform: `translate(${x}px, ${y}px) scale(${k})`, clipPath: `inset(${borda(c.top - y - f.top)} ${borda(f.left + x + f.width * k - c.right)} ${borda(f.top + y + f.height * k - c.bottom)} ${borda(c.left - x - f.left)} round ${(lista.raio / k).toFixed(1)}px)` };
}
let origem: HTMLImageElement | undefined, voo: Animation | undefined;
const cabeNaTela = (el: Element) => { const r = el.getBoundingClientRect(); return el.isConnected && r.width > 0 && r.bottom > 60 && r.top < innerHeight - 40; };
const estreito = () => innerWidth < 900;
const parada: Keyframe = { transformOrigin: "0 0", transform: "none", clipPath: "inset(0px 0px 0px 0px round 0px)" };
function voa(ida: boolean): void {
  const foto = $(".ficha-foto", corpo)!, dentro = foto.firstElementChild!, moldura = origem!.closest(".poster a, .dv a") ?? origem!;
  const lista = encaixa(mede(dentro, foto), mede(origem!, moldura));
  origem!.style.visibility = "hidden";
  d.classList.add("voa");
  voo = foto.animate(ida ? [lista, parada] : [parada, lista], { duration: ida ? 460 : 270, easing: ida ? "cubic-bezier(.2,.9,.2,1)" : "cubic-bezier(.5,0,.2,1)", fill: "both" });
  if (ida) void voo.finished.then(() => { pousa(); d.classList.replace("voa", "pousada"); }).catch(() => {}); // "pousada" não deixa a folha subir de novo
}
function pousa(): void { voo?.cancel(); voo = undefined; if (origem) origem.style.visibility = ""; }

/** Abre a ficha. Com uma ficha já aberta, só troca o conteúdo. */
export function abreFicha(id: string, de?: HTMLImageElement | null): void {
  const i = itemPorId.get(id);
  if (!i) return;
  if (d.open && !d.classList.contains("saindo")) {
    pousa(); origem = undefined;
    monta(i);
    history.replaceState(history.state, "", `#${id}`);
    if (!calmo) corpo.animate([{ opacity: 0, transform: "translateX(28px)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "cubic-bezier(.16,1,.3,1)" });
    return;
  }
  const vai = !calmo && estreito() && !!de && cabeNaTela(de);
  if (vai) d.classList.add("voa"); // antes de abrir, para a folha não subir junto com a foto
  abre("ficha", `#${id}`);
  if (vai) d.classList.add("voa"); // reabriu enquanto fechava: a saída tinha tirado
  monta(i);
  origem = vai ? de : undefined;
  if (vai) voa(true);
}
let entra: Linha | undefined;
d.addEventListener("fechou", () => {
  $<HTMLVideoElement>("video", corpo)?.pause();
  // volta para a foto de onde saiu, se ela continua na tela e a ficha está no começo
  if (voo) pousa();
  if (!calmo && origem && corpo.scrollTop < 30 && estreito() && cabeNaTela(origem)) voa(false); else origem = undefined;
});
d.addEventListener("sumiu", () => {
  pousa(); origem = undefined;
  corpo.replaceChildren();
  if (entra) { const l = entra; entra = undefined; poe(l); } // a foto voltou para a lista; agora sobe o bilhete
});
document.addEventListener("comanda", () => { if (folha() === d) valor(); });

d.addEventListener("click", (e) => {
  const b = (e.target as Element).closest<HTMLElement>("button");
  if (!b || !item) return;
  if (b.dataset["v"]) { v = Number(b.dataset["v"]); $$("[data-v]", d).forEach((x) => x.setAttribute("aria-checked", String(x === b))); valor(); }
  if (b.dataset["g"]) {
    const g = Number(b.dataset["g"]), o = b.dataset["o"]!, max = quantas(item.opcoes![g]!.nome), l = escolhas[g]!;
    if (l.includes(o)) l.splice(l.indexOf(o), 1); else { l.push(o); if (l.length > max) l.shift(); }
    $$(`[data-g="${g}"]`, d).forEach((x) => x.setAttribute("aria-pressed", String(l.includes(x.dataset["o"]!))));
    valor();
  }
  if (b.dataset["q"]) { q = Math.min(50, Math.max(1, q + Number(b.dataset["q"]))); valor(); }
  if (b === botao) {
    const f = falta();
    if (f >= 0) {
      const g = $(`#f-op-${f}`, d)!;
      g.scrollIntoView({ behavior: calmo ? "instant" : "smooth", block: "center" });
      if (!calmo) $(".ficha-chips", g)!.animate([0, -7, 7, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 420, delay: 260 });
      return;
    }
    const op = escolhas.flat();
    entra = { id: item.id, q, ...(item.variantes ? { v } : {}), ...(op.length ? { op } : {}) };
    fecha();
  }
  if (b.id === "f-manda") void manda(item, b);
  if (b.dataset["ra"]) void import("./ra.ts").then((m) => m.naMesa(b.dataset["ra"]!));
});
