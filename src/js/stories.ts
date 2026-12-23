import { categorias, catPorId, modelo } from "../dados/cardapio.ts";
import { frenteDe, recorteDe, storyDe } from "../dados/arquivos.ts";
import { casa } from "../dados/casa.ts";
import { medida, modelos, quadrosDa, type Quadro } from "../dados/quadros.ts";
import type { Categoria, Item } from "../dados/tipos.ts";
import { hamburguer } from "../marca/logo.ts";
import { volta } from "../marca/pincel.ts";
import { larguraCartaz } from "../marca/letras.ts";
import { cartaz, etiquetas, icone, precisaEscolher, preco, precoCurto, precoDe } from "../paginas/pecas.ts";
import { $, $$, abre, calmo, chegou, deitado, fecha, telaLarga, trava } from "./comum.ts";
import { poe, quantosDe } from "./comanda.ts";
import { guardado } from "./favoritos.ts";
import { abreFicha, manda } from "./ficha.ts";
import { podeFilme, filmeEmPe, type Filme } from "./filme.ts";

/*
 * Destaques: cada parte do cardápio abre em stories, com os gestos que todo mundo já conhece.
 * Toque na direita avança, na esquerda volta, segurar pausa, arrastar para o lado troca de destaque (cubo),
 * arrastar para baixo fecha e para cima abre o item.
 */

const DURA = 5600;
const d = $<HTMLDialogElement>("#stories")!, palco = $(".st-palco", d)!, aviso = $("#st-aviso", d)!;
const quadros = new Map(categorias.map((c) => [c.id, quadrosDa(c.id)]));

/* ——— vistos: o anel apaga, que nem lá ——— */
const CHAVE = "mamadi-vistos";
let vistos = new Set<string>();
try { vistos = new Set(JSON.parse(localStorage.getItem(CHAVE) ?? "[]") as string[]); } catch { /* aba privada */ }
const discos = new Map($$("[data-story]").map((b) => [b.dataset["story"]!, b]));
const pintaVistos = () => discos.forEach((b, id) => b.classList.toggle("visto", vistos.has(id)));
pintaVistos();
function viu(id: string): void { vistos.add(id); pintaVistos(); try { localStorage.setItem(CHAVE, JSON.stringify([...vistos])); } catch { /* aba privada */ } }

/* ——— medidas do quadro na tela ——— */
let L = 390, A = 693, foraPe = false;
function mede(): void {
  const vw = innerWidth, vh = d.clientHeight || innerHeight, pc = telaLarga();
  A = pc ? Math.min(vh * 0.94, 900) : vh;
  L = pc ? (A * 9) / 16 : vw;
  // telas compridas: o quadro fica em 9:16 e os botões descem para a faixa preta de baixo
  foraPe = !pc && vh - (vw * 16) / 9 >= 78;
  if (foraPe) A = (vw * 16) / 9;
  if (!pc && vw / vh > 0.72) L = deitado() ? Math.min(vw, vh * 1.2) : (vh * 9) / 16;
  const s = d.style;
  s.setProperty("--l", `${L}px`); s.setProperty("--a", `${A}px`);
  const il = Math.max(L, (A * 9) / 16), ia = (il * 16) / 9;
  s.setProperty("--il", `${il}px`); s.setProperty("--ia", `${ia}px`);
  d.classList.toggle("st--fora", foraPe);
  $$<HTMLElement>(".st-quadro", d).forEach(ajusta);
}
/** O nome mora entre o cabeçalho e o prato, encostando atrás dele: até onde ele desce, em px. */
const CABECA = 78;
const espaco = (foto: string) => { const ia = (Math.max(L, (A * 9) / 16) * 16) / 9; return Math.min((A - ia) / 2 + medida(foto).nome * ia, A * 0.66); }; // tela curta corta a foto metade em cima, metade embaixo
function ajusta(el: HTMLElement): void {
  const linhas = Number(el.dataset["linhas"]), pe = espaco(el.dataset["foto"]!);
  el.style.setProperty("--y", `${pe}px`);
  el.style.setProperty("--teto", `${Math.max(34, Math.min((pe - CABECA) / (linhas * 0.86 + 0.12), L * 0.34)).toFixed(1)}px`);
  el.style.setProperty("--cabe", `${L - 40}px`);
}

