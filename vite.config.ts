import { basename } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { cabeca } from "./src/paginas/cabeca.ts";
import { paginaErro } from "./src/paginas/erro.ts";
import { paginaSite } from "./src/paginas/site.ts";

/*
 * O site é uma rolagem só, em dois endereços: / começa na Mamadi e /cardapio (o do QR da mesa) começa em COMER.
 * Sai pronto da publicação: o texto e o cardápio inteiro já estão no HTML, antes do JavaScript.
 */
const paginas: Record<string, { corpo: () => string; nome: "inicio" | "cardapio" | "erro" }> = {
  "index.html": { corpo: paginaSite, nome: "inicio" },
  "cardapio.html": { corpo: paginaSite, nome: "cardapio" },
  "404.html": { corpo: paginaErro, nome: "erro" },
};

const prontas: Plugin = {
  name: "mamadi-paginas",
  transformIndexHtml: {
    order: "pre",
    handler(html, ctx) {
      const p = paginas[basename(ctx.filename)];
      return p ? html.replace("<!--cabeca-->", () => cabeca(p.nome)).replace("<!--corpo-->", () => p.corpo()) : html;
    },
  },
};

export default defineConfig({
  plugins: [prontas],
  appType: "mpa",
  build: { target: "es2022", cssMinify: true, chunkSizeWarningLimit: 700, rollupOptions: { input: { inicio: "index.html", cardapio: "cardapio.html", erro: "404.html" } } },
});
