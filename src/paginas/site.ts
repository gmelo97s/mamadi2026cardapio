import { casa, links } from "../dados/casa.ts";
import { categorias } from "../dados/cardapio.ts";
import { arcos, defsLogo, disco, estrelas, logo, mascote } from "../marca/logo.ts";
import { raios, volta } from "../marca/pincel.ts";
import { abertura } from "./abertura.ts";
import { ficha, item, parte, stories } from "./partes.ts";
import { barra, busca, cartaz, comanda, favoritos, grupo, icone, menu, precoCurto, topo } from "./pecas.ts";

/*
 * O site é uma rolagem só: a Mamadi na porta, COMER, BEBER, a casa, a avaliação e o caminho até lá.
 * O mesmo corpo sai em / e em /cardapio; o segundo endereço só começa mais embaixo, em COMER.
 */

const burger = item("burger-original"), caipirinha = item("caipirinha-limao"), diva = item("bad-romance");
const camadas = [["pao", 577, 392], ["carne", 580, 336], ["base", 567, 354]] as const;
const copos = (classe: string) => `<img class="hf-copos ${classe}" src="/casa/copos-800.webp" srcset="/casa/copos-800.webp 800w, /casa/copos-1200.webp 1200w" sizes="(min-width:900px) 72svh, 112vw" width="1200" height="748" alt="" aria-hidden="true">`;
const letreiro = (p: string, n: number) => `<div class="letreiro" aria-hidden="true">${Array.from({ length: n }, () => `<p><span>${`${p} `.repeat(6)}</span></p>`).join("")}</div>`;

/*
 * Primeira e segunda dobra são uma cena só (js/comer.ts). A foto da Mamadi fecha em círculo até virar o medalhão do logo,
 * a moeda gira e do outro lado está o burger. Os anéis abrem de novo e ele se desmonta na frente da pessoa.
 */
const comer = `<section class="ato ato--comer" id="inicio" aria-label="Mamadi Food">
<div class="ato-tela" id="palco-comer">
<div class="campo" aria-hidden="true"><i></i></div>
${letreiro("Comer", 7)}
<div class="moeda" id="moeda"><div class="moeda-gira" id="moeda-gira">
<svg class="medalha" id="medalha" viewBox="-11 -71 1044 1044" aria-hidden="true" focusable="false"><circle cx="511" cy="451" r="521" fill="#0b0604"/><circle cx="511" cy="451" r="430.5" fill="none" stroke="#f19a49" stroke-width="17.5"/><g fill="none" stroke="#f2964a" stroke-width="8">${arcos}</g><g fill="#f3f3f3">${estrelas}</g></svg>
<div class="moeda-verso" id="moeda-verso" aria-hidden="true"><svg viewBox="149 90 722 722" focusable="false">${disco}</svg></div>
<div class="hero" id="hero"><div class="hero-cena" id="hero-cena"><div class="hero-fundo" aria-hidden="true"></div>
<div class="hero-foto"><img class="hf-rua" src="/casa/mamadi-800.webp" srcset="/casa/mamadi-800.webp 800w, /casa/mamadi-1200.webp 1200w" sizes="(min-width:900px) 72svh, 112vw" width="1200" height="1869" alt="A Mamadi, de touca e dólmã pretos, na calçada do bar, estendendo dois copos de caipirinha para você" fetchpriority="high">
<div class="hero-sombra" aria-hidden="true"></div><img class="hf-rua hero-noite" src="/casa/mamadi-noite.webp" width="1200" height="1869" alt="" aria-hidden="true">
<div class="hero-tit">${cartaz("h1", ["Tá na", "<em>mão.</em>"], { risco: 0, leitor: "Mamadi Food: boteco, burger e drinks na Praça Roosevelt, em São Paulo. Tá na mão." })}</div>${copos("hf-copos--dentro")}</div></div></div>
</div></div>
<div class="hero-foto hero-foto--fora" aria-hidden="true">${copos("copo-e")}${copos("copo-d")}</div>
<div class="monta" id="monta"><div class="monta-tit">${cartaz("h2", ["Mamadi", "<em>Original.</em>"], { risco: false, classe: "ja" })}</div>
<a class="pilha" id="pilha" href="#${burger.id}" data-item="${burger.id}" aria-label="${burger.nome}: ${burger.desc}"><span class="pilha-dentro">${camadas.map(([n, w, h]) => `<img class="cam cam-${n}" src="/selos/cam-${n}.webp" width="${w}" height="${h}" decoding="async" alt="">`).join("")}
<span class="pilha-nomes" aria-hidden="true"><i style="--k:-2;--c:calc(50*var(--u))">Pão brioche</i><i style="--k:1;--c:calc(82*var(--u))">70 g de carne e cheddar</i><i style="--k:2;--c:calc(100*var(--u))">Maionese da casa</i></span></span></a>
<div class="monta-pe"><span class="edit-preco"><b><i>R$</i>${precoCurto(burger.preco!)}</b>${volta()}</span><a class="botao" href="#${burger.id}" data-item="${burger.id}">Quero esse</a></div></div>
<div class="hero-base"><div class="hero-portas" id="hero-portas"><noscript><a class="botao" href="#comer">Comer</a><a class="botao botao--faixa" href="#beber">Beber</a></noscript></div>
<p class="hero-pe etiqueta">${icone.pino}<span>Praça Roosevelt</span><i>•</i><span id="hero-agora">São Paulo</span></p></div>
</div><span class="ancora" id="comer"></span></section>`;