/* ——— desenho ——— */
/** Quebra o nome nas linhas que deixam a letra maior no espaço que sobrou acima do prato. */
function quebra(nome: string, foto: string): string[] {
  const p = nome.replace(/ (\d|ml|600|300|770|43|'em)$/i, "\u00a0$1").replace(/ (\d+) ml$/i, "\u00a0$1\u00a0ml").split(" "), alto = espaco(foto) - CABECA, larg = L - 40;
  let melhor = [nome], nota = 0;
  const tenta = (l: string[]) => {
    const solta = l.slice(0, -1).filter((x) => /(^| )(\d+|de|da|do|e|o|a|ou|com|em)$/i.test(x)).length; // não termina a linha em "de", "do", "e"
    const n = Math.min(larg / Math.max(...l.map((x) => larguraCartaz(x.replace(/\u00a0/g, " ")))), alto / (l.length * 0.86 + 0.12)) * (1 - solta * 0.3) * (1 - l.length * 0.03);
    if (n > nota) { nota = n; melhor = l; }
  };
  tenta([p.join(" ")]);
  for (let i = 1; i < p.length; i++) { tenta([p.slice(0, i).join(" "), p.slice(i).join(" ")]); for (let j = i + 1; j < p.length; j++) tenta([p.slice(0, i).join(" "), p.slice(i, j).join(" "), p.slice(j).join(" ")]); }
  return melhor.map((l, i) => (i === melhor.length - 1 ? `<em>${l}</em>` : l));
}
/* volta de letrinhas do selo: repete o nome até encher o círculo */
const giroLargo = 333, giros = (i: Item) => Math.max(2, Math.round(30 / ((i.diva?.artista ?? catPorId.get(i.cat)!.arco).length + 3)));
const semLitrao = (n: string) => n.replace(/^(3 )?(Litrão|litrões) (?!Original$)/, "").replace(/^3 litrões /, "");

function quadro(q: Quadro): string {
  const i = q.itens[0]!, varios = q.itens.length > 1, real = !!medida(q.foto).inteira, src = storyDe(q.foto);
  const linhas = i.id === "caipirinha-viva-o-nordeste" ? ["Caipirinha", "<em>viva o Nordeste</em>"] : quebra(varios ? q.titulo : i.nome, q.foto);
  const v = Math.min(...(i.variantes?.map((x) => x.preco) ?? [i.preco ?? 0])), m = modelos[i.cat], nome = `<div class="st-nome">${cartaz("h2", linhas, { risco: false, classe: "ja" })}</div>`;
  const valor = `<button class="st-preco st-preco--${m}${precoCurto(v).length > 3 ? " st-preco--longo" : ""}" type="button" data-ficha="${i.id}" aria-label="${i.nome}: ${i.variantes ? "a partir de " : ""}R$ ${precoCurto(v)}. Ver mais">${m === "selo" ? `<svg viewBox="0 0 140 140" aria-hidden="true"><text><textPath href="#st-arco" textLength="${giroLargo}">${`${(i.diva?.artista ?? catPorId.get(i.cat)!.arco)} ★ `.repeat(giros(i))}</textPath></text></svg>` : m === "papel" ? volta() : ""}<span>${i.variantes ? "<small>a partir de</small>" : ""}${preco(v)}</span></button>`;
  const marcas = etiquetas(i, 2), texto = i.desc ?? (i.un ? `${i.un[0]!.toUpperCase()}${i.un.slice(1)}` : "");
  const embaixo = varios
    ? `<ul class="st-lista">${q.itens.map((x) => `<li><button type="button" data-ficha="${x.id}"><span>${semLitrao(x.nome)}</span>${precoDe(x)}</button></li>`).join("")}</ul>`
    : `${real ? nome : ""}<div class="st-lado">${marcas ? `<p class="st-marcas">${marcas}</p>` : ""}${i.diva ? `<p class="st-gancho">${i.diva.gancho}</p>` : ""}${i.desc || !texto ? "" : `<p class="st-desc">${texto}</p>`}</div>${valor}${i.desc ? `<p class="st-desc">${texto}</p>` : ""}`;
  return `<div class="st-quadro${q.itens.length > 3 ? " st-quadro--longa" : ""}${real ? " st-quadro--real" : ""}" data-foto="${q.foto}" data-linhas="${linhas.length}"><div class="st-foto"><img src="${src}" width="1080" height="1920" decoding="sync" alt="${q.itens.map((x) => x.nome).join(", ")}" draggable="false"></div>
${real ? "" : nome}
<div class="st-foto st-frente" aria-hidden="true"><img src="${src}" width="1080" height="1920" decoding="sync" alt="" draggable="false" style="${frenteDe(q.foto)}"></div>
<div class="st-baixo${varios ? "" : ` st-baixo--${m}`}">${embaixo}</div></div>`;
}
const linha2 = (q: Quadro) => { const i = q.itens[0]!; return i.diva ? `<span class="st-som" aria-hidden="true"><i></i><i></i><i></i></span>${i.diva.artista} • ${i.nome}` : casa.bairro.split(",")[0]!; };
const querer = (i: Item) => (precisaEscolher(i) ? "Escolher" : quantosDe(i.id) ? "Mais um" : "Quero esse");
const acao = (atributo: string, desenho: string, nome: string, rotulo: string, classe = "") => `<button class="st-acao ${classe}" type="button" ${atributo} aria-label="${rotulo}">${desenho}<span>${nome}</span></button>`;
function pe(q: Quadro): string {
  const i = q.itens[0]!, um = q.itens.length === 1;
  return `${um ? `<button class="botao st-quero" type="button" data-quero="${i.id}">${querer(i)}</button>${acao(`data-fav="${i.id}" aria-pressed="${guardado(i.id)}"`, icone.coracao, "Guardar", `Guardar nos favoritos: ${i.nome}`, "st-fav")}` : `<button class="botao st-quero" type="button" data-lista>Ver no cardápio</button>`}${um && modelo(i) ? acao(`data-ra="${i.id}"`, icone.cubo, "Na mesa", "Ver na mesa, em realidade aumentada") : ""}${acao(`data-manda="${i.id}"`, icone.manda, "Mandar", "Mandar para alguém")}`;
}
const face = (c: Categoria, n = 0): HTMLElement => {
  const f = document.createElement("section"), l = quadros.get(c.id)!;
  f.className = "st-face"; f.dataset["cat"] = c.id;
  f.innerHTML = `<div class="st-cartao"><div class="st-tela"></div>
<header class="st-topo"><div class="st-barras" aria-hidden="true">${l.map(() => "<i><b></b></i>").join("")}</div>
<div class="st-quem"><img src="/selos/p/${c.id}.webp" width="132" height="132" alt=""><p><b>${casa.instagram}</b> ${c.curto}<small></small></p>
<button type="button" data-pausa aria-label="Pausar"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="st-ico-pausa" d="M7 4.5h3.4v15H7zM13.6 4.5H17v15h-3.4z"/><path class="st-ico-toca" d="M7.5 4v16L20 12z"/></svg></button>
<button type="button" data-fecha aria-label="Fechar">${icone.fecha}</button></div></header></div><footer class="st-pe"></footer>`;
  void desenha(f, n);
  return f;
};
/** Troca o quadro. O de antes fica na tela até a foto nova estar pronta: a troca é um corte seco, sem piscar preto. */
function desenha(f: HTMLElement, n: number): Promise<void> {
  const l = quadros.get(f.dataset["cat"] as Categoria["id"])!, q = l[n]!, tela = $(".st-tela", f)!, velho = !!tela.firstElementChild;
  f.dataset["n"] = String(n);
  const molde = document.createElement("template");
  molde.innerHTML = quadro(q);
  const novo = molde.content.firstElementChild as HTMLElement;
  const entra = () => { if (f.dataset["n"] !== String(n)) return; tela.replaceChildren(novo); ajusta(novo); };
  let pronto = Promise.resolve();
  if (velho) pronto = Promise.race([carrega(q.foto), new Promise<void>((ok) => setTimeout(ok, 2500))]).then(entra); else entra();
  $(".st-quem small", f)!.innerHTML = linha2(q);
  $(".st-pe", f)!.innerHTML = pe(q);
  $$(".st-barras i", f).forEach((b, k) => { b.className = k < n ? "cheia" : ""; });
  return pronto;
}

/* ——— tocando ——— */
let c = 0, n = 0, atual: HTMLElement, barra: Animation | undefined, parado = new Set<string>(), vez = 0;
const lista = () => quadros.get(categorias[c]!.id)!;
/* as fotos já pedidas ficam guardadas aqui: o navegador não joga fora a que vem a seguir */
const fotos = new Map<string, { imgs: HTMLImageElement[]; pronta: Promise<void> }>();
function carrega(foto: string): Promise<void> {
  const ja = fotos.get(foto);
  if (ja) return ja.pronta;
  const imgs = [storyDe(foto), recorteDe(foto)].map((u) => { const i = new Image(); i.src = u; return i; });
  const pronta = Promise.all(imgs.map((i) => i.decode().catch(() => {}))).then(() => {});
  fotos.set(foto, { imgs, pronta });
  if (fotos.size > 12) fotos.delete(fotos.keys().next().value!);
  return pronta;
}
/** Deixa prontos os dois próximos e o começo do destaque seguinte. */
function adianta(): void { const l = lista(); [l[n + 1], l[n + 2], quadros.get(categorias[c + 1]?.id ?? "lanches")![0]].forEach((q) => { if (q) void carrega(q.foto); }); }

let filme: Filme | undefined;
function para(porque: string): void { parado.add(porque); barra?.pause(); filme?.para(); d.classList.add("parado"); }
function segue(porque: string): void { parado.delete(porque); if (!parado.size) { barra?.play(); filme?.toca(); d.classList.remove("parado"); } }
function apaga(): void { filme?.larga(); filme = undefined; }

async function toca(pronto: Promise<void> = Promise.resolve()): Promise<void> {
  const eu = ++vez, q = lista()[n]!, i = q.itens[0]!;
  barra?.cancel();
  viu(categorias[c]!.id);
  aviso.textContent = `${q.itens.map((x) => `${x.nome}, R$ ${precoCurto(x.variantes ? Math.min(...x.variantes.map((v) => v.preco)) : x.preco ?? 0)}`).join("; ")}. ${n + 1} de ${lista().length} em ${categorias[c]!.nome}.`;
  const b = $$(".st-barras i", atual)[n]!;
  b.className = "agora";
  const espera = setTimeout(() => d.classList.add("esperando"), 160);
  await pronto;
  await $<HTMLImageElement>(".st-foto img", atual)?.decode().catch(() => {});
  clearTimeout(espera);
  if (eu === vez) d.classList.remove("esperando");
  if (eu !== vez || !d.open) return;
  apaga();
  adianta();
  if (i.video && q.itens.length === 1 && podeFilme()) { filme = filmeEmPe($(".st-foto", atual)!, $(".st-frente", atual)!, q.foto); if (!parado.size) filme?.toca(); }
  if (calmo) { (b.firstElementChild as HTMLElement).style.transform = "none"; return; } // sem animação: só avança no toque
  barra = b.firstElementChild!.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: DURA + Math.min(2200, (i.desc?.length ?? 0) * 14), fill: "forwards" });
  barra.onfinish = () => { if (eu === vez) anda(1); };
  if (parado.size) barra.pause();
}
function anda(p: 1 | -1): void {
  const m = n + p;
  if (m >= 0 && m < lista().length) { n = m; void toca(desenha(atual, n)); return; }
  if (c + p < 0) { void toca(desenha(atual, 0)); return; }
  if (c + p >= categorias.length) return fecha();
  vira(p);
}

