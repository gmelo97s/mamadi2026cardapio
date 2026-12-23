import { categorias } from "../dados/cardapio.ts";
import { links } from "../dados/casa.ts";
import { etiquetasDe, nomeEm, type Etiqueta } from "../dados/etiquetas.ts";
import type { Item } from "../dados/tipos.ts";
import { larguraCartaz } from "../marca/letras.ts";
import { hamburguer, logo, mascote, rosto } from "../marca/logo.ts";
import { coracao, risco, volta } from "../marca/pincel.ts";

/* Peças do site inteiro: topo com as bolinhas, barra de baixo, menu, busca por voz, comanda, favoritos, etiquetas, preço e título. */

export const reais = (c: number) => (c / 100).toFixed(2).replace(".", ",");
/** R$ 25 ou R$ 29,90: sem centavos quando é redondo. */
export const precoCurto = (c: number) => (c % 100 ? reais(c) : String(c / 100));
/** Tem tamanho ou sabor: não dá para adicionar na comanda com um toque só. */
export const precisaEscolher = (i: Item) => !!i.variantes || !!i.opcoes?.length;
export const preco = (c: number, classe = "") => `<span class="preco ${classe}"><small>R$</small>${precoCurto(c)}</span>`;
export const precoDe = (i: Item, classe = "") =>
  i.variantes ? `<span class="preco-de"><span class="etq">a partir de</span>${preco(Math.min(...i.variantes.map((v) => v.preco)), classe)}</span>` : preco(i.preco ?? 0, classe);

/** Quebra um nome em duas partes, creme e laranja, como nos cartazes do feed. */
export function doisTons(nome: string): [string, string] {
  const p = nome.split(" ");
  if (p.length === 1) return [nome, ""];
  let melhor = 1, dif = Infinity;
  for (let i = 1; i < p.length; i++) {
    const a = p.slice(0, i).join(" ").length, b = p.slice(i).join(" ").length;
    const curta = (p[i - 1] ?? "").length <= 2 ? 3 : 0; // não termina a linha em "de", "do", "e"
    const d = Math.abs(a - b) + curta;
    if (d < dif) { dif = d; melhor = i; }
  }
  return [p.slice(0, melhor).join(" "), p.slice(melhor).join(" ")];
}

/** Quebra um nome comprido em duas ou três linhas parecidas; a última sai em laranja. */
export function linhasNome(nome: string): string[] {
  const p = nome.replace(/ (\d)$/, "\u00a0$1").split(" "); // "Dupla 1": o número não fica sozinho na linha
  if (p.length === 1) return [`<em>${nome}</em>`];
  let melhor = [nome], nota = Infinity;
  const tenta = (l: string[]) => {
    const solta = l.slice(0, -1).filter((x) => /(^| )(\d+|de|da|do|e|o|a|ou|com|em)$/i.test(x)).length;
    const n = Math.max(...l.map(larguraCartaz)) * (1 + l.length * 0.16) + solta * 2.6;
    if (n < nota) { nota = n; melhor = l; }
  };
  for (let i = 1; i < p.length; i++) {
    tenta([p.slice(0, i).join(" "), p.slice(i).join(" ")]);
    for (let j = i + 1; j < p.length; j++) tenta([p.slice(0, i).join(" "), p.slice(i, j).join(" "), p.slice(j).join(" ")]);
  }
  return melhor.map((l, i) => (i === melhor.length - 1 ? `<em>${l}</em>` : l));
}

/** Título de cartaz. Cada linha pode ter <em> para sair em laranja. O corpo da letra se ajusta para a linha mais larga caber. */
export function cartaz(tag: "h1" | "h2" | "h3" | "p", linhas: string[], o: { classe?: string; risco?: number | false; leitor?: string } = {}) {
  const txt = linhas.map((l) => (l.startsWith(">") ? `<span class="l recuo"><span class="p">${l.slice(1)}</span></span>` : `<span class="l"><span class="p">${l}</span></span>`)).join(" ");
  const u = Math.max(...linhas.map((l) => (l.startsWith(">") ? 0.28 + larguraCartaz(l.slice(1)) : larguraCartaz(l))));
  return `<${tag} class="cartaz ${o.classe ?? ""}" style="--u:${(u * 1.012).toFixed(2)}">${o.leitor ? `<span class="so-leitor">${o.leitor}</span><span aria-hidden="true">${txt}</span>` : txt}${o.risco === false ? "" : risco(o.risco ?? 0)}</${tag}>`;
}

