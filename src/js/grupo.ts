import { miniDe } from "../dados/arquivos.ts";
import { etiquetaPorId, etiquetas, etiquetasDe, nomeEm, quemTem } from "../dados/etiquetas.ts";
import { cartaz, precoDe } from "../paginas/pecas.ts";
import { $, abre, calmo, fecha } from "./comum.ts";
import { abreFicha } from "./ficha.ts";

/* Etiquetas: tocar em "Promo", "Vegano" ou "Com bacon" abre todo mundo que tem a ver, com as outras etiquetas para continuar passeando. */
const d = $<HTMLDialogElement>("#grupo")!, nome = $("#gr-nome")!, outras = $("#gr-outras")!, lista = $("#gr-lista")!;

function monta(id: string): void {
  const e = etiquetaPorId.get(id)!, l = quemTem(id);
  d.dataset["etiqueta"] = id;
  nome.innerHTML = `${cartaz("h2", [e.titulo[0], `<em>${e.titulo[1]}</em>`], { risco: false, classe: "ja" })}<p>${l.length} ${l.length === 1 ? "item" : "itens"}</p>`;
  // as vizinhas: etiquetas que estes mesmos itens também têm, das mais comuns para as menos
  const conta = new Map<string, number>();
  for (const i of l) for (const x of etiquetasDe(i)) if (x.id !== id) conta.set(x.id, (conta.get(x.id) ?? 0) + 1);
  const perto = [...conta].sort((a, b) => b[1] - a[1]).map(([x]) => x), resto = etiquetas.map((x) => x.id).filter((x) => x !== id && !conta.has(x));
  outras.innerHTML = [...perto, ...resto].slice(0, 9).map((x) => { const y = etiquetaPorId.get(x)!; return `<button class="marca marca--${x}" type="button" data-etiqueta="${x}">${y.nome}</button>`; }).join("");
  outras.scrollLeft = 0;
  lista.innerHTML = l.map((i, n) => `<li style="--n:${Math.min(n, 9)}"><a href="#${i.id}" data-item="${i.id}"><img src="${miniDe(i.foto)}" width="264" height="330" alt=""><span><b>${i.nome}</b>${e.em?.[i.id] ? `<small>${nomeEm(e, i)}</small>` : i.desc ? `<small>${i.desc}</small>` : ""}</span>${precoDe(i)}</a></li>`).join("");
  d.scrollTop = 0;
}

export function abreGrupo(id: string): void {
  if (!etiquetaPorId.has(id)) return;
  if (d.open && !d.classList.contains("saindo")) {
    monta(id);
    if (!calmo) nome.animate([{ transform: "translateX(-26px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.16,1,.3,1)" });
    return;
  }
  monta(id);
  abre("grupo");
}
/** Item escolhido na folha: se ela abriu por cima de uma ficha, a ficha troca por baixo e a folha sai da frente. */
export function escolheNoGrupo(id: string): void {
  const embaixo = $<HTMLDialogElement>("#ficha")!.open;
  abreFicha(id);
  if (embaixo) fecha();
}