/* ——— cubo entre destaques ——— */
let outra: HTMLElement | undefined, lado = 0;
function gira(x: number): void { // x: de -1 (saiu toda para a esquerda) a 1
  atual.style.transformOrigin = x < 0 ? "100% 50%" : "0 50%";
  atual.style.transform = `translate3d(${x * 100}%,0,0) rotateY(${x * 90}deg)`;
  atual.style.setProperty("--sombra", String(Math.abs(x) * 0.7));
  if (!outra) return;
  const y = x + lado;
  outra.style.transformOrigin = lado > 0 ? "0 50%" : "100% 50%";
  outra.style.transform = `translate3d(${y * 100}%,0,0) rotateY(${y * 90}deg)`;
  outra.style.setProperty("--sombra", String(Math.abs(y) * 0.7));
}
function vizinha(p: 1 | -1): void {
  if (lado === p) return;
  outra?.remove(); outra = undefined; lado = p;
  const k = categorias[c + p];
  if (k) { outra = face(k); palco.append(outra); }
}
let virando = false;
function solta(de: number, ate: number, fim: () => void): void {
  const t0 = performance.now(), dur = calmo ? 0 : 190 + 210 * Math.abs(ate - de);
  virando = true;
  const q = (t: number) => { const p = dur ? trava((t - t0) / dur) : 1, e = 1 - (1 - p) ** 3; gira(de + (ate - de) * e); if (p < 1) requestAnimationFrame(q); else { virando = false; fim(); } };
  requestAnimationFrame(q);
}
function vira(p: 1 | -1, de = 0): void {
  barra?.pause();
  vizinha(p);
  if (!outra) { solta(de, 0, () => { lado = 0; segue("dedo"); }); return; }
  solta(de, -p, () => { atual.remove(); atual = outra!; outra = undefined; lado = 0; c += p; n = 0; atual.style.transform = ""; atual.style.removeProperty("--sombra"); parado.clear(); d.classList.remove("parado"); arredores(); void toca(); });
}

