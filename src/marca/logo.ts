import { T } from "./tracos.ts";

/* Peças do logo em SVG. As cores e formas vêm do logo original; os grupos têm classe para animar. */

const g = Math.PI / 180;
const ponto = (cx: number, cy: number, r: number, a: number) => `${(cx + r * Math.cos(a * g)).toFixed(1)} ${(cy + r * Math.sin(a * g)).toFixed(1)}`;
const arco = (cx: number, cy: number, r: number, a0: number, a1: number) => `M${ponto(cx, cy, r, a0)}A${r} ${r} 0 ${Math.abs(a1 - a0) > 180 ? 1 : 0} 1 ${ponto(cx, cy, r, a1)}`;

/** Gradientes, recortes e símbolos usados por todas as peças. Entra uma vez por página. */
export const defsLogo = `<svg class="defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>
<radialGradient id="gDisco" cx=".5" cy=".42" r=".62"><stop offset="0" stop-color="#fb9a55"/><stop offset=".7" stop-color="#fa9147"/><stop offset="1" stop-color="#f78a3f"/></radialGradient>
<radialGradient id="gRosto" cx=".5" cy=".62" r=".62"><stop offset="0" stop-color="#ffbb7c"/><stop offset=".55" stop-color="#fdb072"/><stop offset="1" stop-color="#fba25e"/></radialGradient>
<radialGradient id="gBoch"><stop offset="0" stop-color="#fb8a50" stop-opacity=".75"/><stop offset="1" stop-color="#fb8a50" stop-opacity="0"/></radialGradient>
<radialGradient id="gTesta"><stop offset="0" stop-color="#f77f36" stop-opacity=".7"/><stop offset="1" stop-color="#f77f36" stop-opacity="0"/></radialGradient>
<linearGradient id="gCabE" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#7f430f"/><stop offset=".6" stop-color="#944c17"/><stop offset="1" stop-color="#b56328"/></linearGradient>
<linearGradient id="gCabD" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#6d3302"/><stop offset="1" stop-color="#9a5120"/></linearGradient>
<linearGradient id="gBoca" x1="0" y1=".6" x2="1" y2=".25"><stop offset="0" stop-color="#bd2d0c"/><stop offset=".5" stop-color="#9a1a05"/><stop offset=".85" stop-color="#5b0a00"/><stop offset="1" stop-color="#6b0600"/></linearGradient>
<linearGradient id="gNariz" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#ffc386"/><stop offset="1" stop-color="#ffb577"/></linearGradient>
<linearGradient id="gFaixa" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b80f12"/><stop offset=".45" stop-color="#ec1c0c"/><stop offset=".62" stop-color="#e01409"/><stop offset="1" stop-color="#b30a10"/></linearGradient>
<linearGradient id="gCauda" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a00a10"/><stop offset=".4" stop-color="#b80407"/><stop offset="1" stop-color="#8e0c12"/></linearGradient>
<linearGradient id="gChF" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#d4d4d4"/><stop offset=".5" stop-color="#e3e3e3"/><stop offset="1" stop-color="#eceff3"/></linearGradient>
<clipPath id="cAlto"><path d="M-200-600H1220V806H-200Z"/></clipPath>
<clipPath id="cRosto"><path d="${T.rosto}"/></clipPath>
<clipPath id="cOlhoE"><ellipse cx="452.5" cy="430.5" rx="33" ry="30.5" transform="rotate(-8 452 430)"/></clipPath>
<clipPath id="cOlhoD"><ellipse cx="573.5" cy="389.5" rx="30.5" ry="26.5"/></clipPath>
<path id="arcoFaixa" d="M205 893A1090 1090 0 0 1 897 893"/>
<path id="arcoAnel" d="${arco(511.3, 451, 378, -90, 89.9)}${arco(511.3, 451, 378, 90, 269.9).replace("M", "L")}"/>
<symbol id="s-estrela" viewBox="-22 -22 44 44"><path d="${T.estrela}"/></symbol>
<symbol id="s-faixa" viewBox="100 700 880 335" overflow="visible">
<path d="${T.faixa + T.caudaE + T.caudaD + T.dobraE + T.dobraD}" fill="#f2f2f2" stroke="#f2f2f2" stroke-width="20" stroke-linejoin="round"/>
<path d="${T.caudaE}" fill="url(#gCauda)"/><path d="${T.caudaD}" fill="url(#gCauda)"/><path d="${T.dobraE}" fill="#c00f10"/><path d="${T.dobraD}" fill="#bb0d10"/>
<path d="${T.faixa}" fill="url(#gFaixa)"/><path d="${T.sombraA}" fill="#7d1410" opacity=".5"/><path d="${T.sombraB}" fill="#7d1410" opacity=".6"/>
<path d="${T.fioA + T.fioB + T.fioC + T.fioD + T.fioE + T.fioF}" fill="#ff9f8c"/>
<path d="M215 790 245 918.5C290 904 325 896 359 892.7M245 918.5 357 950M871 790 845 920C805 903 770 894 728 887M845 920C800 924 750 936 719 946" fill="none" stroke="#ffa594" stroke-width="4.6" stroke-linejoin="round"/>
</symbol>
<g id="p-rosto"><path d="${T.rosto}" fill="url(#gRosto)"/>
<g clip-path="url(#cRosto)"><ellipse cx="385" cy="520" rx="95" ry="75" fill="url(#gBoch)"/><ellipse cx="692" cy="430" rx="75" ry="62" fill="url(#gBoch)"/><ellipse cx="505" cy="388" rx="75" ry="42" fill="url(#gTesta)"/><ellipse cx="575" cy="352" rx="60" ry="30" fill="url(#gTesta)"/></g>
<path d="${T.queixo}" fill="#b5641c"/></g>
<g id="p-nariz"><path class="m-nariz" d="${T.nariz}" fill="url(#gNariz)"/><path d="${T.narizFio}" fill="#d98645"/></g>
<g id="p-riso"><path d="${T.covE + T.covD}" fill="#e08347"/><path d="${T.labio}" fill="#e2764a"/><path d="${T.boca}" fill="url(#gBoca)"/><path d="${T.lingua}" fill="#dd3006"/><ellipse cx="594" cy="583" rx="22" ry="12.5" fill="#fa4d1c"/><path d="${T.denteC}" fill="#f1f1ef"/><path d="${T.denteB}" fill="#fdeee2"/></g>
<g id="p-cabelo"><path d="${T.cabeloE}" fill="#6c3302"/><path d="${T.cabeloEclaro}" fill="url(#gCabE)"/><path d="${T.cabeloEfio}" fill="#5e2b02"/><path d="${T.cabeloD}" fill="#6c3302"/><path d="${T.cabeloDclaro}" fill="url(#gCabD)"/><path d="${T.cabeloDbase}" fill="#5a2a02"/></g>
<g id="p-chapeu"><path d="${T.faixaCh}" fill="url(#gChF)"/><path d="${T.faixaChSombra}" fill="#d7d7d7" opacity=".55"/><path d="${T.chapeu}" fill="#efefef"/><path d="${T.chapeuSombraA}" fill="#dfdfdf"/><path d="${T.chapeuSombraB}" fill="#dedede"/><path d="${T.dobraA + T.dobraB + T.dobraC}" fill="#8b8b8b"/><path d="${T.aba + T.abaE + T.faixaChFio + T.ladoFio + T.ladoFioD}" fill="#8e7a69"/></g>
<g id="p-cilioE"><path class="m-cilio" d="${T.olhoEfio}" fill="#5a2a0c"/></g>
<g id="p-cilioD"><path class="m-cilio" d="${T.olhoDfio}" fill="#4a2a12"/></g>
<g id="p-sobE"><path d="${T.sobE}" fill="#7c3506"/></g>
<g id="p-sobD"><path d="${T.sobD}" fill="#7f3d0a"/></g>
</defs></svg>`;

