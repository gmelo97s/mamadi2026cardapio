import { catPorId, itemPorId, itensDa } from "../dados/cardapio.ts";
import { fotoDe, frenteDe, miniDe, storyDe } from "../dados/arquivos.ts";
import { medida } from "../dados/quadros.ts";
import type { CatId, Categoria, Item } from "../dados/tipos.ts";
import { risco, volta } from "../marca/pincel.ts";
import { cartaz, doisTons, etiquetas, fav, icone, linhasNome, precoCurto, precoDe } from "./pecas.ts";

/*
 * O cardápio dentro da rolagem. Cada parte começa com um prato só, em cena, e segue com a lista limpa:
 * nome, preço, uma etiqueta e a foto.
 */

export const item = (id: string): Item => {
  const i = itemPorId.get(id);
  if (!i) throw new Error(`Item não existe no cardápio: ${id}`);
  return i;
};
const alt = (i: Item) => (i.desc ? `${i.nome}: ${i.desc}` : i.nome).replace(/"/g, "&quot;");

/* A linha inteira abre o item; a etiqueta e o coração ficam por cima, com o próprio toque. */
const linha = (i: Item, curta = false) => `<li class="linha${curta ? " linha--curta" : ""}" id="i-${i.id}" data-v>
<a class="linha-txt" href="#${i.id}" data-item="${i.id}"><h3>${curta ? i.nome.replace(/^Litrão (?!Original$)/, "") : i.nome}</h3>${i.desc && !curta ? `<p>${i.desc}</p>` : i.un ? `<p>${i.un}</p>` : ""}</a>
<div class="linha-pe">${precoDe(i)}${etiquetas(i)}</div>
<span class="linha-foto"><img src="${miniDe(i.foto)}" width="264" height="330" loading="lazy" decoding="async" alt=""></span>${fav(i, false, "fav--foto")}</li>`;

const diva = (i: Item) => { const [a, b] = doisTons(i.nome); return `<li class="dv" id="i-${i.id}" data-v><a href="#${i.id}" data-item="${i.id}"><span class="dv-foto"><img src="${fotoDe(i.foto)}" width="832" height="1040" loading="lazy" decoding="async" alt="${alt(i)}"></span><span class="dv-txt"><b>${a}${b ? ` <em>${b}</em>` : ""}</b><i>${i.diva!.artista}</i></span></a>${etiquetas(i)}${fav(i, false, "fav--foto")}</li>`; };

/** O prato que abre a parte: a foto entra pequena, cresce até tomar a tela e o nome passa por trás da comida. */
const abre = (id: string, linhas: string[]) => {
  const i = item(id), real = id === "caipirinha-viva-o-nordeste", v = Math.min(...(i.variantes?.map((x) => x.preco) ?? [i.preco ?? 0]));
  const nome = `<div class="edit-nome">${cartaz("p", linhas, { risco: false, classe: "ja" })}</div>`;
  return `<div class="edit${real ? " edit--real" : ""}" data-edit${i.video ? ` data-video="${i.foto}"` : ""}><a class="edit-tela" href="#${id}" data-item="${id}" aria-label="${i.nome}, ${i.variantes ? "a partir de " : ""}R$ ${precoCurto(v)}">
<div class="edit-quadro" style="--n:${medida(i.foto).nome};--ls:${linhas.length}"><div class="edit-foto"><img src="${storyDe(i.foto)}" width="1080" height="1920" loading="lazy" decoding="async" alt="${alt(i)}"></div>
${nome}${real ? "" : `<div class="edit-foto edit-frente" aria-hidden="true"><img src="${storyDe(i.foto)}" width="1080" height="1920" loading="lazy" decoding="async" alt="" style="${frenteDe(i.foto)}"></div>`}</div>
<div class="edit-pe"><span class="edit-preco">${i.variantes ? "<small>a partir de</small>" : ""}<b><i>R$</i>${precoCurto(v)}</b>${volta()}</span><span class="botao">Quero esse</span></div></a></div>`;
};

/* Comidinhas: a foto dela, e os pratos do fim de semana rolam pela mesa. */
const churrasco = item("churrasco-da-mamadi"), baiao = item("baiao-de-dois");
const pregao = `<div class="pregao" id="pregao"><div class="pregao-tela">
<div class="painel painel--foto"><img src="/casa/mamadi-fala.webp" width="1200" height="1294" loading="lazy" decoding="async" alt="A Mamadi em frente ao bar, com o muro pintado e as mesas de madeira atrás">
<div class="painel-tit">${cartaz("p", ["Feito pela", "<em>Mamadi.</em>"], { risco: 0 })}</div></div>
<a class="painel painel--laranja" href="#${churrasco.id}" data-item="${churrasco.id}" data-painel>
<div class="painel-tit">${cartaz("p", ["Fim de semana", "tem churrasco."], { risco: 1 })}</div>
<div class="prato" data-roda><img src="/selos/prato-churrasco.webp" width="900" height="900" loading="lazy" decoding="async" alt="Prato de churrasco com arroz, farofa, vinagrete e feijão"></div>
<div class="bilhete"><p>1 churrasco<br>da Mamadi</p><p class="bilhete-preco">R$ ${precoCurto(churrasco.preco!)}${volta()}</p></div></a>
<a class="painel painel--barro" href="#${baiao.id}" data-item="${baiao.id}" data-painel>
<div class="painel-tit">${cartaz("p", ["Domingo", '<span class="miudinho">tem</span> <em>baião.</em>'], { risco: false })}</div>
<div class="prato" data-roda><img src="/selos/prato-baiao.webp" width="900" height="900" loading="lazy" decoding="async" alt="Baião de dois com queijo coalho, contra-filé e mandioca frita"></div>
<div class="carimbo"><span>Serve 2</span>${risco(2)}<b><small>R$</small>${precoCurto(baiao.preco!)}</b></div></a>
</div></div>`;

/** O que vem antes da lista em cada parte. Lanches abre com o burger da segunda dobra, e Divas com o fundo do copo. */
const cena: Partial<Record<CatId, string>> = {
  pratos: pregao,
  porcoes: abre("couvert-da-mamadi", ["Couvert", "<em>da Mamadi</em>"]),
  tabuas: abre("tabua-mista", ["Tábua", "<em>Mista</em>"]),
  drinks: abre("promo-3-caipirinhas", ["3 caipirinhas", "<em>de limão</em>"]),
};
const recado: Partial<Record<CatId, string>> = {
  pratos: `<p class="cat-nota" id="hora-cozinha">Quarta a domingo, 12h às 19h</p>`,
  divas: `<p class="cat-nota">R$ 25 cada</p>`,
};

function lista(c: Categoria): string {
  const l = itensDa(c.id);
  if (c.id === "divas") return `<ul class="dvs">${l.map(diva).join("")}</ul>`;
  const extras = l.filter((i) => /^(extra-|maionese)/.test(i.id)), resto = l.filter((i) => !extras.includes(i));
  return `<ul class="itens">${resto.map((i) => linha(i, !!c.lista)).join("")}</ul>${extras.length ? `<div class="extras"><h3>Bota mais</h3><ul class="itens">${extras.map((i) => linha(i, true)).join("")}</ul></div>` : ""}`;
}

export function parte(id: CatId): string {
  const c = catPorId.get(id)!, [a, b] = c.titulo ?? doisTons(c.curto);
  return `<section class="cat" data-cat="${id}" data-grupo="${c.grupo}" aria-labelledby="t-${id}">${cena[id] ?? ""}
<div class="cat-corpo" id="${id}"><header class="cat-cab">${cartaz("h2", [b ? `${a} <em>${b}</em>` : a], { risco: c.nome.length % 3, leitor: c.nome }).replace("<h2", `<h2 id="t-${id}"`)}${recado[id] ?? ""}</header>
<div class="cat-lista">${lista(c)}</div></div></section>`;
}

const passo = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
export const stories = `<dialog class="stories" id="stories" aria-label="Fotos do cardápio"><p class="so-leitor" id="st-aviso" aria-live="polite"></p>
<button class="st-viz st-viz--antes" type="button" data-vira="-1" hidden></button><button class="st-seta st-seta--antes" type="button" data-passo="-1" aria-label="Voltar um">${passo}</button>
<svg class="defs" width="0" height="0" aria-hidden="true"><path id="st-arco" d="M70 17a53 53 0 1 1-.1 0"/></svg><div class="st-palco"></div>
<button class="st-seta" type="button" data-passo="1" aria-label="Passar um">${passo}</button><button class="st-viz" type="button" data-vira="1" hidden></button></dialog>`;

export const ficha = `<dialog class="folha folha--item" id="ficha" aria-labelledby="f-nome">
<div class="ficha-topo"><button class="fav" type="button" id="f-fav" data-fav="" aria-pressed="false">${icone.coracao}</button><button class="ficha-manda" type="button" id="f-manda" aria-label="Mandar para alguém">${icone.manda}</button><button class="fecha" type="button" data-fecha aria-label="Fechar">${icone.fecha}</button></div>
<div class="ficha" id="ficha-corpo"></div>
<div class="ficha-barra"><button class="ficha-ja" type="button" id="f-ja" data-abre="comanda" hidden></button><div class="ficha-q"><button type="button" data-q="-1" aria-label="Menos um">${icone.menos}</button><b id="f-q" aria-live="polite">1</b><button type="button" data-q="1" aria-label="Mais um">${icone.mais}</button></div><button class="botao ficha-poe" type="button" id="f-poe"></button></div>
</dialog>`;
export { linhasNome };