/* ——— gestos ——— */
let g: { x: number; y: number; t: number; eixo: "" | "x" | "y"; id: number; vx: number; ux: number; ut: number } | undefined, segura = 0;
palco.addEventListener("pointerdown", (e) => {
  if (virando || (e.target as Element).closest("button, a") || (e.pointerType === "mouse" && e.button)) return;
  g = { x: e.clientX, y: e.clientY, t: performance.now(), eixo: "", id: e.pointerId, vx: 0, ux: e.clientX, ut: performance.now() };
  palco.setPointerCapture(e.pointerId);
  para("dedo");
  segura = window.setTimeout(() => d.classList.add("segura"), 240);
});
palco.addEventListener("pointermove", (e) => {
  if (!g || e.pointerId !== g.id) return;
  const x = e.clientX - g.x, y = e.clientY - g.y, t = performance.now();
  if (!g.eixo && Math.hypot(x, y) > 9) { g.eixo = Math.abs(x) > Math.abs(y) ? "x" : "y"; clearTimeout(segura); d.classList.remove("segura"); }
  if (t - g.ut > 12) { g.vx = (e.clientX - g.ux) / (t - g.ut); g.ux = e.clientX; g.ut = t; }
  if (g.eixo === "x") { const p = x < 0 ? 1 : -1; vizinha(p); gira(trava((x / L) * (outra ? 1 : 0.25), -1, 1)); }
  if (g.eixo === "y") { const r = y > 0 ? y * 0.8 : y * 0.25; palco.style.transform = `translate3d(0,${r}px,0) scale(${1 - trava(r / 1500, 0, 0.14)})`; d.style.setProperty("--fundo", String(1 - trava(r / 520, 0, 0.7))); }
});
function larga(e: PointerEvent): void {
  if (!g || e.pointerId !== g.id) return;
  const { eixo, t, vx } = g, x = e.clientX - g.x, y = e.clientY - g.y, tempo = performance.now() - t;
  g = undefined;
  clearTimeout(segura);
  d.classList.remove("segura");
  if (eixo === "x") {
    const p = x < 0 ? 1 : -1, foi = e.type !== "pointercancel" && outra && (Math.abs(x) > L * 0.32 || Math.abs(vx) > 0.45) && Math.sign(vx || x) === Math.sign(x), de = trava((x / L) * (outra ? 1 : 0.25), -1, 1);
    if (foi) vira(p, de); else solta(de, 0, () => { outra?.remove(); outra = undefined; lado = 0; atual.style.transform = ""; segue("dedo"); });
    return;
  }
  if (eixo === "y") {
    if (y > 90 && e.type !== "pointercancel") { d.style.setProperty("--desce", `${y * 0.8}px`); return fecha(); }
    palco.animate([{ transform: palco.style.transform }, { transform: "none" }], { duration: calmo ? 0 : 260, easing: "cubic-bezier(.16,1,.3,1)" });
    palco.style.transform = ""; d.style.removeProperty("--fundo");
    segue("dedo");
    if (y < -60 && e.type !== "pointercancel") detalhe(lista()[n]!.itens[0]!.id);
    return;
  }
  segue("dedo");
  if (e.type === "pointercancel" || tempo > 380) return; // segurou: só pausou
  const r = atual.getBoundingClientRect();
  anda(e.clientX - r.left < r.width * 0.32 ? -1 : 1);
}
palco.addEventListener("pointerup", larga);
palco.addEventListener("pointercancel", larga);

