import { px } from "./comum.ts";

/*
 * Forma líquida: dois retângulos de canto redondo que se juntam ou se separam que nem gota.
 * Serve à barra de baixo (os botões Comer e Beber se fundem) e ao carrossel da casa (um cartão se divide em dois).
 *   junta = -1  separados, cada um com seu canto redondo
 *   junta =  0  as barrigas encostam uma na outra
 *   junta =  1  um retângulo só
 */
export interface Caixa { x: number; y: number; l: number; a: number; r: number }

/* Um lado do retângulo. "s" é o sentido em que ele olha: 1 para a direita, -1 para a esquerda. Desce de cima até embaixo, ou sobe. */
function lado(c: Caixa, meio: number, junta: number, s: 1 | -1, sobe = false): string {
  const xi = s > 0 ? c.x + c.l : c.x, m = c.y + c.a / 2, y = (v: number) => px(sobe ? 2 * m - v : v), fim = c.y + c.a;
  if (junta <= 0) {
    const b = Math.abs(meio - xi) * (1 + junta) ** 1.6 * s, r = c.r, h = c.a / 2 - r;
    return `H${px(xi - r * s)}Q${px(xi)} ${y(c.y)} ${px(xi)} ${y(c.y + r)}C${px(xi)} ${y(c.y + r + h * 0.55)} ${px(xi + b)} ${y(m - h * 0.34)} ${px(xi + b)} ${y(m)}S${px(xi)} ${y(fim - r - h * 0.55)} ${px(xi)} ${y(fim - r)}Q${px(xi)} ${y(fim)} ${px(xi - r * s)} ${y(fim)}`;
  }
  const r = c.r * (1 - junta), k = (c.a / 2) * junta, h = c.a / 2 - k - r, w = meio - xi;
  return `H${px(xi - r * s)}Q${px(xi)} ${y(c.y)} ${px(xi)} ${y(c.y + r)}C${px(xi)} ${y(c.y + r + h * 0.7)} ${px(xi + w * 0.3)} ${y(m - k)} ${px(meio)} ${y(m - k)}V${y(m + k)}C${px(xi + w * 0.3)} ${y(m + k)} ${px(xi)} ${y(fim - r - h * 0.7)} ${px(xi)} ${y(fim - r)}Q${px(xi)} ${y(fim)} ${px(xi - r * s)} ${y(fim)}`;
}
/** Uma fatia, com um vizinho de cada lado: onde fica o encontro com cada um e quanto estão juntos (-1 é não ter vizinho). */
export const fatia = (c: Caixa, meioE: number, juntaE: number, meioD: number, juntaD: number): string => `M${px(c.x + c.l / 2)} ${px(c.y)}${lado(c, meioD, juntaD, 1)}${lado(c, meioE, juntaE, -1, true)}Z`;
export const placa = (c: Caixa): string => fatia(c, 0, -1, 0, -1);
export const gota = (e: Caixa, d: Caixa, junta: number): string => { const meio = (e.x + e.l + d.x) / 2; return fatia(e, 0, -1, meio, junta) + fatia(d, meio, junta, 0, -1); };
