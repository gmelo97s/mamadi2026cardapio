import { links } from "./casa.ts";

/*
 * Avaliação dentro das regras do Google.
 * Qualquer nota vê os dois caminhos, com o mesmo tamanho e o mesmo esforço. A nota só muda a ordem:
 * até 3, o WhatsApp da casa vem primeiro; 4 ou 5, o Google vem primeiro.
 * Esconder o Google de quem deu nota baixa, ou dar brinde por avaliação, é proibido e derruba a ficha:
 * https://support.google.com/contributionpolicy/answer/7400114
 */
export type Destino = "google" | "whats";
export const ordem = (nota: number): [Destino, Destino] => (nota <= 3 ? ["whats", "google"] : ["google", "whats"]);

export const reacao = [
  { fala: "", humor: "riso" },
  { fala: "Eita. Me conta.", humor: "triste" },
  { fala: "Eita. Me conta.", humor: "triste" },
  { fala: "O que faltou?", humor: "reta" },
  { fala: "Boa! E aí?", humor: "sorriso" },
  { fala: "Aí sim, meus Mamores!", humor: "riso" },
] as const;

export function mensagem(nota: number, texto = ""): string {
  const t = texto.trim();
  return `Oi, Mamadi! Minha nota: ${nota} de 5.${t ? `\n\n${t}` : ""}`;
}
export const linkWhats = (nota: number, texto = "") => links.whats(mensagem(nota, texto));
