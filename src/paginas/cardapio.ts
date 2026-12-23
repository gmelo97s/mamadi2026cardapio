import { links } from "../dados/casa.ts";
import { categorias, itensDa } from "../dados/cardapio.ts";
import type { CatId, Categoria, Item, Marca } from "../dados/tipos.ts";
import { defsLogo, rosto, selo } from "../marca/logo.ts";
import { seta } from "../marca/pincel.ts";
import { abertura } from "./abertura.ts";
import { barra, busca, cartaz, comanda, doisTons, fav, favoritos, icone, linhasNome, menu, precoDe, rodape, topo, verFavoritos } from "./pecas.ts";

/* Itens que ganham foto grande em cada parte do cardápio. Os outros saem em linha, com foto menor. */
const cartazes = new Set(["burger-original", "burger-classico", "churrasco-da-mamadi", "baiao-de-dois", "batata-mamadi", "batata-louca", "tabua-mista", "caipirinha-viva-o-nordeste", "copao-vodka", "copao-gin"]);

/* Palavras que giram no anel de cada selo. */
const giro: Record<CatId, string[]> = {
  lanches: ["Burger", "Calabresa", "Pernil", "Carne louca"],
  pratos: ["Churrasco", "Baião", "Executivo", "Berinjela"],
  porcoes: ["Batata", "Pastel", "Coxinha", "Mandioca"],
  tabuas: ["Espetinho", "Contra-filé", "Calabresa"],
  divas: ["Gaga", "Madonna", "Beyoncé", "Pabllo", "Rihanna"],
  drinks: ["Caipirinha", "Mojito", "Caipilula", "Cuba"],
  copao: ["Vodka", "Gin", "Chevette", "Sorrah"],
  cervejas: ["Litrão", "Long neck", "Latinha", "600 ml"],
  doses: ["Jambu", "Cachaça", "Tequila", "Canelinha"],
  prontos: ["Vinho", "Beats", "Xeque Mate", "Vibes"],
  "sem-alcool": ["Suco", "Soda", "Água", "Refri"],
};

