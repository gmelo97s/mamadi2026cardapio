import { itensDa } from "./cardapio.ts";
import type { CatId, Item } from "./tipos.ts";
import medidas from "./quadros.json" with { type: "json" };

/*
 * Os quadros de cada destaque: uma foto em pé (1080 x 1920) por item.
 * Itens com a mesma foto (os litrões, por exemplo) dividem um quadro só, com a lista de nomes e preços.
 * quadros.json diz onde o prato está em cada foto, para o nome encostar atrás dele.
 */
export interface Quadro { foto: string; itens: Item[]; titulo: string }
/**
 * nome: altura em que o nome termina (0 a 1), já encostado atrás do prato sem esconder letra.
 * inteira: foto com gente, que aparece sem nada na frente; o nome vai embaixo.
 * faixa: só em item com vídeo; de que altura a que altura a comida pode passar na frente do nome (o recorte vai dentro do vídeo).
 */
export interface Medida { nome: number; inteira?: true; faixa?: [number, number] }

/** Cada destaque tem o seu jeito de mostrar o preço: faixa do logo, selo redondo ou papel da comanda. */
export type Modelo = "faixa" | "selo" | "papel";
export const modelos: Record<CatId, Modelo> = { lanches: "faixa", pratos: "papel", porcoes: "faixa", tabuas: "selo", divas: "selo", drinks: "faixa", copao: "selo", cervejas: "papel", doses: "papel", prontos: "selo", "sem-alcool": "faixa" };

const juntos: Record<string, string> = { litrao: "O litrão", "litrao-3": "Leva três", "garrafa-600": "Garrafa 600" };

/** Na ordem do cardápio, mas quem tem vídeo abre o destaque. */
export function quadrosDa(c: CatId): Quadro[] {
  const l: Quadro[] = [];
  for (const i of itensDa(c)) {
    const u = l.find((q) => q.foto === i.foto); // mesmo que um item com foto própria fique no meio do grupo
    if (u) { u.itens.push(i); u.titulo = juntos[i.foto] ?? u.titulo; } else l.push({ foto: i.foto, itens: [i], titulo: i.nome });
  }
  const filmado = (q: Quadro) => Number(!!q.itens[0]!.video);
  return l.sort((a, b) => filmado(b) - filmado(a));
}
export const medida = (foto: string): Medida => (medidas as unknown as Record<string, Medida>)[foto] ?? { nome: 0.4 };