/* ——— botões ——— */
function detalhe(id: string): void { para("ficha"); abreFicha(id); }
$("#ficha")!.addEventListener("fechou", () => { if (d.open) segue("ficha"); });
d.addEventListener("fechou", () => filme?.para());
d.addEventListener("sumiu", apaga);
/* a comanda e as etiquetas abrem por cima dos stories: eles esperam */
for (const id of ["comanda", "grupo"]) {
  $(`#${id}`)!.addEventListener("abriu", () => { if (d.open) para(id); });
  $(`#${id}`)!.addEventListener("fechou", () => { if (d.open) segue(id); });
}
document.addEventListener("comanda", () => { const b = d.open && $("[data-quero]", atual), q = d.open && lista()[n]; if (b && q) b.textContent = querer(q.itens[0]!); });
/** O hambúrguer do logo sobe que nem as reações. */
function festa(b: HTMLElement): void {
  if (calmo) return;
  const r = b.getBoundingClientRect();
  for (let k = 0; k < 9; k++) {
    const s = document.createElement("span");
    s.className = "st-festa";
    s.innerHTML = `<svg viewBox="430 895 222 185" fill="currentColor">${hamburguer}</svg>`;
    s.style.left = `${r.left + r.width * (0.2 + Math.random() * 0.6)}px`; s.style.top = `${r.top}px`;
    d.append(s);
    const dx = (Math.random() - 0.5) * 130, g1 = (Math.random() - 0.5) * 90, e = 0.6 + Math.random() * 0.9;
    void s.animate([{ transform: "translate(-50%,0) scale(.2)", opacity: 0 }, { transform: `translate(calc(-50% + ${dx * 0.4}px),-90px) scale(${e}) rotate(${g1 * 0.5}deg)`, opacity: 1, offset: 0.3 }, { transform: `translate(calc(-50% + ${dx}px),${-260 - Math.random() * 160}px) scale(${e * 0.8}) rotate(${g1}deg)`, opacity: 0 }], { duration: 900 + Math.random() * 600, delay: k * 42, easing: "cubic-bezier(.2,.7,.3,1)", fill: "both" }).finished.then(() => s.remove());
  }
}
d.addEventListener("click", (e) => {
  const b = (e.target as Element).closest<HTMLElement>("button");
  if (!b) return;
  const x = b.dataset;
  if ("pausa" in x) { const p = !parado.has("botao"); if (p) para("botao"); else segue("botao"); b.setAttribute("aria-label", p ? "Continuar" : "Pausar"); b.classList.toggle("pausado", p); }
  if (x["ficha"]) detalhe(x["ficha"]);
  if (x["quero"]) {
    const i = lista()[n]!.itens[0]!;
    if (precisaEscolher(i)) return detalhe(i.id);
    poe({ id: i.id, q: 1 }); // o bilhete que sobe mostra o que entrou e o total
    b.textContent = querer(i);
    festa(b);
  }
  if ("lista" in x) fecha(); // a página já está nesta parte, por baixo
  if (x["manda"]) { para("manda"); void manda(lista()[n]!.itens[0]!, b).finally(() => segue("manda")); }
  if (x["ra"]) { para("mesa"); void import("./ra.ts").then((m) => m.naMesa(x["ra"]!)).finally(() => setTimeout(segue, 1200, "mesa")); }
  if (x["passo"]) anda(Number(x["passo"]) as 1 | -1);
  if (x["vira"]) vira(Number(x["vira"]) as 1 | -1);
});
d.addEventListener("keydown", (e) => {
  if ($("dialog[open]:not(#stories)")) return;
  if (e.key === "ArrowRight") anda(1); else if (e.key === "ArrowLeft") anda(-1);
  else if (e.key === " " && e.target === d) { e.preventDefault(); $("[data-pausa]", atual)?.click(); }
});
document.addEventListener("visibilitychange", () => { if (d.open) { if (document.hidden) para("aba"); else segue("aba"); } });
addEventListener("resize", () => { if (d.open) mede(); });

