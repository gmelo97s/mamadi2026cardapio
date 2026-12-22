import { casa } from "../dados/casa.ts";
import { combina } from "../dados/combina.ts";
import { ehBebida, itemPorId } from "../dados/cardapio.ts";
import type { Item } from "../dados/tipos.ts";
import { cartaz, icone, linhasNome, preco, precoCurto, precoDe } from "../paginas/pecas.ts";
import { etiquetas } from "../paginas/cardapio.ts";
import { $, $$, abre, calmo, fecha, observa } from "./comum.ts";
import { poe, precoLinha } from "./comanda.ts";

/* Ficha do item: foto grande, o essencial, escolhas e "quero". */

const d = $<HTMLDialogElement>("#ficha")!, corpo = $("#ficha-corpo")!;
let item: Item | undefined, v = 0, q = 1;
let escolhas: string[][] = [];

const quantas = (nome: string) => Number(nome.match(/\d/)?.[0] ?? 1);

function html(i: Item): string {
  const foto = i.video && !calmo ? `<video src="/videos/${i.video}.mp4" poster="/fotos/${i.foto}.webp" autoplay muted loop playsinline></video>` : `<img src="/fotos/${i.foto}.webp" width="832" height="1040" alt="${i.nome}">`;
  return `<div class="ficha-foto">${foto}${i.ra ? `<button class="ficha-mesa" type="button" data-ra="${i.ra}">${icone.cubo}<span>Ver na mesa</span></button>` : ""}</div>
<div class="ficha-txt">
${cartaz("h3", linhasNome(i.nome), { risco: false, classe: "ja" }).replace("<h3", '<h3 id="f-nome"')}
${i.diva ? `<p class="ficha-diva">${i.diva.artista}</p><p class="ficha-gancho">${i.diva.gancho}</p>` : ""}
${i.desc ? `<p class="ficha-desc">${i.desc}${i.topo ? ` ${i.topo}` : ""}</p>` : ""}
${i.un ? `<p class="ficha-un">${i.un[0]!.toUpperCase()}${i.un.slice(1)}</p>` : ""}
${i.marcas?.length ? `<p class="ficha-marcas">${etiquetas(i)}</p>` : ""}
${i.confirmar ? `<p class="ficha-aviso">Confirma com a equipe se tá valendo hoje.</p>` : ""}
${i.variantes ? `<fieldset class="ficha-op"><legend class="etiqueta">Tamanho</legend><div class="ficha-chips" role="radiogroup">${i.variantes.map((x, n) => `<button type="button" role="radio" aria-checked="${n === 0}" data-v="${n}">${x.nome} • ${precoCurto(x.preco)}</button>`).join("")}</div></fieldset>` : ""}
${(i.opcoes ?? []).map((o, n) => `<fieldset class="ficha-op"><legend class="etiqueta">${o.nome}</legend><div class="ficha-chips">${o.itens.map((x) => `<button type="button" aria-pressed="false" data-g="${n}" data-o="${x}">${x}</button>`).join("")}</div></fieldset>`).join("")}
<div class="ficha-par"><p class="etiqueta etiqueta--linha">Vai bem com</p><ul>${combina(i, ehBebida(i)).map((x) => `<li><a href="#${x.id}" data-item="${x.id}"><img src="/fotos/p/${x.foto}.webp" width="132" height="158" loading="lazy" alt=""><b>${x.nome}</b>${precoDe(x)}</a></li>`).join("")}</ul></div>
<p class="ficha-nota">Foto ilustrativa.</p>
</div>
<div class="ficha-barra"><div class="ficha-q"><button type="button" data-q="-1" aria-label="Menos um">${icone.menos}</button><b id="f-q">1</b><button type="button" data-q="1" aria-label="Mais um">${icone.mais}</button></div><button class="botao ficha-poe" type="button" id="f-poe"></button><button class="ficha-manda" type="button" id="f-manda" aria-label="Mandar para alguém">${icone.manda}</button></div>`;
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

function valor(): void {
  if (!item) return;
  const c = precoLinha(item, v) * q;
  $("#f-q", d)!.textContent = String(q);
  const b = $("#f-poe", d)!;
  b.innerHTML = `Quero ${preco(c)}`;
  b.setAttribute("aria-label", `Pôr na comanda, R$ ${precoCurto(c)}`);
}

function monta(i: Item): void {
  item = i; v = 0; q = 1; escolhas = (i.opcoes ?? []).map(() => []);
  corpo.innerHTML = html(i);
  d.scrollTop = 0;
  $(".ficha-txt", d)?.scrollTo(0, 0);
  valor();
  observa(corpo);
}

/** Abre a ficha. Se veio de uma foto na lista, a foto cresce até virar a da ficha. */
export function abreFicha(id: string, de?: HTMLImageElement | null): void {
  const i = itemPorId.get(id);
  if (!i) return;
  const troca = d.open && !d.classList.contains("saindo");
  const faz = () => { monta(i); if (troca) history.replaceState(history.state, "", `#${id}`); else abre("ficha", `#${id}`); };
  if (calmo || !document.startViewTransition || !de) return faz();
  de.style.viewTransitionName = "foto";
  d.classList.add("sem-anima");
  const t = document.startViewTransition(() => { de.style.viewTransitionName = ""; faz(); const f = $(".ficha-foto", d); if (f) f.style.viewTransitionName = "foto"; });
  void t.finished.finally(() => { const f = $(".ficha-foto", d); if (f) f.style.viewTransitionName = ""; d.classList.remove("sem-anima"); });
}

d.addEventListener("click", (e) => {
  const b = (e.target as Element).closest<HTMLElement>("button");
  if (!b || !item) return;
  if (b.dataset["v"]) { v = Number(b.dataset["v"]); $$("[data-v]", d).forEach((x) => x.setAttribute("aria-checked", String(x === b))); valor(); }
  if (b.dataset["g"]) {
    const g = Number(b.dataset["g"]), o = b.dataset["o"]!, max = quantas(item.opcoes![g]!.nome), l = escolhas[g]!;
    if (l.includes(o)) l.splice(l.indexOf(o), 1); else { l.push(o); if (l.length > max) l.shift(); }
    $$(`[data-g="${g}"]`, d).forEach((x) => x.setAttribute("aria-pressed", String(l.includes(x.dataset["o"]!))));
  }
  if (b.dataset["q"]) { q = Math.min(50, Math.max(1, q + Number(b.dataset["q"]))); valor(); }
  if (b.id === "f-poe") { const op = escolhas.flat(); poe({ id: item.id, q, ...(item.variantes ? { v } : {}), ...(op.length ? { op } : {}) }); fecha(); }
  if (b.id === "f-manda") void manda(item, b);
  if (b.dataset["ra"]) void import("./ra.ts").then((m) => m.naMesa(b.dataset["ra"]!));
});
