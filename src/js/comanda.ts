import { itemPorId } from "../dados/cardapio.ts";
import type { Item } from "../dados/tipos.ts";
import { $, calmo } from "./comum.ts";

/* Comanda: lista de papel que a mesa monta no celular. Fica só neste aparelho; não é pedido. */

export interface Linha { id: string; v?: number; op?: string[]; q: number }
const CHAVE = "mamadi-comanda";
let linhas: Linha[] = [];
let pessoas = 1;
try { linhas = (JSON.parse(localStorage.getItem(CHAVE) ?? "[]") as Linha[]).filter((l) => itemPorId.has(l.id) && l.q > 0); } catch { linhas = []; }

export const precoLinha = (i: Item, v?: number) => i.variantes?.[v ?? 0]?.preco ?? i.preco ?? 0;
const real = (c: number) => `R$ ${(c / 100).toFixed(2).replace(".", ",")}`;
const total = () => linhas.reduce((s, l) => s + precoLinha(itemPorId.get(l.id)!, l.v) * l.q, 0);
const guarda = () => { try { localStorage.setItem(CHAVE, JSON.stringify(linhas)); } catch { /* aba privada */ } };
const mesma = (a: Linha, b: Linha) => a.id === b.id && (a.v ?? 0) === (b.v ?? 0) && (a.op ?? []).join() === (b.op ?? []).join();

export function poe(l: Linha): void {
  const ja = linhas.find((x) => mesma(x, l));
  if (ja) ja.q += l.q; else linhas.push(l);
  guarda(); desenha();
  const p = $("#mesa-pilula")!;
  p.classList.remove("pula"); void p.offsetWidth; p.classList.add("pula");
  if (!calmo) navigator.vibrate?.(18);
}

const mais = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>`;
const menos = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 12h14"/></svg>`;

function desenha(): void {
  const n = linhas.reduce((s, l) => s + l.q, 0), t = total();
  const p = $("#mesa-pilula")!;
  p.hidden = !n;
  p.setAttribute("aria-label", `Comanda com ${n} ${n === 1 ? "item" : "itens"}, total ${real(t)}`);
  $(".mp-n", p)!.textContent = `${n} na comanda`;
  $(".mp-t", p)!.textContent = real(t);
  $("#np-itens")!.innerHTML = linhas.length
    ? linhas.map((l, k) => { const i = itemPorId.get(l.id)!; const det = [i.variantes?.[l.v ?? 0]?.nome, ...(l.op ?? [])].filter(Boolean).join(", "); return `<li><span class="np-q"><button type="button" data-muda="-1" data-k="${k}" aria-label="Tirar um ${i.nome}">${menos}</button><b>${l.q}</b><button type="button" data-muda="1" data-k="${k}" aria-label="Mais um ${i.nome}">${mais}</button></span><span>${i.nome}${det ? `<small>${det}</small>` : ""}</span><span>${(precoLinha(i, l.v) * l.q / 100).toFixed(2).replace(".", ",")}</span></li>`; }).join("")
    : `<li class="np-vazia">Tá vazia. Bora?</li>`;
  $("#np-total")!.textContent = real(t);
  $("#np-n")!.textContent = String(pessoas);
  $("#np-cada")!.textContent = pessoas > 1 ? `${real(Math.ceil(t / pessoas))} cada` : "";
  $("#np-racha")!.hidden = !n;
}

export function liga(): void {
  const d = $("#comanda")!;
  desenha();
  d.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    if (!b) return;
    if (b.dataset["muda"]) { const l = linhas[Number(b.dataset["k"])]; if (l) { l.q += Number(b.dataset["muda"]); linhas = linhas.filter((x) => x.q > 0); guarda(); desenha(); } }
    if (b.dataset["racha"]) { pessoas = Math.min(30, Math.max(1, pessoas + Number(b.dataset["racha"]))); desenha(); }
    if (b.id === "np-limpa") { linhas = []; pessoas = 1; guarda(); desenha(); }
    if (b.id === "np-mostra") { const m = d.classList.toggle("mostrando"); b.textContent = m ? "Voltar" : "Mostrar pra equipe"; }
  });
  d.addEventListener("fechou", () => { d.classList.remove("mostrando"); $("#np-mostra")!.textContent = "Mostrar pra equipe"; });
  addEventListener("storage", (e) => { if (e.key === CHAVE) { try { linhas = JSON.parse(e.newValue ?? "[]") as Linha[]; } catch { linhas = []; } desenha(); } });
}