/** No computador, os destaques vizinhos aparecem dos lados, menores. */
function arredores(): void {
  for (const p of [-1, 1] as const) {
    const b = $(`[data-vira="${p}"]`, d)!, k = categorias[c + p];
    b.hidden = !k;
    if (k) b.innerHTML = `<img src="${storyDe(quadros.get(k.id)![0]!.foto)}" width="1080" height="1920" loading="lazy" alt=""><span><img src="/selos/p/${k.id}.webp" width="132" height="132" alt="">${k.curto}</span>`;
  }
}

/** Leva a página, por baixo do story, para a parte que a pessoa está vendo: ao fechar, ela já está lá. */
function acompanha(): void {
  const el = document.getElementById(categorias[c]!.id);
  if (!el) return;
  el.scrollIntoView({ behavior: "instant", block: "start" });
  history.replaceState(history.state, "", `#${el.id}`);
  chegou(el.id);
}

/** Abre o destaque a partir do disco tocado. */
export async function abreStory(id: string, disco?: HTMLElement): Promise<void> {
  c = Math.max(0, categorias.findIndex((k) => k.id === id));
  n = 0;
  const b = disco ?? discos.get(id), r = $(".dq-disco", b ?? d)?.getBoundingClientRect();
  b?.classList.add("carregando");
  await Promise.race([carrega(lista()[0]!.foto), new Promise((ok) => setTimeout(ok, 1400))]);
  b?.classList.remove("carregando");
  if (d.open) return;
  d.style.setProperty("--cx", `${r ? r.left + r.width / 2 : innerWidth / 2}px`);
  d.style.setProperty("--cy", `${r ? r.top + r.height / 2 : innerHeight / 2}px`);
  d.style.removeProperty("--desce"); d.style.removeProperty("--fundo"); palco.style.transform = "";
  parado = new Set(); d.classList.remove("parado", "segura", "esperando");
  outra?.remove(); outra = undefined; lado = 0; virando = false;
  palco.replaceChildren();
  abre("stories");
  mede();
  atual = face(categorias[c]!);
  palco.append(atual);
  arredores();
  ensina();
  void toca();
  setTimeout(() => { if (d.open && !d.classList.contains("saindo")) acompanha(); }, calmo ? 0 : 420); // depois que o story cobriu a tela
}

