import { linkWhats, ordem, reacao } from "../dados/avaliacao.ts";
import { $, $$, calmo, humor } from "./comum.ts";
import { escuta, relato, temVoz } from "./ouvido.ts";

/* Estrelas, a Mamadi reagindo e os dois caminhos. As regras (e por que elas são assim) estão em dados/avaliacao.ts. */

export function ligaNota(): void {
  const estrelas = $$<HTMLButtonElement>("#nota-estrelas button"), passo = $("#nota-passo")!, fala = $("#nota-fala")!, texto = $<HTMLTextAreaElement>("#nota-texto")!;
  const google = $<HTMLAnchorElement>("#nota-google")!, zap = $<HTMLAnchorElement>("#nota-whats")!, cara = $(".nota-mascote"), mic = $("#nota-mic")!;
  let nota = 0;
  const pinta = (n: number) => estrelas.forEach((e, k) => e.classList.toggle("cheia", k < n));
  const mensagem = () => { zap.href = linkWhats(nota, texto.value); };

  estrelas.forEach((b, k) => {
    b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") pinta(k + 1); });
    b.addEventListener("click", () => {
      nota = k + 1;
      pinta(nota);
      estrelas.forEach((x) => x.setAttribute("aria-checked", String(x === b)));
      passo.hidden = false;
      humor(cara, reacao[nota]!.humor);
      fala.textContent = reacao[nota]!.fala;
      const [primeiro, segundo] = ordem(nota).map((d) => (d === "google" ? google : zap));
      segundo!.before(primeiro!);
      mensagem();
      if (!calmo) passo.animate([{ opacity: 0, transform: "translateY(24px)" }, { opacity: 1, transform: "none" }], { duration: 480, easing: "cubic-bezier(.16,1,.3,1)" });
      passo.scrollIntoView({ behavior: calmo ? "instant" : "smooth", block: "nearest" });
    });
  });
  $("#nota-estrelas")!.addEventListener("pointerleave", () => pinta(nota));
  texto.addEventListener("input", mensagem);
  // o texto que a pessoa escreveu vai para a área de transferência: é só colar no Google
  google.addEventListener("click", () => { const t = texto.value.trim(); if (t) void navigator.clipboard?.writeText(t).then(() => { fala.textContent = "Copiei. É só colar."; }).catch(() => {}); });

  let para: (() => void) | undefined;
  mic.addEventListener("click", () => {
    if (para) { para(); return; }
    if (!temVoz()) { texto.focus(); return; }
    const antes = texto.value ? `${texto.value.trim()} ` : "";
    const acaba = () => { para = undefined; mic.classList.remove("ouvindo"); humor(cara, reacao[nota]!.humor); mensagem(); };
    para = escuta({ comecou: () => { mic.classList.add("ouvindo"); humor(cara, "o"); }, parcial: (t) => { texto.value = antes + t; }, fim: ([t]) => { texto.value = antes + t; acaba(); }, erro: () => { acaba(); texto.focus(); } }, relato);
  });
}
