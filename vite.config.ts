import { basename } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { cabeca } from "./src/paginas/cabeca.ts";
import { paginaCardapio } from "./src/paginas/cardapio.ts";
import { paginaErro } from "./src/paginas/erro.ts";
import { paginaInicio } from "./src/paginas/inicio.ts";

/* As páginas saem prontas da publicação: o texto e o cardápio inteiro já estão no HTML, antes do JavaScript. */
const paginas: Record<string, { corpo: () => string; nome: "inicio" | "cardapio" | "erro" }> = {
  "index.html": { corpo: paginaInicio, nome: "inicio" },
  "cardapio.html": { corpo: paginaCardapio, nome: "cardapio" },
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