/* ——— na primeira vez, os gestos aparecem escritos em cima da foto ——— */
const GESTOS = "mamadi-gestos";
function ensina(): void {
  let ja = calmo;
  try { ja ||= !!localStorage.getItem(GESTOS); localStorage.setItem(GESTOS, "1"); } catch { ja = true; }
  if (ja) return;
  const verbo = matchMedia("(pointer: fine)").matches ? "Clica" : "Toca", m = document.createElement("div");
  m.className = "st-gestos";
  m.innerHTML = `<p>${verbo} aqui<br>pra voltar</p><p>${verbo} aqui<br>pra passar</p>`;
  palco.append(m);
  para("gestos");
  const some = () => {
    clearTimeout(t);
    palco.removeEventListener("pointerdown", some, true);
    segue("gestos");
    void m.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" }).finished.finally(() => m.remove());
  };
  const t = setTimeout(some, 2600);
  palco.addEventListener("pointerdown", some, true);
  d.addEventListener("fechou", () => { clearTimeout(t); m.remove(); }, { once: true });
}
d.addEventListener("fechou", () => {
  vez++; barra?.cancel(); g = undefined;
  // encolhe de volta para a bolinha da parte em que a pessoa parou; o topo já trocou para ela
  acompanha();
  const b = discos.get(categorias[c]!.id), rola = b?.closest("ul");
  if (b && rola) { const r = b.getBoundingClientRect(), k = rola.getBoundingClientRect(); rola.scrollBy({ left: r.left + r.width / 2 - k.left - k.width / 2, behavior: "instant" }); }
  const r = $(".dq-disco", b ?? d)?.getBoundingClientRect();
  if (r && r.bottom > 0 && r.top < innerHeight) { d.style.setProperty("--cx", `${r.left + r.width / 2}px`); d.style.setProperty("--cy", `${r.top + r.height / 2}px`); }
});
