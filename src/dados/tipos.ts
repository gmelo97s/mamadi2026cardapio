export type CatId =
  | "lanches" | "pratos" | "porcoes" | "tabuas"
  | "cervejas" | "copao" | "drinks" | "divas" | "doses" | "prontos" | "sem-alcool";

export type Marca = "promo" | "compartilhar" | "da-casa" | "novo" | "sem-alcool" | "fds" | "domingo" | "serve2" | "vegano";

export interface Categoria {
  id: CatId;
  grupo: "comer" | "beber";
  /** nome por extenso, usado em títulos e para leitores de tela */
  nome: string;
  /** nome curto: título da parte e menu de bolinhas */
  curto: string;
  /** título da lista em duas cores, quando o nome curto não conta tudo o que está nela */
  titulo?: [string, string];
  /** palavra que corre no arco do preço, nos stories (no logo original é "Burger") */
  arco: string;
  /** partes de escolha rápida, com linha mais baixa (cervejas, doses...) */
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
  /** tem vídeo: a foto ganha vida na ficha (/videos), no story e no destaque (/stories/v) */
  video?: true;
  /** modelo em /3d para ver na mesa: só quando o nome é diferente do nome da foto. `false` = item sem modelo */
  ra?: string | false;
  /** preço que não estava no cardápio mais recente: confirmar com a casa */
  confirmar?: true;
  /** palavras de busca, separadas por "|" */
  palavras: string;
}