const selos: Partial<Record<Marca, string>> = { "da-casa": "Da casa", novo: "Novo", promo: "Promo", vegano: "Vegano", fds: "Sáb e dom", domingo: "Só domingo", serve2: "Serve 2" };
export const etiquetas = (i: Item) => (i.marcas ?? []).flatMap((m) => (selos[m] ? [`<i class="marca marca--${m}">${selos[m]}</i>`] : [])).join("");
const alt = (i: Item) => (i.desc ? `${i.nome}: ${i.desc}` : i.nome).replace(/"/g, "&quot;");

/* Na foto com a Mamadi o rosto fica em cima: o nome vai para baixo. */
const poster = (i: Item) => `<li class="poster${i.id === "caipirinha-viva-o-nordeste" ? " poster--baixo" : ""}" id="i-${i.id}"><a href="#${i.id}" data-item="${i.id}">
<img src="/fotos/${i.foto}.webp" width="832" height="1040" loading="lazy" decoding="async" alt="${alt(i)}">
<div class="poster-txt">${cartaz("h3", i.id === "caipirinha-viva-o-nordeste" ? ["Caipirinha", "<em>viva o Nordeste</em>"] : linhasNome(i.nome), { risco: false })}<p class="poster-pe">${precoDe(i)}${etiquetas(i)}</p></div></a>${fav(i, false, "fav--foto")}</li>`;

const linha = (i: Item) => `<li class="linha" id="i-${i.id}"><a href="#${i.id}" data-item="${i.id}">
<div class="linha-txt"><h3>${i.nome}</h3>${i.desc ? `<p>${i.desc}</p>` : i.un ? `<p>${i.un}</p>` : ""}<div class="linha-pe">${precoDe(i)}${etiquetas(i)}</div></div>
<img src="/fotos/p/${i.foto}.webp" width="264" height="330" loading="lazy" decoding="async" alt=""></a>${fav(i, false, "fav--foto")}</li>`;

const diva = (i: Item) => { const [a, b] = doisTons(i.nome); return `<li class="dv" id="i-${i.id}"><a href="#${i.id}" data-item="${i.id}"><img src="/fotos/${i.foto}.webp" width="704" height="880" loading="lazy" decoding="async" alt="${alt(i)}"><div class="dv-txt"><h3>${a}${b ? ` <em>${b}</em>` : ""}</h3><p>${i.diva!.artista}</p></div></a>${fav(i, false, "fav--foto")}</li>`; };

const nomeLista = (i: Item) => `<li class="tipo" id="i-${i.id}"><a href="#${i.id}" data-item="${i.id}" data-foto="${i.foto}"><h3>${i.nome.replace(/^Litrão (?!Original$)/, "")}</h3><span class="tipo-pe">${i.un ? `<i>${i.un}</i>` : ""}${etiquetas(i)}</span>${precoDe(i)}</a>${fav(i)}</li>`;

function corpo(c: Categoria): string {
  const l = itensDa(c.id);
  if (c.id === "divas") return `<ul class="dvs">${l.map(diva).join("")}</ul>`;
  if (c.lista) return `<div class="tipos"><div class="tipos-foto" aria-hidden="true"><img src="/fotos/${l[0]!.foto}.webp" width="704" height="880" loading="lazy" decoding="async" alt=""></div><ul>${l.map(nomeLista).join("")}</ul></div>`;
  const extras = l.filter((i) => /^(extra-|maionese)/.test(i.id));
  const resto = l.filter((i) => !extras.includes(i));
  return `<ul class="itens">${resto.map((i) => (cartazes.has(i.id) ? poster(i) : linha(i))).join("")}</ul>${extras.length ? `<div class="extras"><p class="etiqueta">Bota mais</p><ul>${extras.map((i) => `<li id="i-${i.id}"><a href="#${i.id}" data-item="${i.id}"><span>${i.nome}</span>${precoDe(i)}</a>${fav(i)}</li>`).join("")}</ul></div>` : ""}`;
}

const categoria = (c: Categoria) => `<section class="cat${c.lista ? " cat--lista" : ""}" id="${c.id}" data-cat="${c.id}" data-grupo="${c.grupo}" aria-labelledby="t-${c.id}">
<header class="cat-cab">${selo({ foto: `/selos/${c.id}.webp`, nome: c.curto, giro: giro[c.id], classe: "cat-selo", largura: 640, altura: 640 })}
<div class="cat-frase"><h2 class="so-leitor" id="t-${c.id}">${c.nome}</h2>${cartaz("p", [c.frase[0], `<em>${c.frase[1]}</em>`], { risco: false })}${c.id === "divas" ? `<p class="cat-preco">R$ 25 cada</p>` : ""}</div></header>
<div class="cat-corpo">${corpo(c)}</div>
</section>`;

/* Destaques: cada parte do cardápio abre em stories. */
const destaques = `<nav class="destaques" aria-label="Fotos de cada parte do cardápio"><p class="dq-dica" aria-hidden="true">Toca na bolinha e vê as fotos ${seta("dq-seta")}</p><ul class="dq-rola" id="destaques">
${categorias.map((c) => `<li><button class="dq" type="button" data-story="${c.id}" aria-label="Ver as fotos: ${c.nome}"><span class="dq-anel"><span class="dq-disco"><img src="/selos/p/${c.id}.webp" width="132" height="132" alt=""></span></span><b>${c.curto}</b></button></li>`).join("")}
</ul></nav>`;

/* Abas: acompanham a rolagem e levam a cada parte. */
const abas = `<nav class="abas" id="abas" aria-label="Partes do cardápio"><div class="abas-rola" id="abas-rola">${categorias.map((c) => `<a href="#${c.id}" data-vai="${c.id}">${c.curto}</a>`).join("")}</div>${verFavoritos("ver-fav--abas")}</nav>`;

const passo = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>`;
const stories = `<dialog class="stories" id="stories" aria-label="Fotos do cardápio"><p class="so-leitor" id="st-aviso" aria-live="polite"></p>
<button class="st-viz st-viz--antes" type="button" data-vira="-1" hidden></button><button class="st-seta st-seta--antes" type="button" data-passo="-1" aria-label="Voltar um">${passo}</button>
<svg class="defs" width="0" height="0" aria-hidden="true"><path id="st-arco" d="M70 17a53 53 0 1 1-.1 0"/></svg><div class="st-palco"></div>
<button class="st-seta" type="button" data-passo="1" aria-label="Passar um">${passo}</button><button class="st-viz" type="button" data-vira="1" hidden></button></dialog>`;

const ficha = `<dialog class="folha folha--item" id="ficha" aria-labelledby="f-nome">
<div class="ficha-topo"><button class="fav" type="button" id="f-fav" data-fav="" aria-pressed="false">${icone.coracao}</button><button class="ficha-manda" type="button" id="f-manda" aria-label="Mandar para alguém">${icone.manda}</button><button class="fecha" type="button" data-fecha aria-label="Fechar">${icone.fecha}</button></div>
<div class="ficha" id="ficha-corpo"></div>
<div class="ficha-barra"><button class="ficha-ja" type="button" id="f-ja" data-abre="comanda" hidden></button><div class="ficha-q"><button type="button" data-q="-1" aria-label="Menos um">${icone.menos}</button><b id="f-q" aria-live="polite">1</b><button type="button" data-q="1" aria-label="Mais um">${icone.mais}</button></div><button class="botao ficha-poe" type="button" id="f-poe"></button></div>
</dialog>`;

const comer = categorias.filter((c) => c.grupo === "comer"), beber = categorias.filter((c) => c.grupo === "beber");

export const paginaCardapio = () => `<a class="pular" href="#lanches">Ir para os itens</a>
${defsLogo}${abertura}${topo(false)}
<main id="conteudo" class="cardapio">
<section class="porta" id="comer"><h1 class="so-leitor">Cardápio do Mamadi Food: comidas e bebidas com preços</h1>
${cartaz("p", ["Vai comer", "><em>o quê?</em>"], { risco: 0, classe: "porta-tit" })}
<div class="porta-busca"><button type="button" data-abre="busca" data-escreve>pede que eu acho</button><button type="button" data-abre="busca" data-voz aria-label="Falar com a Mamadi">${icone.mic}</button></div>
<p class="porta-hora etiqueta" id="porta-hora"></p>
<div class="porta-rosto" aria-hidden="true">${rosto("porta-mascote", "riso")}</div></section>
${destaques}
${abas}
${comer.map(categoria).join("\n")}
<section class="virada" aria-hidden="true"><div class="virada-tela">${cartaz("p", ["Agora", "><em>bebe.</em>"], { risco: 1 })}</div></section>
<div class="ancora" id="beber"></div>
${beber.map(categoria).join("\n")}
<section class="saideira">${cartaz("p", ["Comeu?", "Bebeu?", "><em>Fala a verdade.</em>"], { risco: 2 })}<p class="saideira-voz">Volta logo, meus Mamores.</p><a class="botao" href="/#nota">Avaliar</a><a class="botao botao--vazado" href="${links.ifood}" target="_blank" rel="noopener">${icone.moto}Pedir no iFood</a></section>
</main>
${rodape()}${barra("cardapio")}${menu()}${busca()}${comanda()}${favoritos()}${stories}${ficha}`;