export const icone = {
  mic: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="8.5" y="2.5" width="7" height="12" rx="3.5" fill="currentColor"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v3"/></svg>`,
  pino: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.8c-4.4 0-8 3.5-8 7.9 0 5.7 8 12.6 8 12.6s8-6.9 8-12.6c0-4.4-3.6-7.9-8-7.9Zm0 11a3.2 3.2 0 1 1 0-6.4 3.2 3.2 0 0 1 0 6.4Z"/></svg>`,
  mais: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  menos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>`,
  fecha: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>`,
  volta: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5 7.5 12l7 7"/></svg>`,
  cubo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7ZM3.5 7l8.5 4.6L20.5 7M12 11.6v9.9"/></svg>`,
  manda: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M7.5 7 12 2.8 16.5 7M5 12v8.2h14V12"/></svg>`,
  coracao: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.4C8.6 18 3 13.9 3 8.9a4.9 4.9 0 0 1 9-2.7 4.9 4.9 0 0 1 9 2.7c0 5-5.6 9.1-9 11.5Z"/></svg>`,
  sobe: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5.5 15 6.5-6.5 6.5 6.5"/></svg>`,
  certo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 12.8 5 5L19.5 7"/></svg>`,
  ajuda: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.2"/><path d="M9.3 9.4a2.8 2.8 0 1 1 4 2.6c-.9.4-1.3 1-1.3 1.9M12 17v.1"/></svg>`,
  lixo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6.5h16M9.5 6V3.5h5V6M6 6.5l1 14h10l1-14M10 10.5v6M14 10.5v6"/></svg>`,
  lista: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 2.8h14v18l-2.4-1.6-2.3 1.6-2.3-1.6-2.3 1.6-2.3-1.6L5 20.8ZM8.5 8h7M8.5 12h7"/></svg>`,
  whats: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2Zm0 18.2c-1.6 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-3-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.6-6.1c-.3-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-1.5-.7-2.4-1.3-3.4-3-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.5L9.5 7.9c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.2.3-.9.9-.9 2.2s.9 2.5 1.1 2.7c.1.2 1.9 2.9 4.6 4 1.7.7 2.3.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>`,
  google: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-7.9Z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.7c-1 .7-2.3 1-3.8 1-2.9 0-5.3-1.9-6.2-4.5H2.2v2.8A11 11 0 0 0 12 23Z"/><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.2a11 11 0 0 0 0 9.8l3.6-2.8Z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.6l3.2-3.1A11 11 0 0 0 2.2 7.1l3.6 2.8C6.7 7.3 9.1 5.4 12 5.4Z"/></svg>`,
  insta: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.2"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor" stroke="none"/></svg>`,
lupa: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.8"/><path d="m15.8 15.8 5 5"/></svg>`,
  vai: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h15M12.5 5.5 19 12l-6.5 6.5"/></svg>`,
  mais1: `<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.2 2.2 3.8 3.8-3.8 3.8"/></svg>`,
  copo: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 7.5h14l-1.7 12.6a1.6 1.6 0 0 1-1.6 1.4H8.3a1.6 1.6 0 0 1-1.6-1.4ZM5.8 12.5h12.4M12.5 7.5 14.5 2h3.5"/></svg>`,
  estrela: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 1.8 3 6.7 7.2.8-5.4 4.9 1.5 7.2L12 17.7l-6.3 3.7 1.5-7.2L1.8 9.3 9 8.5Z"/></svg>`,
};

/** Coração que guarda o item. Mora do lado do link do item, nunca dentro dele. */
export const fav = (i: Pick<Item, "id" | "nome">, guardado = false, classe = "") => `<button class="fav ${classe}" type="button" data-fav="${i.id}" aria-pressed="${guardado}" aria-label="Guardar nos favoritos: ${i.nome}">${icone.coracao}</button>`;
/** Coração do menu de cima: abre os favoritos e diz quantos são. */
export const verFavoritos = (classe = "") => `<button class="ver-fav ${classe}" type="button" data-abre="favoritos" aria-haspopup="dialog" aria-label="Seus favoritos">${icone.coracao}<b data-fav-n></b></button>`;

/** Etiqueta clicável: abre a folha com todo mundo que tem a ver com o item. */
export const etiqueta = (e: Etiqueta, i: Item) => `<button class="marca marca--${e.id}" type="button" data-etiqueta="${e.id}" aria-label="${nomeEm(e, i)}: ver todos">${nomeEm(e, i)}${icone.mais1}</button>`;
/** As etiquetas do item, da que mais ajuda a escolher para a que menos ajuda. */
export const etiquetas = (i: Item, ate = 1) => etiquetasDe(i).slice(0, ate).map((e) => etiqueta(e, i)).join("");