export const estrelas = [[149, 291], [118, 444], [149, 607], [874, 301], [905, 454], [874, 607]]
  .map(([x, y]) => `<path class="l-estrela" transform="translate(${x} ${y})" d="${T.estrela}"/>`).join("");

/** Só a cabeça da Mamadi (sem disco), com olhos, sobrancelhas e bocas separados. */
export const cabeca = `<g class="m-cabeca">
<use href="#p-rosto"/>
<g class="m-feicoes">
<use href="#p-nariz"/>
<g class="m-olho m-olho-e"><g clip-path="url(#cOlhoE)"><path d="M400 380H510V480H400Z" fill="#fbf3e6"/><g class="m-pupila"><ellipse cx="454" cy="437" rx="20" ry="20.3" fill="#0d1116"/><circle cx="449" cy="441.8" r="7.6" fill="#fff"/></g><path class="m-palpebra" d="M400 320H510V462C480 470 430 474 400 470Z" fill="#f39d5c"/></g><use href="#p-cilioE"/></g>
<g class="m-olho m-olho-d"><g clip-path="url(#cOlhoD)"><path d="M530 350H620V430H530Z" fill="#fbf3e6"/><g class="m-pupila"><ellipse cx="571" cy="395.3" rx="20" ry="17.4" fill="#0d1116"/><circle cx="563" cy="399.5" r="6.6" fill="#fff"/></g><path class="m-palpebra" d="M530 290H620V414C595 422 555 424 530 420Z" fill="#f49b58"/></g><use href="#p-cilioD"/></g>
<g class="m-boca m-riso"><use href="#p-riso"/></g>
<g class="m-boca m-sorriso" fill="none" stroke-linecap="round"><path d="M432 540C478 596 602 580 656 462" stroke="#9c2f12" stroke-width="10"/><path d="M420 548C424 538 432 532 444 532M645 454C655 451 664 455 670 465" stroke="#d9793e" stroke-width="6"/></g>
<g class="m-boca m-reta" fill="none" stroke-linecap="round"><path d="M452 562C510 556 580 532 634 496" stroke="#9c2f12" stroke-width="10"/></g>
<g class="m-boca m-triste" fill="none" stroke-linecap="round"><path d="M462 604C486 540 580 506 640 538" stroke="#9c2f12" stroke-width="10"/></g>
<g class="m-boca m-o"><ellipse cx="548" cy="546" rx="46" ry="54" transform="rotate(-18 548 546)" fill="#e2764a"/><ellipse cx="548" cy="546" rx="39" ry="47" transform="rotate(-18 548 546)" fill="url(#gBoca)"/><ellipse cx="560" cy="574" rx="25" ry="15" transform="rotate(-18 560 574)" fill="#dd3006"/></g>
</g>
<use class="m-sob m-sob-e" href="#p-sobE"/><use class="m-sob m-sob-d" href="#p-sobD"/>
<g class="m-cabelo"><use href="#p-cabelo"/></g>
<g class="m-chapeu"><use href="#p-chapeu"/></g>
</g>`;

