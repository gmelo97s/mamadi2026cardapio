import { casa, links } from "../dados/casa.ts";
import { itemPorId, itensDa } from "../dados/cardapio.ts";
import { defsLogo, logo, mascote, selo } from "../marca/logo.ts";
import { T } from "../marca/tracos.ts";
import { coracao, coroa, raios, risco, volta } from "../marca/pincel.ts";
import { barra, busca, cartaz, comanda, doisTons, icone, menu, preco, precoCurto, rodape, topo } from "./pecas.ts";

const item = (id: string) => {
  const i = itemPorId.get(id);
  if (!i) throw new Error(`Item não existe no cardápio: ${id}`);
  return i;
};

/* Abertura: o logo se monta, a Mamadi do desenho vira a Mamadi de verdade e o selo abre a tela. */
const abertura = `<div class="abertura" id="abertura" aria-hidden="true">
<div class="abre-logo" id="abre-tras">${logo("abre")}</div>
<div class="abre-logo abre-frente" id="abre-frente"><svg viewBox="0 0 1020 1080"><g class="af-faixa"><use href="#s-faixa" x="100" y="700" width="880" height="335"/><g fill="#fbf6f0">${T.letras.map((d) => `<path class="af-letra" d="${d}"/>`).join("")}</g></g><g class="af-lanche" fill="#ff8000"><path d="${T.pao}"/><path d="${T.queijo}"/><path d="${T.carne}"/><path d="${T.base}"/></g></svg></div>
</div>`;

const hero = `<section class="hero" id="inicio" aria-label="Mamadi Food">
<div class="hero-cena" id="hero-cena">
<div class="hero-fundo" aria-hidden="true"></div>
<div class="hero-foto">
<img class="hf-rua" src="/casa/mamadi-800.webp" srcset="/casa/mamadi-800.webp 800w, /casa/mamadi-1200.webp 1200w" sizes="(min-width:900px) 72svh, 112vw" width="1200" height="1869" alt="A Mamadi, de touca e dólmã pretos, na calçada do bar, estendendo dois copos de caipirinha para você" fetchpriority="high">
<div class="hero-sombra" aria-hidden="true"></div>
<div class="hero-tit">
${cartaz("h1", ["Tá na", "><em>mão.</em>"], { risco: 0, leitor: "Mamadi Food: boteco, burger e drinks na Praça Roosevelt, em São Paulo. Tá na mão." })}
</div>
<img class="hf-copos" src="/casa/copos-800.webp" srcset="/casa/copos-800.webp 800w, /casa/copos-1200.webp 1200w" sizes="(min-width:900px) 72svh, 112vw" width="1200" height="748" alt="" aria-hidden="true">
</div>
</div>
<div class="hero-base">
<nav class="hero-portas" aria-label="Cardápio"><a class="botao" href="/cardapio#comer">Comer</a><a class="botao botao--creme" href="/cardapio#beber">Beber</a></nav>
<p class="hero-pe etiqueta">${icone.pino}<span>Praça Roosevelt</span><i>•</i><span id="hero-agora">São Paulo</span></p>
</div>
</section>`;

const churrasco = item("churrasco-da-mamadi"), baiao = item("baiao-de-dois");
const comidinhas = `<section class="pregao" id="comidinhas" aria-labelledby="t-comidinhas">
<div class="pregao-tela">
<div class="painel painel--foto">
<img src="/casa/mamadi-fala.webp" width="1200" height="1294" loading="lazy" decoding="async" alt="A Mamadi em frente ao bar, com o muro pintado e as mesas de madeira atrás">
<div class="painel-tit"><p class="etiqueta etiqueta--linha">Comida caseira</p>${cartaz("h2", ["Feito pela", "<em>Mamadi.</em>"], { risco: false }).replace("<h2", '<h2 id="t-comidinhas"')}<p class="painel-pe">De quarta a domingo, 12h às 19h</p></div>
</div>
<a class="painel painel--laranja" href="/cardapio#${churrasco.id}" data-painel>
<div class="painel-tit">${cartaz("h3", ["Fim de semana", "tem churrasco."], { risco: 1 })}</div>
<div class="prato" data-roda><img src="/selos/prato-churrasco.webp" width="900" height="900" loading="lazy" decoding="async" alt="Prato de churrasco com arroz, farofa, vinagrete e feijão"></div>
<div class="bilhete"><p>1 churrasco<br>da Mamadi</p><p class="bilhete-preco">R$ ${precoCurto(churrasco.preco!)}${volta()}</p></div>
<p class="painel-pe">Sábado e domingo • 12h às 19h</p>
</a>
<a class="painel painel--barro" href="/cardapio#${baiao.id}" data-painel>
<div class="painel-tit">${cartaz("h3", ["Domingo", '<span class="tem">tem</span> <em>baião.</em>'], { risco: false })}</div>
<div class="prato" data-roda><img src="/selos/prato-baiao.webp" width="900" height="900" loading="lazy" decoding="async" alt="Baião de dois com queijo coalho, contra-filé e mandioca frita"></div>
<div class="carimbo"><span>Serve 2</span>${risco(2)}<b><small>R$</small>${precoCurto(baiao.preco!)}</b></div>
<p class="painel-pe">Domingo • 12h às 19h</p>
</a>
</div>
</section>`;

