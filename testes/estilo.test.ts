import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { cabeca } from "../src/paginas/cabeca.ts";

/* O compactador junta "font:" com "font-stretch: 80%" num atalho que o navegador recusa, e a letra some só na versão publicada. */
test("largura da letra usa a variável, nunca número solto", () => {
  for (const f of readdirSync("src/estilo")) {
    const css = readFileSync(`src/estilo/${f}`, "utf8").replace(/@font-face\s*\{[^}]*\}/g, "");
    assert.deepEqual(css.match(/font-stretch:\s*[\d.]+%/g) ?? [], [], f);
  }
});

/* Dois arquivos de estilo na mesma página trocam de ordem na publicação e uma regra passa a mandar na outra. */
test("cada página pede um arquivo de estilo só, com a base antes", () => {
  for (const p of ["inicio", "cardapio", "erro"] as const) assert.equal(cabeca(p).match(/rel="stylesheet"/g)?.length, 1, p);
  for (const f of ["inicio", "cardapio"]) assert.match(readFileSync(`src/estilo/${f}.css`, "utf8"), /^@import "\.\/base\.css";\n@import "\.\/folhas\.css";/, f);
});
