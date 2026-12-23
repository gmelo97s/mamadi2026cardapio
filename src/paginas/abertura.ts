import { anel, arcos, cabeca, disco, estrelas, fecho, hamburguer } from "../marca/logo.ts";
import { T } from "../marca/tracos.ts";

/*
 * Abertura: o logo se forma toda vez que alguém abre o link. O movimento inteiro está em estilo/abertura.css,
 * então começa junto com a página, sem esperar o JavaScript. Cada peça é uma camada para o celular mexer sem engasgar.
 */
const peca = (classe: string, dentro: string) => `<svg class="ab-p ${classe}" viewBox="0 0 1020 1080" focusable="false">${dentro}</svg>`;
const emFila = (d: readonly string[]) => d.map((x, n) => `<path style="--n:${n}" pathLength="1" d="${x}"/>`).join("");

export const abertura = `<div class="abertura" id="abertura" aria-hidden="true"><div class="ab-veu" id="ab-veu"></div><div class="ab-logo" id="ab-logo">
<div class="ab-lado" id="ab-tras">${peca("ab-aneis", `<g fill="none" stroke="#f2964a" stroke-width="8">${arcos}<g clip-path="url(#cAlto)">${anel}</g>${fecho}</g>`)}
${peca("ab-estrelas", `<g fill="#f3f3f3">${estrelas}</g>`)}
<div class="ab-p" id="ab-meio">${peca("ab-disco", disco)}<div class="ab-p ab-corte">${peca("ab-mascote mascote", cabeca)}</div></div>
${peca("ab-burger", `<g fill="none" stroke="#f4f4f4" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round">${emFila(T.burger)}</g>`)}</div>
<div class="ab-lado" id="ab-frente">${peca("ab-faixa", `<use href="#s-faixa" x="100" y="700" width="880" height="335"/>`)}
${peca("ab-letras", `<g fill="#fbf6f0">${emFila(T.letras)}</g>`)}
${peca("ab-lanche", `<g fill="#ff8000">${hamburguer}</g>`)}</div>
<p class="ab-oi" id="ab-oi">Oi, meus Mamores!</p></div></div>`;