const burgers = [item("burger-original"), item("burger-bacon"), item("burger-classico")];
const camadas = [["pao", 577, 392], ["pao-aus", 561, 343], ["cebola", 655, 314], ["bacon", 675, 202], ["carne", 580, 336], ["base", 567, 354], ["base-aus", 558, 319]] as const;
const montagem = `<section class="monta" id="burger" aria-labelledby="t-burger">
<div class="monta-tit">${cartaz("h2", ["Mamadi", `<em id="monta-nome">Original.</em>`], { risco: 1 }).replace("<h2", '<h2 id="t-burger"')}</div>
<div class="pilha" id="pilha" data-burger="original" role="img" aria-label="Hambúrguer montado em camadas"><div class="pilha-dentro">
${camadas.map(([n, w, h]) => `<img class="cam cam-${n}" src="/selos/cam-${n}.webp" width="${w}" height="${h}" loading="lazy" decoding="async" alt="">`).join("")}
<ul class="pilha-nomes" aria-hidden="true"><li style="--k:-2;--c:calc(50*var(--u))" data-so="original bacon">Pão brioche</li><li style="--k:-2;--c:calc(50*var(--u))" data-so="classico">Pão australiano</li><li style="--k:-1;--c:calc(64*var(--u))" data-so="classico">Cebola caramelizada</li><li style="--k:0;--c:calc(77*var(--u))" data-so="bacon classico">Bacon e barbecue</li><li style="--k:1;--c:calc(86*var(--u))">70 g de carne e cheddar</li><li style="--k:2;--c:calc(100*var(--u))">Maionese da casa</li></ul>
</div></div>
<div class="monta-escolha" role="radiogroup" aria-label="Escolha o burger">
${burgers.map((b, n) => `<button type="button" role="radio" aria-checked="${n === 0}" data-burger="${b.id.replace("burger-", "")}" data-id="${b.id}" data-nome="${b.nome.replace("Mamadi ", "")}." data-preco="${precoCurto(b.preco!)}"><span>${b.nome.replace("Mamadi ", "")}</span><b>${precoCurto(b.preco!)}</b></button>`).join("")}
</div>
<a class="botao" id="monta-ir" href="/cardapio#burger-original">Quero esse</a>
</section>`;

const divas = itensDa("divas");
const palco = `<section class="divas" id="divas" aria-labelledby="t-divas">
<div class="divas-tit">${cartaz("h2", ["Diva?", "<em>Aqui tem 12.</em>"], { risco: 2 }).replace("<h2", '<h2 id="t-divas"')}</div>
<ul class="divas-fila" id="divas-fila" tabindex="0" aria-label="Doze drinks Divas Pop, arraste para o lado">
${divas.map((d) => { const [a, b] = doisTons(d.nome); return `<li><a class="diva" href="/cardapio#${d.id}"><img src="/fotos/${d.foto}.webp" width="640" height="800" loading="lazy" decoding="async" alt="${d.nome}: ${d.desc}"><span class="diva-txt"><b>${a}${b ? ` <em>${b}</em>` : ""}</b><i>${d.diva!.artista}</i></span></a></li>`; }).join("")}
</ul>
<p class="divas-preco"><i></i>${preco(2500)}<span>cada</span><i></i></p>
</section>`;