export const disco = `<circle cx="510" cy="451" r="361" fill="url(#gDisco)"/><image href="/casa/disco.webp" x="148" y="89" width="724" height="724"/>`;

/** Hambúrguer do logo em quatro peças: vira o botão de menu. */
export const hamburguer = `<path class="h-pao" d="${T.pao}"/><path class="h-queijo" d="${T.queijo}"/><path class="h-carne" d="${T.carne}"/><path class="h-base" d="${T.base}"/>`;

export const arcos = `<path class="l-arco l-arco-e" pathLength="1" d="${arco(516, 452, 499, 135.6, 214.6)}"/><path class="l-arco l-arco-d" pathLength="1" d="${arco(506, 452, 499, -35, 40)}"/>`;
export const anel = `<circle class="l-anel" pathLength="1" cx="511.3" cy="451" r="430.5" stroke="#f19a49" stroke-width="17.5" transform="rotate(90 511.3 451)"/>`;
/** O pedaço do anel que a faixa esconde: na abertura a faixa cai e o anel se fecha. */
export const fecho = `<path class="ab-fecho" pathLength="1" d="${arco(511.3, 451, 430.5, 54, 126)}" stroke="#f19a49" stroke-width="17.5"/>`;

/** O logo completo, igual ao original. A abertura usa as mesmas peças, uma por camada (paginas/abertura.ts). */
export function logo(classe = "", rotulo = "Mamadi Food") {
  return `<svg class="logo ${classe}" viewBox="0 0 1020 1080" ${rotulo ? `role="img" aria-label="${rotulo}"` : 'aria-hidden="true" focusable="false"'}>
<g fill="none" stroke="#f2964a" stroke-width="8">${arcos}<g clip-path="url(#cAlto)">${anel}</g></g>
<g class="l-estrelas" fill="#f3f3f3">${estrelas}</g>
<g clip-path="url(#cAlto)"><g class="l-disco">${disco}</g></g>
<g class="l-arco-txt" fill="none" stroke="#f4f4f4" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round">${T.burger.map((d) => `<path d="${d}"/>`).join("")}</g>
<g clip-path="url(#cAlto)"><g class="l-mascote">${cabeca}</g></g>
<g class="l-faixa"><use href="#s-faixa" x="100" y="700" width="880" height="335"/><g class="l-letras" fill="#fbf6f0">${T.letras.map((d) => `<path class="l-letra" d="${d}"/>`).join("")}</g></g>
<g class="l-lanche" fill="#ff8000">${hamburguer}</g></svg>`;
}

