import { miniDe } from "../dados/arquivos.ts";
import { itemPorId } from "../dados/cardapio.ts";
import { fav, icone, precisaEscolher, precoDe } from "../paginas/pecas.ts";
import { $, $$, calmo } from "./comum.ts";
import { conta, escolher, poe } from "./comanda.ts";

/* Favoritos: o coração guarda o item neste aparelho, para a pessoa ver depois. O mais recente vem primeiro. */

const CHAVE = "mamadi-favoritos";
const le = (t: string | null) => { try { return (JSON.parse(t ?? "[]") as string[]).filter((x) => itemPorId.has(x)); } catch { return []; } };
let lista: string[] = [];
try { lista = le(localStorage.getItem(CHAVE)); } catch { /* aba privada */ }

export const guardado = (id: string) => lista.includes(id);

/** Acende os corações desta parte da página e o número no coração de cima. */
export function pinta(r: ParentNode = document): void {
  $$("[data-fav]", r).forEach((b) => b.setAttribute("aria-pressed", String(guardado(b.dataset["fav"]!))));
  $$("[data-fav-n]").forEach((b) => { b.textContent = lista.length ? String(lista.length) : ""; });
  $$(".ver-fav").forEach((b) => { b.classList.toggle("tem", !!lista.length); b.setAttribute("aria-label", lista.length ? `Seus favoritos: ${lista.length}` : "Seus favoritos"); });
}

function troca(b: HTMLElement): void {
  const id = b.dataset["fav"]!, sim = !guardado(id);
  lista = sim ? [id, ...lista] : lista.filter((x) => x !== id);
  try { localStorage.setItem(CHAVE, JSON.stringify(lista)); } catch { /* aba privada */ }
  if (!sim || calmo) return pinta();
  // o coração salta e uma cópia voa até o coração do menu de cima: dá para ver onde o item foi parar
  $("svg", b)!.animate([{ transform: "scale(.6)" }, { transform: "scale(1.35)", offset: 0.4 }, { transform: "none" }], { duration: 420, easing: "ease-out" });
  navigator.vibrate?.(12);
  const alvo = b.closest("dialog") ? undefined : $$(".ver-fav").find((x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < 120 && getComputedStyle(x).visibility === "visible"; });
  if (!alvo) return pinta();
  b.setAttribute("aria-pressed", "true");
  const de = b.getBoundingClientRect(), para = alvo.getBoundingClientRect(), v = document.createElement("i");
  v.className = "fav-voa";
  v.innerHTML = icone.coracao;
  v.style.left = `${de.left + de.width / 2}px`; v.style.top = `${de.top + de.height / 2}px`;
  document.body.append(v);
  const x = para.left + para.width / 2 - de.left - de.width / 2, y = para.top + para.height / 2 - de.top - de.height / 2;
  void v.animate([{ transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { transform: `translate(calc(-50% + ${x * 0.35}px), calc(-50% + ${y * 0.5 - 46}px)) scale(1.5)`, opacity: 1, offset: 0.45 }, { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(.8)`, opacity: 0.9 }], { duration: 560, easing: "cubic-bezier(.5,0,.3,1)" }).finished.finally(() => {
    v.remove(); pinta();
    alvo.animate([{ transform: "scale(1)" }, { transform: "scale(1.3)", offset: 0.4 }, { transform: "none" }], { duration: 380, easing: "ease-out" });
  });
}

/* ——— a folha dos favoritos ——— */
function desenha(): void {
  const tem = lista.length > 0;
  $("#fv-lista")!.innerHTML = lista.map((id) => {
    const i = itemPorId.get(id)!;
    return `<li><a href="#${id}" data-item="${id}"><img src="${miniDe(i.foto)}" width="264" height="330" loading="lazy" alt=""><span><b>${i.nome}</b>${precoDe(i)}</span></a>${fav(i, true)}<button class="fv-mais" type="button" data-poe="${id}" aria-label="${precisaEscolher(i) ? "Escolher" : "Adicionar na comanda"}: ${i.nome}">${icone.mais}</button></li>`;
  }).join("");
  $("#fv-lista")!.hidden = !tem;
  $("#fv-vazia")!.hidden = tem;
  pe();
}
/** Rodapé com o resumo da comanda, para quem está adicionando direto dos favoritos. */
function pe(): void {
  const c = conta();
  $("#fv-pe")!.hidden = !c.n;
  $("#fv-n")!.textContent = `${c.itens} na comanda`; $("#fv-t")!.textContent = c.valor;
}

let ligado = false;
export function liga(): void {
  if (ligado) return;
  ligado = true;
  pinta();
  document.addEventListener("click", (e) => { const b = (e.target as Element).closest<HTMLElement>("[data-fav]"); if (b) troca(b); });
  const d = $<HTMLDialogElement>("#favoritos")!;
  d.addEventListener("abriu", desenha);
  d.addEventListener("click", (e) => {
    const b = (e.target as Element).closest<HTMLElement>("button");
    if (b?.id === "fv-bora") escolher();
    const id = b?.dataset["poe"];
    if (!b || !id) return;
    if (precisaEscolher(itemPorId.get(id)!)) { $<HTMLAnchorElement>(`a[data-item="${id}"]`, d)?.click(); return; }
    poe({ id, q: 1 });
    b.innerHTML = icone.certo; b.classList.add("foi");
    setTimeout(() => { b.innerHTML = icone.mais; b.classList.remove("foi"); }, 1300);
  });
  document.addEventListener("comanda", () => { if (d.open) pe(); });
  addEventListener("storage", (e) => { if (e.key === CHAVE) { lista = le(e.newValue); pinta(); if (d.open) desenha(); } });
  if (d.open) desenha(); // abriram antes deste código chegar
}
