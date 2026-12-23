export type CatId =
  | "lanches" | "pratos" | "porcoes" | "tabuas"
  | "cervejas" | "copao" | "drinks" | "divas" | "doses" | "prontos" | "sem-alcool";

export type Marca = "promo" | "compartilhar" | "da-casa" | "novo" | "sem-alcool" | "fds" | "domingo" | "serve2" | "vegano";

export interface Categoria {
  id: CatId;
  grupo: "comer" | "beber";
  /** nome por extenso, usado em títulos e para leitores de tela */
  nome: string;
  /** nome curto: vai na faixa vermelha do selo e na régua de categorias */
  curto: string;
  /** palavra que corre no arco do selo (no logo original é "Burger") */
  arco: string;
  /** a frase da Mamadi: [linha creme, linha laranja] */
  frase: [string, string];
  /** blocos com foto única e lista tipográfica (cervejas, doses...) */
  lista?: boolean;
}

export interface Item {
  id: string;
  cat: CatId;
  nome: string;
  /** centavos */
  preco?: number;
  variantes?: { nome: string; preco: number }[];
  un?: string;
  desc?: string;
  /** finalização dos drinks Divas */
  topo?: string;
  opcoes?: { nome: string; itens: string[] }[];
  marcas?: Marca[];
  diva?: { artista: string; gancho: string };
  /** arquivo em /fotos (sem extensão) */
  foto: string;
  /** quando existir, o vídeo curto em looping toma o lugar da foto: /videos/<nome>.mp4 */
  video?: string;
  /** modelo em /3d para ver na mesa: só quando o nome é diferente do nome da foto. `false` = item sem modelo */
  ra?: string | false;
  /** preço que não estava no cardápio mais recente: confirmar com a casa */
  confirmar?: true;
  /** palavras de busca, separadas por "|" */
  palavras: string;
}
