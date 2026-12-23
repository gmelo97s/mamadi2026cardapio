import { miniDe } from "../dados/arquivos.ts";
import { itemPorId } from "../dados/cardapio.ts";
import type { Item } from "../dados/tipos.ts";
import { icone, reais } from "../paginas/pecas.ts";
import { $, $$, abre, calmo, fechaTudo, folha, vai } from "./comum.ts";

/*
 * Comanda: a lista que a mesa monta no celular. Fica só neste aparelho; não é pedido.
 * Depois de adicionar, a pessoa sempre vê o que entrou e quanto deu:
 *   bilhete  o papel que sobe na hora, com a foto, o nome e o preço (vale por cima de qualquer folha e dos stories)
 *   tira     o papel que fica saindo de trás da barra, com quantos itens e o total
 *   folha    a comanda inteira, com fotos, quantidades, total e a conta dividida
 */

export interface Linha { id: string; v?: number; op?: string[]; q: number }
const CHAVE = "mamadi-comanda";
const limpa = (l: Linha[]) => l.filter((x) => itemPorId.has(x.id) && x.q > 0);
const le = (t: string | null) => { try { return limpa(JSON.parse(t ?? "[]") as Linha[]); } catch { return []; } };
let linhas: Linha[] = [], antes: Linha[] = [], pessoas = 1;
try { linhas = le(localStorage.getItem(CHAVE)); } catch { /* aba privada */ }

export const precoLinha = (i: Item, v?: number) => i.variantes?.[v ?? 0]?.preco ?? i.preco ?? 0;
const real = (c: number) => `R$ ${reais(c)}`;
const guarda = () => { try { localStorage.setItem(CHAVE, JSON.stringify(linhas)); } catch { /* aba privada */ } };
const mesma = (a: Linha, b: Linha) => a.id === b.id && (a.v ?? 0) === (b.v ?? 0) && (a.op ?? []).join() === (b.op ?? []).join();
const detalhe = (l: Linha) => [itemPorId.get(l.id)!.variantes?.[l.v ?? 0]?.nome, ...(l.op ?? [])].filter(Boolean).join(", ");

/** Quantos itens, quanto deu e os dois por extenso. */
export function conta(): { n: number; total: number; itens: string; valor: string } {
  const n = linhas.reduce((s, l) => s + l.q, 0), total = linhas.reduce((s, l) => s + precoLinha(itemPorId.get(l.id)!, l.v) * l.q, 0);
  return { n, total, itens: `${n} ${n === 1 ? "item" : "itens"}`, valor: real(total) };
}
/** Quantos deste item já estão na comanda. */
export const quantosDe = (id: string) => linhas.reduce((s, l) => s + (l.id === id ? l.q : 0), 0);

export function poe(l: Linha): void {
  const ja = linhas.find((x) => mesma(x, l));
  if (ja) ja.q += l.q; else linhas.push({ ...l });
  guarda(); desenha();
  bilhete(l);
  if (!calmo) navigator.vibrate?.(18);
}

/* ——— o bilhete que sobe quando entra alguma coisa ——— */
let papel: HTMLElement | undefined, tempo = 0;
function bilhete(l: Linha): void {
  const i = itemPorId.get(l.id)!, det = detalhe(l), c = conta();
  if (!papel) {
    papel = document.createElement("div");
    papel.className = "bilhete-novo";
    papel.setAttribute("popover", "manual");
    papel.setAttribute("role", "status");
    papel.addEventListener("click", () => { some(); abre("comanda"); });
  }
  // sem a tira de baixo na tela (stories, primeira tela), o próprio bilhete mostra o total
  const frente = folha(), semTira = frente ? frente.id !== "favoritos" : !!$("#doca.no-hero");
  papel.innerHTML = `<button type="button" class="bn"><img src="${miniDe(i.foto)}" width="264" height="330" alt=""><b class="bn-tit">Tá na comanda!</b><span class="bn-nome">${l.q} × ${i.nome}${det ? ` <small>${det}</small>` : ""}</span><em>${reais(precoLinha(i, l.v) * l.q)}</em>${semTira ? `<span class="bn-total"><span>Total: ${c.valor}</span><span>Ver comanda</span></span>` : ""}</button>`;
  papel.classList.remove("some");
  (frente ?? document.body).append(papel); // fora da folha da frente o toque nele não funcionaria
  if ("showPopover" in papel) { if (papel.matches(":popover-open")) papel.hidePopover(); papel.showPopover(); }
  papel.classList.toggle("coberto", !!frente || semTira);
  // sobe de trás do que está no pé da folha: os botões do story ou o resumo dos favoritos
  const chao = frente && $$(".st-pe, .fv-pe:not([hidden])", frente).at(-1)?.getBoundingClientRect();
  papel.style.bottom = chao ? `${Math.round(innerHeight - chao.top) + (frente.id === "favoritos" ? -3 : 8)}px` : "";
  papel.style.left = chao ? `${chao.left + chao.width / 2}px` : "";
  papel.classList.add("vem");
  clearTimeout(tempo);
  tempo = window.setTimeout(some, 4600);
}
function some(): void {
  clearTimeout(tempo);
  if (!papel?.classList.contains("vem")) return;
  papel.classList.remove("vem");
  papel.classList.add("some");
  tempo = window.setTimeout(() => { if ("hidePopover" in papel! && papel!.matches(":popover-open")) papel!.hidePopover(); papel!.classList.remove("some"); }, calmo ? 0 : 260);
}