const tamanho = `<section class="ra" id="tamanho" aria-labelledby="t-ra">
${cartaz("h2", ["Olha o", "<em>tamanho!</em>"], { risco: 0 }).replace("<h2", '<h2 id="t-ra"')}
<div class="ra-palco" id="ra-palco" data-modelo="burger"><div class="ra-disco" aria-hidden="true"></div><div class="ra-tela" id="ra-tela"></div></div>
<div class="ra-escolha" id="ra-escolha" role="group" aria-label="Modelos em 3D"></div>
<button class="botao" type="button" id="ra-ver" data-ra="burger">${icone.cubo}Ver na minha mesa</button>
<p class="ra-nota">Aponte o celular para a mesa. Tamanho aproximado do real.</p>
</section>`;

const voz = `<section class="voz" id="voz" aria-labelledby="t-voz">
<button class="voz-rosto" type="button" data-abre="busca" data-voz aria-label="Falar com a Mamadi"><span class="ondas" aria-hidden="true"><i></i><i></i><i></i></span>${mascote("voz-mascote", "sorriso")}<b>${icone.mic}</b></button>
${cartaz("h2", ["Fala com", "a <em>Mamadi.</em>"], { risco: 1 }).replace("<h2", '<h2 id="t-voz"')}
<ul class="voz-frases">${["tô com fome e tenho 30 reais", "drink da Beyoncé", "algo sem carne", "pra dividir em quatro", "docinho e gelado"].map((f) => `<li><button type="button" data-abre="busca" data-diz="${f}">“${f}”</button></li>`).join("")}</ul>
</section>`;

const lugar = `<section class="casa" id="casa" aria-labelledby="t-casa">
<figure class="alma"><div class="alma-selo cat-cab">${selo({ foto: "/casa/mamadi-selo.webp", nome: "Mamadi", giro: ["Comida de mãe", "Drink de diva"], classe: "cat-selo", largura: 1020, altura: 813, alt: "A Mamadi dentro do selo do logo, no lugar do desenho" })}${coroa("alma-coroa")}</div>
<figcaption>${cartaz("p", ["A alma do", "<em>Mamadi.</em>"], { risco: 2 })}</figcaption></figure>
<figure class="rua"><img src="/casa/fachada.webp" width="1600" height="798" loading="lazy" decoding="async" alt="A calçada do Mamadi Food à noite, cheia, com o muro pintado">
<figcaption>${cartaz("h2", ["Boteco, burger", "><em>e boa companhia.</em>"], { risco: 1 }).replace("<h2", '<h2 id="t-casa"')}</figcaption></figure>
<ul class="casa-dados">
<li><span class="etiqueta">Onde</span><p>${casa.rua}<br>Em frente à Praça Roosevelt</p></li>
<li><span class="etiqueta">Comidinhas</span><p>Quarta a domingo<br>12h às 19h</p></li>
<li><span class="etiqueta">Todo mundo cabe</span><p>Diversidade é da casa ${coracao("casa-coracao")}</p></li>
</ul>
<div class="casa-acoes"><a class="botao" href="${links.ifood}" target="_blank" rel="noopener">${icone.moto}Pedir no iFood</a><a class="botao botao--vazado" href="${links.instagram}" target="_blank" rel="noopener">${icone.insta}@${casa.instagram}</a></div>
</section>`;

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

const fim = `<section class="fim" id="fim" aria-labelledby="t-fim">
<div class="fim-tit">${cartaz("h2", ["Avisa quando", "><em>chegar.</em>"], { risco: 0 }).replace("<h2", '<h2 id="t-fim"')}${raios("fim-raios")}</div>
<a class="botao" href="${links.mapa}" target="_blank" rel="noopener">${icone.pino}Me leva</a>
<div class="fim-logo" id="fim-logo">${logo("fim-l", "Mamadi Food")}</div>
</section>`;

export const paginaInicio = () => `<nav aria-label="Atalho"><a class="pular" href="/cardapio">Ir direto para o cardápio</a></nav>
${defsLogo}${abertura}${topo(true)}
<main id="conteudo">${hero}${comidinhas}${montagem}${palco}${tamanho}${voz}${lugar}${nota}${fim}</main>
${rodape()}${barra("inicio")}${menu()}${busca()}${comanda()}`;