/*
 * BEBER: a tela enche de drink (js/liquido.ts). A caipirinha salta, a pessoa mergulha e lá no fundo, já no escuro, estão as Divas.
 */
const beber = `<section class="ato ato--beber" id="ato-beber" aria-labelledby="t-beber">
<div class="ato-tela" id="palco-beber"><h2 class="so-leitor" id="t-beber">Beber</h2><canvas class="liquido" id="liquido" aria-hidden="true"></canvas><p class="boia" aria-hidden="true">Beber</p>
<a class="mergulho mergulho--1" href="#${caipirinha.id}" data-item="${caipirinha.id}"><img src="/selos/drinks.webp" width="662" height="754" loading="lazy" decoding="async" alt="${caipirinha.nome}"><span class="mergulho-txt"><b>${caipirinha.nome}</b><span class="edit-preco"><b><i>R$</i>${precoCurto(caipirinha.preco!)}</b></span></span></a>
<a class="mergulho mergulho--2" href="#${diva.id}" data-item="${diva.id}"><span class="mergulho-tit">${cartaz("p", ["Divas", "<em>Pop</em>"], { risco: false, classe: "ja" })}</span><img src="/selos/divas.webp" width="607" height="760" loading="lazy" decoding="async" alt="${diva.nome}, com espuma de gengibre e suspiro"><span class="mergulho-txt"><b>12 drinks</b><span class="edit-preco"><b><i>R$</i>${precoCurto(diva.preco!)}</b></span></span></a>
</div><span class="ancora" id="beber"></span></section>`;

/*
 * A casa: um cartão se divide que nem célula até virar quatro, e cada um abre e fecha com a rolagem (js/roda.ts).
 * A pessoa da foto fica numa camada na frente da moldura. As fotos são da casa; ninguém foi alterado, só recortado do fundo.
 */
const cartoes = [
  { foto: "", alt: "A fachada do Mamadi à noite: guarda-sóis vermelhos, gente nas mesas e o muro pintado", diz: ["A cidade", "<em>é nossa.</em>"] },
  { foto: "sorriso", alt: "Cliente de regata preta sorrindo na noite do Mamadi", diz: ["Quem faz a noite", "<em>são vocês.</em>"] },
  { foto: "amigos", alt: "Dois amigos abraçados no Mamadi", diz: ["Comida, bebida", "<em>e resenha.</em>"] },
  { foto: "rock", alt: "Cliente de boné e jaqueta jeans fazendo sinal de rock com as duas mãos", diz: ["Cola,", "<em>meus Mamores.</em>"] },
];
const rua = (classe: string, alt = "") => `<img class="${classe}" src="/casa/rua.webp" width="1086" height="778" loading="lazy" decoding="async" alt="${alt}">`;
const roda = `<section class="roda" id="casa" aria-labelledby="t-casa"><div class="roda-tela" id="roda-tela"><h2 class="so-leitor" id="t-casa">A casa</h2>
<div class="roda-fala" aria-hidden="true">${["Comida • Bebida • Resenha • ", "Praça Roosevelt • Mamadi • "].map((f) => `<p><span>${f.repeat(3)}</span><span>${f.repeat(3)}</span></p>`).join("")}</div>
<div class="roda-mesa" id="roda-mesa">${cartoes.map((c) => `<figure class="cc${c.foto ? "" : " cc--rua"}"><div class="cc-fundo">${c.foto ? `<img class="cc-base" src="/casa/turma-${c.foto}-fundo.webp" width="480" height="600" loading="lazy" decoding="async" alt="">` : rua("cc-base", c.alt)}${rua("cc-celula")}</div>${c.foto ? `<div class="cc-gente"><img src="/casa/turma-${c.foto}.webp" width="900" height="${c.foto === "sorriso" ? 912 : 1125}" loading="lazy" decoding="async" alt="${c.alt}"></div>` : ""}</figure>`).join("")}</div>
<div class="roda-diz">${cartoes.map((c) => cartaz("p", c.diz, { risco: false, classe: "ja" })).join("")}</div>
<a class="botao roda-insta" href="${links.instagram}" target="_blank" rel="noopener">${icone.insta}@${casa.instagram}</a>
</div></section>`;