/* ——— a folha e a tira ——— */
function desenha(): void {
  const c = conta(), tem = c.n > 0;
  // a tira na barra de baixo
  const doca = $("#doca"), tira = $("#tira");
  document.documentElement.classList.toggle("tem-comanda", tem);
  if (doca && tira) {
    doca.classList.toggle("tem", tem);
    tira.tabIndex = tem ? 0 : -1;
    if (tem) { // esvaziou: o papel desce com o que tinha escrito, sem piscar um zero
      $("#tira-n")!.textContent = c.itens; $("#tira-t")!.textContent = c.valor;
      tira.setAttribute("aria-label", `Ver a comanda: ${c.itens}, total ${c.valor}`);
    }
  }
  $$("[data-comanda-n]").forEach((b) => { b.textContent = tem ? String(c.n) : ""; });
  // a folha
  $("#np-sub")!.textContent = tem ? c.itens : "";
  $("#np-itens")!.innerHTML = linhas.map((l, k) => {
    const i = itemPorId.get(l.id)!, det = detalhe(l), v = precoLinha(i, l.v);
    return `<li><img src="${miniDe(i.foto)}" width="264" height="330" alt=""><div class="np-nome"><span class="np-vezes">${l.q} × </span>${i.nome}${det ? `<small>${det}</small>` : ""}</div><b class="np-valor">${reais(v * l.q)}</b>
<span class="np-q"><button type="button" data-muda="-1" data-k="${k}" aria-label="${l.q === 1 ? "Tirar da comanda" : "Menos um"}: ${i.nome}">${l.q === 1 ? icone.lixo : icone.menos}</button><b>${l.q}</b><button type="button" data-muda="1" data-k="${k}" aria-label="Mais um: ${i.nome}">${icone.mais}</button></span>${l.q > 1 ? `<small class="np-un">${reais(v)} cada</small>` : ""}</li>`;
  }).join("");
  $("#np-total")!.textContent = c.valor;
  $("#np-n")!.textContent = String(pessoas);
  $("#np-cada")!.textContent = pessoas > 1 ? `${real(Math.ceil(c.total / pessoas))} cada` : "";
  for (const id of ["np-itens", "np-conta", "np-aviso", "np-acoes"]) $(`#${id}`)!.hidden = !tem;
  for (const id of ["np-vazia", "np-acoes-vazia"]) $(`#${id}`)!.hidden = tem;
  $("#np-desfaz")!.hidden = !antes.length;
  document.dispatchEvent(new CustomEvent("comanda"));
}

/** O resumo em texto, para mandar para quem está na mesa. */
const texto = () => `Comanda no Mamadi Food\n${linhas.map((l) => { const d = detalhe(l); return `${l.q}x ${itemPorId.get(l.id)!.nome}${d ? ` (${d})` : ""}: ${real(precoLinha(itemPorId.get(l.id)!, l.v) * l.q)}`; }).join("\n")}\nTotal: ${conta().valor}`;
async function manda(b: HTMLElement): Promise<void> {
  try {
    if (navigator.share) return await navigator.share({ text: texto() });
    await navigator.clipboard.writeText(texto());
    const s = $("span", b)!;
    s.textContent = "Copiado!";
    setTimeout(() => { s.textContent = "Mandar"; }, 1400);
  } catch { /* desistiu */ }
}

/** "Mostrar pra equipe": letra grande, sem botões, e a tela não apaga enquanto alguém anota. */
let acesa: { release(): Promise<void> } | undefined;
function mostra(sim: boolean): void {
  $("#comanda")!.classList.toggle("mostrando", sim);
  $("#np-mostra")!.textContent = sim ? "Voltar" : "Mostrar pra equipe";
  if (sim) void navigator.wakeLock?.request("screen").then((w) => { acesa = w; }).catch(() => {});
  else { void acesa?.release().catch(() => {}); acesa = undefined; }
}

let ligada = false;
export function liga(): void {
  if (ligada) return;
  ligada = true;
  const d = $("#comanda")!;
  desenha();
  d.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset["muda"]) {
      const k = Number(b.dataset["k"]), l = linhas[k];
      if (!l) return;
      antes = linhas.length === 1 && l.q === 1 && b.dataset["muda"] === "-1" ? structuredClone(linhas) : [];
      l.q += Number(b.dataset["muda"]);
      linhas = limpa(linhas); guarda(); desenha();
      $(`#np-itens li:nth-child(${k + 1}) [data-muda="${b.dataset["muda"]}"]`)?.focus({ preventScroll: true }); // a lista foi refeita: o foco continua no mesmo botão
    }
    if (b.dataset["racha"]) { pessoas = Math.min(30, Math.max(1, pessoas + Number(b.dataset["racha"]))); desenha(); }
    if (b.id === "np-limpa") { antes = linhas; linhas = []; pessoas = 1; guarda(); desenha(); }
    if (b.id === "np-desfaz") { linhas = antes; antes = []; guarda(); desenha(); }
    if (b.id === "np-manda") void manda(b);
    if (b.id === "np-mostra") mostra(!d.classList.contains("mostrando"));
    if (b.id === "np-bora") escolher();
  });
  d.addEventListener("abriu", some);
  d.addEventListener("sumiu", () => { mostra(false); antes = []; $("#np-desfaz")!.hidden = true; });
  addEventListener("storage", (e) => { if (e.key === CHAVE) { linhas = le(e.newValue); desenha(); } });
}

/** Fecha tudo e leva para os itens; quem já está no meio do cardápio fica onde está. */
export function escolher(): void { fechaTudo(() => { const p = document.documentElement.dataset["parte"]; if (p !== "comer" && p !== "beber") vai("lanches"); }); }