/** A Mamadi dentro do disco, para botões, busca por voz e avaliação. */
export function mascote(classe = "", humor = "riso") {
  return `<svg class="mascote ${classe}" data-humor="${humor}" viewBox="100 30 820 830" aria-hidden="true" focusable="false"><g class="l-disco">${disco}</g>${cabeca}</svg>`;
}

/** Só a cabeça, sem disco. */
export function rosto(classe = "", humor = "riso") {
  return `<svg class="mascote ${classe}" data-humor="${humor}" viewBox="130 70 700 650" aria-hidden="true" focusable="false">${cabeca}</svg>`;
}

const larguraTexto = (t: string) => [...t].reduce((s, c) => s + (/[ilí.,'! ]/i.test(c) ? 0.3 : /[mwMW]/.test(c) ? 0.86 : /[A-ZÇÃÕ]/.test(c) ? 0.62 : 0.54), 0);

/** Texto sobre a faixa vermelha. Ajusta o corpo da letra ao comprimento. */
export function textoFaixa(t: string) {
  const corpo = Math.min(112, Math.round(566 / larguraTexto(t)));
  return `<text class="s-nome" font-size="${corpo}" dy="${Math.round(-(112 - corpo) * 0.3)}"><textPath href="#arcoFaixa" startOffset="50%" text-anchor="middle">${t}</textPath></text>`;
}

/** Fita vermelha sozinha, com um nome. */
export function faixa(t: string, classe = "") {
  return `<svg class="faixa ${classe}" viewBox="96 698 888 340" aria-hidden="true" focusable="false"><use href="#s-faixa" x="100" y="700" width="880" height="335"/>${textoFaixa(t)}</svg>`;
}

/** Texto que gira dentro do anel, com as estrelas do logo separando. */
export function anelGiro(palavras: string[]) {
  const volta = 2 * Math.PI * 378;
  const txt = palavras.join(" ★ ").toUpperCase() + " ★ ";
  const uma = [...txt].length * 33;
  const n = Math.max(1, Math.round(volta / uma));
  return `<svg class="selo-giro" viewBox="0 0 1020 1080" aria-hidden="true" focusable="false"><text class="s-giro" textLength="${Math.round(volta - 8)}" lengthAdjust="spacing"><textPath href="#arcoAnel" textLength="${Math.round(volta - 8)}" lengthAdjust="spacing">${txt.repeat(n)}</textPath></text></svg>`;
}

/**
 * Selo: a anatomia do logo aplicada a um produto.
 * No lugar da Mamadi entra a foto, a palavra do arco gira no anel e a faixa leva o nome.
 */
export function selo(o: { foto?: string; nome?: string; giro?: string[]; classe?: string; alt?: string; largura?: number; altura?: number; preguica?: boolean }) {
  return `<div class="selo ${o.classe ?? ""}">
<svg class="selo-base" viewBox="0 0 1020 1080" aria-hidden="true" focusable="false"><g fill="none" stroke="#f2964a" stroke-width="8">${arcos}</g><circle class="l-anel" cx="511.3" cy="451" r="430.5" fill="#0b0604" stroke="#f19a49" stroke-width="17.5"/><g class="l-disco">${disco}</g></svg>
${o.giro ? anelGiro(o.giro) : ""}
${o.foto ? `<img class="selo-foto" src="${o.foto}" alt="${o.alt ?? ""}"${o.largura ? ` width="${o.largura}" height="${o.altura}"` : ""}${o.preguica === false ? "" : ' loading="lazy"'} decoding="async">` : ""}
${o.nome ? faixa(o.nome, "selo-faixa") : ""}
</div>`;
}