const nota = `<section class="nota" id="nota" aria-labelledby="t-nota">
<div class="nota-foto"><img src="/casa/mamadi-bracos.webp" width="692" height="972" loading="lazy" decoding="async" alt="A Mamadi de braços cruzados, esperando a sua opinião"></div>
<div class="nota-corpo">
${cartaz("h2", ["Fala a", "<em>verdade.</em>"], { risco: 0 }).replace("<h2", '<h2 id="t-nota"')}
<div class="nota-estrelas" id="nota-estrelas" role="radiogroup" aria-label="Sua nota, de 1 a 5 estrelas">
${[1, 2, 3, 4, 5].map((n) => `<button type="button" role="radio" aria-checked="false" data-nota="${n}" aria-label="${n} ${n === 1 ? "estrela" : "estrelas"}"><svg viewBox="-22 -22 44 44" aria-hidden="true"><use href="#s-estrela" x="-22" y="-22" width="44" height="44"/></svg></button>`).join("")}
</div>
<div class="nota-passo" id="nota-passo" hidden>
<div class="nota-reacao">${mascote("nota-mascote", "riso")}<p class="nota-fala" id="nota-fala" aria-live="polite"></p></div>
<label class="nota-campo"><span class="so-leitor">Quer contar como foi? Opcional.</span><textarea id="nota-texto" rows="3" maxlength="900" placeholder="Conta como foi. Se quiser."></textarea><button type="button" id="nota-mic" aria-label="Falar em vez de escrever">${icone.mic}</button></label>
<div class="nota-botoes" id="nota-botoes"><a class="botao botao--creme" id="nota-google" href="${links.avaliarGoogle}" target="_blank" rel="noopener">${icone.google}Avaliar no Google</a><a class="botao botao--creme" id="nota-whats" href="${links.whats("Oi, Mamadi!")}" target="_blank" rel="noopener">${icone.whats}Falar no WhatsApp</a></div>
<p class="nota-regra">Os dois caminhos valem para qualquer nota. Você escolhe.</p>
</div>
</div>
</section>`;

const fim = `<footer class="fim" id="fim" aria-labelledby="t-fim">
<div class="fim-tit">${cartaz("h2", ["Avisa quando", "><em>chegar.</em>"], { risco: 0 }).replace("<h2", '<h2 id="t-fim"')}${raios("fim-raios")}</div>
<div class="fim-onde"><p><b>${casa.rua}</b>Em frente à Praça Roosevelt</p><p><b>Comidinhas</b>Quarta a domingo, 12h às 19h</p></div>
<div class="fim-ir"><a class="botao" href="${links.mapa}" target="_blank" rel="noopener">${icone.pino}Me leva</a><a class="botao botao--vazado" href="${links.instagram}" target="_blank" rel="noopener">${icone.insta}Instagram</a></div>
<div class="fim-logo" id="fim-logo">${logo("fim-l", "Mamadi Food")}</div>
<p class="fim-lei">Fotos dos itens ilustrativas. Preços podem mudar sem aviso. Venda e consumo de bebida alcoólica só para maiores de 18 anos. Bebeu, não dirige. Ouviu?</p>
</footer>`;

const partes = (g: "comer" | "beber") => categorias.filter((c) => c.grupo === g).map((c) => parte(c.id)).join("\n");

export const paginaSite = (): string => `<a class="pular" href="#lanches">Ir direto para o cardápio</a>
${defsLogo}${abertura}${topo()}${barra()}
<main id="conteudo">${comer}
${partes("comer")}
${beber}
${partes("beber")}
${roda}${nota}</main>
${fim}${menu()}${busca()}${comanda()}${favoritos()}${grupo()}${stories}${ficha}`;
