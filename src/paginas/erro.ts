import { defsLogo, mascote } from "../marca/logo.ts";
import { cartaz } from "./pecas.ts";

/* Endereço que não existe. */
export const paginaErro = (): string => `${defsLogo}
<main class="erro">
<div class="erro-rosto">${mascote("", "triste")}</div>
${cartaz("h1", ["Esse", "<em>acabou.</em>"], { risco: 0, classe: "ja" })}
<div class="erro-ir"><a class="botao" href="/cardapio">Ver o cardápio</a><a class="botao botao--vazado" href="/">Início</a></div>
</main>`;