/* Bolinhas: cada parte do cardápio, com cara de story. Ficam presas no topo em Comer e em Beber; a da parte em que a pessoa está acende e enche conforme ela rola. */
const bolas = (grupo: "comer" | "beber", nome: string) => `<nav class="bolas" data-bolas="${grupo}" aria-label="${nome}"><ul>${categorias.filter((c) => c.grupo === grupo).map((c, n) => `<li style="--n:${n}"><button class="dq" type="button" data-story="${c.id}" aria-label="${c.nome}: ver as fotos"><span class="dq-anel"><span class="dq-disco"><img src="/selos/p/${c.id}.webp" width="132" height="132" alt=""></span></span><b>${c.curto}</b></button></li>`).join("")}</ul></nav>`;

/** Símbolo do menu: dois traços que viram um X. */
const tracos = `<span class="tracos" aria-hidden="true"><i></i><i></i></span>`;
export const topo = () => `<header class="topo" id="topo">
<button class="menu-botao" type="button" id="abre-menu" data-abre="menu" aria-haspopup="dialog" aria-controls="menu" aria-label="Abrir menu">${tracos}<span class="menu-nome">Menu</span></button>
<div class="topo-meio"><a class="topo-marca" href="/" aria-label="Mamadi Food, início">${logo("logo-mini", "")}</a>${bolas("comer", "Comidas")}${bolas("beber", "Bebidas")}</div>
${verFavoritos()}
</header>`;

export const menu = () => `<dialog class="folha folha--menu" id="menu" aria-label="Menu">
<div class="menu-topo"><button class="menu-botao" type="button" data-fecha aria-label="Fechar menu">${tracos}</button></div>
<nav class="teclas">
<a class="tecla tecla--foto" href="#comer" data-ir="comer"><span>Comer</span><img src="/selos/lanches.webp" width="665" height="629" loading="lazy" decoding="async" alt=""></a>
<a class="tecla tecla--foto tecla--beber" href="#beber" data-ir="beber"><span>Beber</span><img src="/selos/drinks.webp" width="640" height="700" loading="lazy" decoding="async" alt=""></a>
<button class="tecla" type="button" data-abre="busca"><span>Pesquisar</span><i>${icone.lupa}</i></button>
<a class="tecla" href="#casa"><span>A casa</span><i>${icone.vai}</i></a>
<a class="tecla" href="#nota"><span>Avaliar</span><i>${icone.estrela}</i></a>
</nav>
<div class="menu-atalhos"><button type="button" data-abre="favoritos">${icone.coracao}<span>Favoritos</span><b data-fav-n></b></button><button type="button" data-abre="comanda">${icone.lista}<span>Comanda</span><b data-comanda-n></b></button><button type="button" data-guia>${icone.ajuda}<span>Como usar</span></button></div>
<div class="menu-pe"><a class="botao" href="${links.instagram}" target="_blank" rel="noopener">${icone.insta}Instagram</a><a class="botao" href="${links.mapa}" target="_blank" rel="noopener">${icone.pino}Como chegar</a></div>
</dialog>`;

/**
 * Doca: Comer, a Mamadi que escuta e Beber. Na primeira tela são os dois botões grandes; quando a pessoa rola, os mesmos botões
 * se juntam, a Mamadi nasce do meio e eles viram a barra (js/doca.ts). De trás dela sai a tira de papel com o resumo da comanda.
 */
export const barra = () => `<div class="doca" id="doca">
<button class="tira" type="button" id="tira" data-abre="comanda" tabindex="-1"><span class="tira-a"><small id="tira-n"></small><b id="tira-t"></b></span><span class="tira-b">${icone.sobe}Ver comanda</span></button>
<nav class="barra" id="barra" aria-label="Cardápio">
<svg class="barra-forma" aria-hidden="true" focusable="false"><defs><linearGradient id="g-doca" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="0"><stop offset="0"/><stop offset=".42"/><stop offset=".58"/><stop offset="1"/></linearGradient></defs><path id="df-barra"/><path id="df-luz" fill="url(#g-doca)"/></svg>
<a class="barra-ir" href="#comer" data-ir="comer"><span class="barra-txt"><svg viewBox="430 895 222 185" fill="currentColor" aria-hidden="true">${hamburguer}</svg><b>Comer</b></span></a>
<button class="barra-voz" type="button" data-abre="busca" data-voz aria-label="Falar o que você quer">${mascote("", "sorriso")}<i>${icone.mic}</i></button>
<a class="barra-ir" href="#beber" data-ir="beber"><span class="barra-txt">${icone.copo}<b>Beber</b></span></a>
</nav></div>`;

