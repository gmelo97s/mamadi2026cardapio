import { casa, links } from "../dados/casa.ts";
import { categorias, itensDa } from "../dados/cardapio.ts";

const paginas = {
  inicio: {
    titulo: "Mamadi Food | Boteco, burger e drinks na Praça Roosevelt",
    desc: "Comida de mãe e drink de diva em frente à Praça Roosevelt, São Paulo. Burgers, comidinhas caseiras, caipirinhas, Divas Pop e litrão trincando.",
    url: "/",
    css: "inicio",
    imagem: `<link rel="preload" as="image" href="/casa/mamadi-800.webp" imagesrcset="/casa/mamadi-800.webp 800w, /casa/mamadi-1200.webp 1200w" imagesizes="(min-width:900px) 72svh, 112vw" type="image/webp" fetchpriority="high">`,
  },
  cardapio: {
    titulo: "Cardápio | Mamadi Food",
    desc: "O cardápio do Mamadi: burgers a partir de R$ 29,90, comidinhas da Mamadi, porções, tábuas, 12 Divas Pop por R$ 25, caipirinhas, copão e litrão.",
    url: "/cardapio",
    css: "cardapio",
    imagem: "",
  },
  erro: { titulo: "Não achei | Mamadi Food", desc: "", url: "", css: "base", imagem: "" },
} as const;
type Pagina = keyof typeof paginas;

const real = (c: number) => (c / 100).toFixed(2);
const endereco = { "@type": "PostalAddress", streetAddress: casa.rua, addressLocality: "São Paulo", addressRegion: "SP", postalCode: casa.cep, addressCountry: "BR" };

const dadosGoogle = (p: "inicio" | "cardapio") => {
  const bar = { "@type": "BarOrPub", "@id": `${casa.site}/#bar`, name: casa.nome, url: `${casa.site}/`, image: `${casa.site}/og.jpg`, logo: `${casa.site}/icones/icone-512.png`, slogan: casa.slogan, address: endereco, geo: { "@type": "GeoCoordinates", latitude: casa.lat, longitude: casa.lng }, hasMap: links.ficha, sameAs: [links.instagram, casa.ifood], servesCuisine: ["Brasileira", "Hambúrguer", "Boteco"], hasMenu: `${casa.site}/cardapio` };
  if (p === "inicio") return { "@context": "https://schema.org", ...bar };
  return {
    "@context": "https://schema.org",
    "@type": "Menu",
    name: "Cardápio do Mamadi Food",
    inLanguage: "pt-BR",
    provider: bar,
    hasMenuSection: categorias.map((c) => ({
      "@type": "MenuSection",
      name: c.nome,
      hasMenuItem: itensDa(c.id).map((i) => ({
        "@type": "MenuItem",
        name: i.nome,
        ...(i.desc ? { description: i.desc } : {}),
        offers: i.variantes ? i.variantes.map((v) => ({ "@type": "Offer", name: v.nome, price: real(v.preco), priceCurrency: "BRL" })) : { "@type": "Offer", price: real(i.preco ?? 0), priceCurrency: "BRL" },
      })),
    })),
  };
};

/*
 * Roda antes de desenhar a página: leva links do cardápio antigo ao lugar certo e liga a abertura.
 * O logo se forma toda vez que alguém abre ou recarrega o link. Não repete quando a pessoa só anda de uma página do site
 * para a outra, volta, ou chega pelo código da mesa (?mesa=), que precisa abrir o item na hora.
 */
const antes = (p: Pagina) => `(function(d,l){d.classList.add("js");var h=l.hash;
if(h.indexOf("#/")===0){var a=h.slice(2).split("/"),x=a[1]||(/^(busca|beber|comer)$/.test(a[0])?a[0]:"");if(a[0]!=="sinuca"&&a[0]!=="")return l.replace("/cardapio"+(x?"#"+x:""));history.replaceState(null,"","/")}
${p === "erro" ? "" : `try{var n=performance.getEntriesByType("navigation")[0],t=n?n.type:"navigate",r=document.referrer;
if(t!=="back_forward"&&(t==="reload"||r.indexOf(l.origin+"/")!==0)&&!/[?&]mesa=/.test(l.search)&&!sessionStorage.semabertura){d.classList.add("abrindo");setTimeout(function(){d.classList.remove("abrindo")},7000)}}catch(e){}`}})(document.documentElement,location)`;

/* O que o Google e o WhatsApp leem. */
const publica = (p: "inicio" | "cardapio") => {
  const c = paginas[p];
  return `<meta name="description" content="${c.desc}">
<link rel="canonical" href="${casa.site}${c.url}">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="${casa.nome}">
<meta property="og:title" content="${c.titulo}"><meta property="og:description" content="${c.desc}"><meta property="og:url" content="${casa.site}${c.url}">
<meta property="og:image" content="${casa.site}/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(dadosGoogle(p)).replace(/</g, "\\u003c")}</script>`;
};

export const cabeca = (p: Pagina) => {
  const c = paginas[p];
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${c.titulo}</title>
<meta name="theme-color" content="#0b0604">
${p === "erro" ? '<meta name="robots" content="noindex">' : publica(p)}
<link rel="icon" href="/icones/icone.svg" type="image/svg+xml"><link rel="icon" href="/icones/icone-192.png" sizes="192x192" type="image/png"><link rel="apple-touch-icon" href="/icones/apple.png"><link rel="manifest" href="/manifest.webmanifest">
<link rel="preload" as="font" type="font/woff2" href="/fontes/asap-cartaz.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="/fontes/asap-texto.woff2" crossorigin>
${c.imagem}
<script>${antes(p)}</script>
<style>@view-transition{navigation:auto}</style>
<link rel="stylesheet" href="/src/estilo/${c.css}.css">
<script type="speculationrules">{"prefetch":[{"where":{"href_matches":["/cardapio*","/"]},"eagerness":"moderate"}]}</script>`;
};