export const busca = () => `<dialog class="folha folha--busca" id="busca" aria-label="Fala com a Mamadi" data-modo="grande" data-estado="pronta">
<form class="busca-campo" id="busca-form" role="search"><button class="fecha" type="button" data-fecha aria-label="Fechar">${icone.fecha}</button><input id="busca-q" name="q" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="ou escreve aqui" aria-label="O que você quer?"></form>
<div class="busca-palco"><div class="busca-rosto" id="busca-rosto"><span class="ondas" aria-hidden="true"><i></i><i></i><i></i></span>${mascote("", "sorriso")}</div>
<div class="busca-texto"><div class="busca-fala" id="busca-fala" aria-live="polite">${cartaz("p", ["Fala,", "<em>meus Mamores.</em>"], { risco: false, classe: "ja" })}</div>
<div class="busca-dica" id="busca-dica" hidden></div><p class="busca-dito" id="busca-dito" aria-hidden="true"></p></div>
<div class="busca-previa" id="busca-previa" aria-hidden="true"></div></div>
<ul class="busca-res" id="busca-res" aria-live="polite"></ul>
<div class="busca-doca"><button type="button" class="busca-mic" id="busca-mic" aria-label="Falar">${icone.mic}<i aria-hidden="true"></i></button></div>
</dialog>`;

export const comanda = () => `<dialog class="folha folha--comanda" id="comanda" aria-label="Sua comanda">
<div class="nota-papel">
<button class="fecha" type="button" data-fecha aria-label="Fechar">${icone.fecha}</button>
<div class="np-topo"><p class="np-tit">Sua comanda</p><p class="np-sub" id="np-sub" aria-live="polite"></p></div>
<ul class="np-itens" id="np-itens"></ul>
<div class="np-conta" id="np-conta"><div class="np-total"><span>Total</span><b id="np-total">R$ 0</b>${volta()}</div>
<div class="np-racha"><span>Racha em</span><button type="button" data-racha="-1" aria-label="Menos uma pessoa">${icone.menos}</button><b id="np-n">1</b><button type="button" data-racha="1" aria-label="Mais uma pessoa">${icone.mais}</button><span id="np-cada"></span></div></div>
<div class="np-vazia" id="np-vazia" hidden>${rosto("np-rosto", "sorriso")}<p>Tá vazia, meus Mamores!</p><ol><li>Toca num item do cardápio.</li><li>Toca em Adicionar.</li><li>Aqui aparece tudo, com o total.</li></ol></div>
<p class="np-aviso" id="np-aviso">Ainda não é pedido. Mostra essa tela pra equipe, na mesa ou no balcão.</p>
</div>
<div class="np-acoes" id="np-acoes"><button class="botao" type="button" id="np-mostra">Mostrar pra equipe</button><button class="np-mini" type="button" id="np-manda">${icone.manda}<span>Mandar</span></button><button class="np-mini" type="button" id="np-limpa">${icone.lixo}<span>Limpar</span></button></div>
<div class="np-acoes np-acoes--vazia" id="np-acoes-vazia" hidden><button class="botao" type="button" id="np-bora">Ver o cardápio</button><button class="botao botao--vazado" type="button" id="np-desfaz" hidden>Desfazer</button></div>
</dialog>`;

/** Favoritos: o que a pessoa guardou no coração, para ver depois. */
export const favoritos = () => `<dialog class="folha folha--fav" id="favoritos" aria-label="Seus favoritos">
<button class="fecha" type="button" data-fecha aria-label="Fechar">${icone.fecha}</button>
<div class="fv-topo">${cartaz("p", ["Seus", "<em>favoritos.</em>"], { risco: false, classe: "ja" })}</div>
<ul class="fv-lista" id="fv-lista"></ul>
<div class="fv-vazia" id="fv-vazia" hidden>${coracao("fv-desenho")}<p>Nada guardado ainda.</p><p>Toca no ${icone.coracao} de um item e ele fica aqui pra você ver depois.</p><button class="botao" type="button" id="fv-bora">Escolher agora</button></div>
<div class="fv-pe" id="fv-pe" hidden><button class="fv-conta" type="button" data-abre="comanda"><span><small id="fv-n"></small><b id="fv-t"></b></span><span>Ver comanda</span></button></div>
</dialog>`;

/** Folha das etiquetas: todo mundo que tem a ver, e as outras etiquetas para continuar passeando. */
export const grupo = () => `<dialog class="folha folha--grupo" id="grupo" aria-labelledby="gr-nome">
<button class="fecha" type="button" data-fecha aria-label="Fechar">${icone.fecha}</button>
<div class="gr-topo" id="gr-nome" aria-live="polite"></div>
<div class="gr-outras" id="gr-outras"></div>
<ul class="busca-res gr-lista" id="gr-lista"></ul>
</dialog>`;
