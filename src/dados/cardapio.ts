import type { CatId, Categoria, Item } from "./tipos.ts";

/*
 * Cardápio do Mamadi Food.
 * Itens e preços: PDFs "CARDÁPIO 3 BEBIDAS" e "CARDÁPIO 4 COMIDA", de 06/11/2026.
 * Itens com `confirmar: true` vieram do cardápio de outubro e não estão nesses PDFs.
 *
 * Para trocar um preço: mude o número dentro de R(...).
 * Para trocar uma foto: substitua o arquivo em public/fotos com o mesmo nome.
 * Item novo sem modelo 3D: escreva `ra: false` nele, e o botão "Ver na mesa" não aparece.
 * Para usar um vídeo em looping no lugar da foto: coloque o arquivo em public/videos
 * e escreva `video: "nome-do-arquivo"` no item.
 */

const R = (reais: number) => Math.round(reais * 100);

export const categorias: Categoria[] = [
  { id: "lanches", grupo: "comer", nome: "Lanches e burgers", curto: "Lanches", arco: "Burger", frase: ["Lava a mão", "antes."] },
  { id: "pratos", grupo: "comer", nome: "Comidinhas da Mamadi", curto: "Comidinhas", arco: "Almoço", frase: ["Come", "direito."] },
  { id: "porcoes", grupo: "comer", nome: "Porções", curto: "Porções", arco: "Petisco", frase: ["Divide com", "seu irmão."] },
  { id: "tabuas", grupo: "comer", nome: "Tábuas", curto: "Tábuas", arco: "Na brasa", frase: ["Chama", "todo mundo."] },
  { id: "divas", grupo: "beber", nome: "Divas Pop", curto: "Divas Pop", arco: "Drinks", frase: ["Diva?", "Aqui tem 12."] },
  { id: "drinks", grupo: "beber", nome: "Caipirinhas e drinks", curto: "Caipirinhas", arco: "Drinks", frase: ["Só mais", "uma."] },
  { id: "copao", grupo: "beber", nome: "Copão", curto: "Copão", arco: "Gelado", frase: ["Vem", "de dois."] },
  { id: "cervejas", grupo: "beber", nome: "Litrão e cervejas", curto: "Cervejas", arco: "Gelada", frase: ["Tá", "trincando."], lista: true },
  { id: "doses", grupo: "beber", nome: "Doses e cachaças", curto: "Doses", arco: "Cachaça", frase: ["Juízo,", "hein."], lista: true },
  { id: "prontos", grupo: "beber", nome: "Vinhos e prontos", curto: "Vinhos", arco: "Brinde", frase: ["É só", "abrir."], lista: true },
  { id: "sem-alcool", grupo: "beber", nome: "Sem álcool e extras", curto: "Sem álcool", arco: "Suave", frase: ["Bebe", "água."], lista: true },
];

export const itens: Item[] = [
  /* Lanches & burgers */
  { id: "burger-original", cat: "lanches", nome: "Mamadi Original", preco: R(29.9), desc: "Pão brioche, 70 g de carne, queijo cheddar e maionese especial.", foto: "burger-original", ra: "burger", palavras: "burger | hamburguer | hamburger | x-burger | brioche | cheddar | original" },
  { id: "burger-bacon", cat: "lanches", nome: "Mamadi Bacon", preco: R(32.9), desc: "Pão brioche, 70 g de carne, queijo cheddar, bacon, barbecue e maionese especial.", foto: "burger-bacon", ra: "burger-bacon", palavras: "burger | hamburguer | x-bacon | bacon | barbecue | brioche | cheddar" },
  { id: "burger-classico", cat: "lanches", nome: "Mamadi Clássico", preco: R(37.9), desc: "Pão australiano, 70 g de carne, queijo cheddar, cebola caramelizada, bacon, barbecue e maionese especial.", marcas: ["da-casa"], foto: "burger-classico", palavras: "burger | hamburguer | australiano | cebola caramelizada | bacon | barbecue | classico" },
  { id: "lanche-calabresa", cat: "lanches", nome: "Lanche de calabresa", preco: R(28.9), desc: "Calabresa, queijo e cebola no pão. Acompanha maionese temperada.", foto: "lanche-calabresa", palavras: "lanche | sanduiche | sanduba | calabresa | queijo | cebola" },
  { id: "lanche-carne-louca", cat: "lanches", nome: "Lanche de carne louca", preco: R(28.9), desc: "Carne de panela desfiada e temperada no pão. Acompanha maionese temperada.", foto: "lanche-carne-louca", palavras: "lanche | sanduiche | carne louca | carne de panela | desfiada" },
  { id: "lanche-pernil", cat: "lanches", nome: "Lanche de pernil", preco: R(28.9), desc: "Pernil com molho especial e cebola refogada no pão. Acompanha maionese temperada.", foto: "lanche-pernil", palavras: "lanche | sanduiche | pernil | porco | cebola" },
  { id: "lanche-vegano", cat: "lanches", nome: "Lanche vegano", preco: R(24.9), desc: "Berinjela temperada, azeitona, tomate e cebola no pão. Acompanha barbecue (vegano).", marcas: ["vegano"], foto: "lanche-vegano", palavras: "lanche | vegano | vegana | vegan | vegetariano | berinjela | sem carne" },
  { id: "maionese-barbecue", cat: "lanches", nome: "Maionese temperada ou barbecue", preco: R(1), un: "potinho de 50 ml", opcoes: [{ nome: "Escolha", itens: ["Maionese temperada", "Barbecue"] }], foto: "maionese-barbecue", palavras: "maionese | barbecue | molho | potinho | extra" },
  { id: "extra-queijo", cat: "lanches", nome: "Extra queijo", preco: R(5), foto: "extra-queijo", palavras: "extra | queijo | adicional" },
  { id: "extra-abacaxi", cat: "lanches", nome: "Extra abacaxi", preco: R(5), foto: "extra-abacaxi", palavras: "extra | abacaxi | adicional" },

  /* Comidinhas da Mamadi */
  { id: "churrasco-da-mamadi", cat: "pratos", nome: "Churrasco da Mamadi", preco: R(29.9), un: "individual", desc: "Churrasco bem servido. Acompanha arroz, feijão, farofa e vinagrete.", marcas: ["fds", "da-casa"], foto: "churrasco-da-mamadi", palavras: "churrasco | carne | prato | almoco | sabado | domingo | fim de semana | arroz | feijao | farofa | vinagrete | pf" },
  { id: "prato-executivo", cat: "pratos", nome: "Prato executivo com 2 espetinhos", preco: R(29.99), desc: "Acompanha arroz, feijão, fritas, vinagrete e farofa.", opcoes: [{ nome: "Escolha 2 espetinhos", itens: ["Carne", "Frango", "Linguiça", "Pão de alho", "Queijo coalho"] }], foto: "prato-executivo", palavras: "executivo | prato | pf | prato feito | almoco | espetinho | espeto | carne | frango | linguica | queijo coalho | pao de alho | arroz | feijao" },
  { id: "baiao-de-dois", cat: "pratos", nome: "Baião de Dois", preco: R(59.9), un: "serve 2 pessoas", desc: "Servido com mandioca frita e tiras de contra-filé.", marcas: ["domingo", "serve2"], foto: "baiao-de-dois", palavras: "baiao | baiao de dois | nordestino | contra-file | contra file | mandioca | domingo | prato | dividir | casal" },
  { id: "prato-vegano", cat: "pratos", nome: "Prato vegano de berinjela", preco: R(29.9), desc: "Arroz, berinjela refogada, feijão, fritas, vinagrete e farofa.", marcas: ["vegano"], foto: "prato-vegano", palavras: "vegano | vegana | vegan | vegetariano | berinjela | sem carne | prato | almoco" },

  /* Porções */
  { id: "mini-pasteis", cat: "porcoes", nome: "Mini pastéis", variantes: [{ nome: "meia", preco: R(30) }, { nome: "inteira", preco: R(55) }], opcoes: [{ nome: "Sabor", itens: ["Carne", "Queijo", "Misto"] }], marcas: ["compartilhar"], foto: "mini-pasteis", palavras: "pastel | pasteis | pastelzinho | carne | queijo | misto | porcao | petisco | frito" },
  { id: "coxinha", cat: "porcoes", nome: "Coxinha", preco: R(18), un: "4 unidades", opcoes: [{ nome: "Recheio", itens: ["Frango", "Vegana (brócolis, cenoura e batata)"] }], marcas: ["compartilhar"], foto: "coxinha", confirmar: true, palavras: "coxinha | coxinhas | frango | vegana | salgado | porcao | petisco | frito" },
  { id: "batata-simples", cat: "porcoes", nome: "Batata frita", variantes: [{ nome: "meia", preco: R(25) }, { nome: "inteira", preco: R(45) }], marcas: ["compartilhar"], foto: "batata-simples", palavras: "batata | fritas | batata frita | porcao | simples" },
  { id: "batata-cheddar-bacon", cat: "porcoes", nome: "Batata frita com cheddar e bacon", variantes: [{ nome: "meia", preco: R(35) }, { nome: "inteira", preco: R(55) }], marcas: ["compartilhar"], foto: "batata-cheddar-bacon", palavras: "batata | fritas | cheddar | bacon | porcao" },
  { id: "batata-mamadi", cat: "porcoes", nome: "Batata Mamadi", variantes: [{ nome: "meia", preco: R(45) }, { nome: "inteira", preco: R(60) }], desc: "Cheddar, catupiry, bacon e parmesão ralado.", marcas: ["compartilhar", "da-casa"], foto: "batata-mamadi", palavras: "batata | mamadi | cheddar | catupiry | bacon | parmesao | porcao" },
  { id: "batata-louca", cat: "porcoes", nome: "Batata Louca", variantes: [{ nome: "meia", preco: R(48) }, { nome: "inteira", preco: R(62) }], desc: "Batata rústica com carne de panela temperada e desfiada (a carne louca) e catupiry.", marcas: ["compartilhar"], foto: "batata-louca", palavras: "batata | louca | rustica | carne louca | carne de panela | catupiry | porcao" },
  { id: "calabresa-acebolada", cat: "porcoes", nome: "Calabresa acebolada", variantes: [{ nome: "meia", preco: R(38.9) }, { nome: "inteira", preco: R(79.9) }], marcas: ["compartilhar"], foto: "calabresa-acebolada", palavras: "calabresa | acebolada | cebola | linguica | porcao | petisco" },
  { id: "mandioca-frita", cat: "porcoes", nome: "Mandioca frita", variantes: [{ nome: "meia", preco: R(25) }, { nome: "inteira", preco: R(45) }], marcas: ["compartilhar"], foto: "mandioca-frita", palavras: "mandioca | aipim | macaxeira | frita | porcao" },
  { id: "espetinho", cat: "porcoes", nome: "Espetinho", preco: R(16), un: "1 unidade", opcoes: [{ nome: "Sabores", itens: ["Carne", "Frango", "Linguiça", "Queijo coalho", "Pão de alho"] }], foto: "espetinho", palavras: "espetinho | espeto | churrasquinho | carne | frango | linguica | queijo coalho | pao de alho" },
  { id: "couvert-da-mamadi", cat: "porcoes", nome: "Couvert da Mamadi", preco: R(30), desc: "Sardela, caponata de berinjela, azeitonas, queijo temperado, calabresa curada e pão da casa.", marcas: ["compartilhar", "da-casa"], foto: "couvert-da-mamadi", palavras: "couvert | entrada | sardela | caponata | berinjela | azeitona | queijo | pao | beliscar" },
  { id: "porcao-de-pao", cat: "porcoes", nome: "Porção de pão", preco: R(8), desc: "2 pães cortados e temperados com orégano e azeite.", foto: "porcao-de-pao", palavras: "pao | paes | oregano | azeite | porcao" },

  /* Tábuas */
  { id: "tabua-espetinhos", cat: "tabuas", nome: "Tábua de espetinhos", preco: R(89.9), desc: "6 espetos: 2 de carne, 1 de frango, 1 de linguiça, 1 de queijo coalho e 1 pão de alho. Acompanha farofa e vinagrete.", marcas: ["compartilhar"], foto: "tabua-espetinhos", palavras: "tabua | espetinho | espeto | churrasco | carne | frango | linguica | queijo coalho | pao de alho | galera | turma" },
  { id: "tabua-mista", cat: "tabuas", nome: "Tábua Mista", preco: R(129.9), desc: "Batata frita, calabresa acebolada, contra-filé acebolado, frango acebolado e mandioca frita. Acompanha pão, farofa, vinagrete e maionese temperada.", marcas: ["compartilhar"], foto: "tabua-mista", palavras: "tabua | mista | contra-file | frango | calabresa | batata | mandioca | galera | turma | dividir" },
  { id: "tabua-dupla-1", cat: "tabuas", nome: "Tábua Dupla 1", preco: R(62.9), desc: "Batata frita e calabresa acebolada. Acompanha pão, vinagrete e maionese temperada.", marcas: ["compartilhar", "serve2"], foto: "tabua-dupla-1", palavras: "tabua | dupla | calabresa | batata | casal | dois" },
  { id: "tabua-dupla-2", cat: "tabuas", nome: "Tábua Dupla 2", preco: R(99.9), desc: "Batata frita e contra-filé acebolado. Acompanha pão, vinagrete e maionese temperada.", marcas: ["compartilhar", "serve2"], foto: "tabua-dupla-2", palavras: "tabua | dupla | contra-file | carne | batata | casal | dois" },

  /* Divas Pop */
  { id: "bad-romance", cat: "divas", nome: "Bad Romance", preco: R(25), desc: "Caipiroska de morango com um toque de limão.", topo: "Espuma de gengibre e suspiro.", marcas: ["novo"], diva: { artista: "Lady Gaga", gancho: "A clássica e irresistível." }, foto: "bad-romance", ra: "bad-romance", palavras: "lady gaga | gaga | morango | limao | caipiroska | vodka" },
  { id: "vogue", cat: "divas", nome: "Vogue", preco: R(25), desc: "Caipiroska de melancia com pimenta dedo-de-moça. Coberta com espuma de gengibre e uma pimenta no topo.", marcas: ["novo"], diva: { artista: "Madonna", gancho: "Surpreendente, assim como nossa Queen!" }, foto: "vogue", palavras: "madonna | vogue | melancia | pimenta | picante | dedo de moca | caipiroska | vodka" },
  { id: "batidao-tropical", cat: "divas", nome: "Batidão Tropical", preco: R(25), desc: "Caipiroska de abacaxi com hortelã.", marcas: ["novo"], diva: { artista: "Pabllo Vittar", gancho: "Pura refrescância e brasilidade." }, foto: "batidao-tropical", palavras: "pabllo | pablo | vittar | abacaxi | hortela | caipiroska | vodka | batidao" },
  { id: "dangerous-woman", cat: "divas", nome: "Dangerous Woman", preco: R(25), desc: "Caipiroska de goiaba com limão.", topo: "Espuma de gengibre e suspiro rosa.", marcas: ["novo"], diva: { artista: "Ariana Grande", gancho: "Linda e delicada!" }, foto: "dangerous-woman", palavras: "ariana | grande | goiaba | limao | caipiroska | vodka | suspiro rosa" },
  { id: "a-braba", cat: "divas", nome: "A Braba", preco: R(25), desc: "Caipiroska de frutas vermelhas com maracujá.", topo: "Espuma de gengibre e suspiro.", marcas: ["novo"], diva: { artista: "Luísa Sonza", gancho: "É fácil amar!" }, foto: "a-braba", palavras: "luisa | sonza | braba | frutas vermelhas | maracuja | caipiroska | vodka" },
  { id: "texas-hold-em", cat: "divas", nome: "Texas Hold 'Em", preco: R(25), desc: "Caipiroska de tangerina com manjericão.", topo: "Espuma de gengibre e suspiro.", marcas: ["novo"], diva: { artista: "Beyoncé", gancho: "Uma mistura imperial e refrescante!" }, foto: "texas-hold-em", palavras: "beyonce | texas | tangerina | mexerica | manjericao | caipiroska | vodka" },
  { id: "envolver", cat: "divas", nome: "Envolver", preco: R(25), desc: "Caipiroska de maracujá com manga.", topo: "Espuma de gengibre e suspiro.", marcas: ["novo"], diva: { artista: "Anitta", gancho: "Envolvente e poderosa." }, foto: "envolver", palavras: "anitta | anita | envolver | maracuja | manga | caipiroska | vodka" },
  { id: "toxic", cat: "divas", nome: "Toxic", preco: R(25), desc: "Caipirinha com rum (Busca Brisa), kiwi e limão.", topo: "Espuma de gengibre e suspiro.", marcas: ["novo"], diva: { artista: "Britney Spears", gancho: "Nada tóxico, mas é pra tomar e ficar muito louca." }, foto: "toxic", palavras: "britney | spears | toxic | toxico | rum | busca brisa | kiwi | limao | caipirinha" },
  { id: "complicated", cat: "divas", nome: "Complicated", preco: R(25), desc: "Caipiroska de caju com limão.", topo: "Espuma de gengibre e suspiro.", marcas: ["novo"], diva: { artista: "Avril Lavigne", gancho: "Nada complicado, apenas maravilhoso!" }, foto: "complicated", palavras: "avril | lavigne | complicated | caju | limao | caipiroska | vodka" },
  { id: "cool-for-the-summer", cat: "divas", nome: "Cool for the Summer", preco: R(25), desc: "Caipiroska de blueberry (mirtilo) com hortelã e limão.", topo: "Espuma de gengibre e suspiro.", marcas: ["novo"], diva: { artista: "Demi Lovato", gancho: "Frescor sem igual!" }, foto: "cool-for-the-summer", palavras: "demi | lovato | cool for the summer | blueberry | mirtilo | hortela | limao | caipiroska | vodka" },
  { id: "diamonds", cat: "divas", nome: "Diamonds", preco: R(25), desc: "Caipirinha com tequila ouro, maracujá e limão.", topo: "Espuma de gengibre e suspiro.", marcas: ["novo"], diva: { artista: "Rihanna", gancho: "Sofisticada!" }, foto: "diamonds", palavras: "rihanna | riri | diamonds | tequila | maracuja | limao | caipirinha" },
  { id: "o-cha", cat: "divas", nome: "O Chá", preco: R(25), desc: "Caipiroska de amora com hortelã e limão.", topo: "Espuma de gengibre e suspiro.", marcas: ["novo"], diva: { artista: "Glória Groove", gancho: "O chá perfeito da Lady Leste. Que coisa boa!" }, foto: "o-cha", palavras: "gloria | groove | o cha | amora | hortela | limao | caipiroska | vodka | lady leste" },

  /* Caipirinhas & drinks */
  { id: "caipirinha-viva-o-nordeste", cat: "drinks", nome: "Caipirinha Viva o Nordeste", preco: R(25), desc: "Caipirinha com 3 limões (taiti, cravo e siciliano), cachaça 51 e rapadura.", marcas: ["da-casa"], foto: "caipirinha-viva-o-nordeste", palavras: "caipirinha | caipi | nordeste | rapadura | cachaca | 51 | limao | siciliano | cravo" },
  { id: "caipilula", cat: "drinks", nome: "Caipilula", preco: R(13), un: "copo 300 ml", desc: "Caipirinha de gengibre com mel e limão.", marcas: ["da-casa"], foto: "caipilula", palavras: "caipilula | lula | drink do lula | eleicao | presidente | caipirinha | caipi | gengibre | mel | limao | barato" },
  { id: "choro-da-extrema-direita", cat: "drinks", nome: "Choro da Extrema Direita", preco: R(25), desc: "Caipirinha de cachaça de jambu com maracujá e limão, e uma dose de 25/10/2026.", marcas: ["novo", "da-casa"], foto: "choro-da-extrema-direita", palavras: "choro | extrema direita | jambu | maracuja | caipirinha | caipi | eleicao | 25/10" },
  { id: "caipirinha-limao", cat: "drinks", nome: "Caipirinha de limão", preco: R(15), un: "copo 300 ml", opcoes: [{ nome: "Cachaça", itens: ["51", "Velho Barreiro"] }], foto: "caipirinha-limao", ra: "caipirinha", palavras: "caipirinha | caipi | limao | cachaca | 51 | velho barreiro | classica" },
  { id: "promo-3-caipirinhas", cat: "drinks", nome: "3 Caipirinhas de limão", preco: R(30), un: "3 copos de 300 ml", desc: "Sai a R$ 10 cada.", marcas: ["promo", "compartilhar"], foto: "promo-3-caipirinhas", confirmar: true, palavras: "promo | promocao | oferta | combo | caipirinha | caipi | limao | tres | 3 | rodada" },
  { id: "caipirinha-sabores", cat: "drinks", nome: "Caipirinha de sabores", preco: R(25), un: "copo 550 ml", opcoes: [{ nome: "Base", itens: ["51", "Velho Barreiro", "Balalaika (vodka)", "Jambu", "Saquê"] }, { nome: "Sabor", itens: ["Kiwi", "Morango", "Maracujá", "Caju", "Limão"] }], foto: "caipirinha-sabores", palavras: "caipirinha | caipi | caipiroska | caipisake | sake | saque | vodka | balalaika | jambu | kiwi | morango | maracuja | caju | limao | sabores" },
  { id: "mojito", cat: "drinks", nome: "Mojito", preco: R(30), desc: "Rum, limão e hortelã.", foto: "mojito", palavras: "mojito | rum | hortela | menta | limao | classico" },
  { id: "cuba-libre", cat: "drinks", nome: "Cuba Libre", preco: R(30), desc: "Rum, coca e limão.", foto: "cuba-libre", palavras: "cuba libre | cuba | rum | coca | limao | classico" },
  { id: "kariri-mel-limao", cat: "drinks", nome: "Kariri mel e limão", variantes: [{ nome: "copo 150 ml", preco: R(15) }, { nome: "copo 550 ml", preco: R(25) }], foto: "kariri-mel-limao", palavras: "kariri | cachaca | mel | limao" },
  { id: "dreher-mel-limao", cat: "drinks", nome: "Dreher mel e limão", preco: R(18), foto: "dreher-mel-limao", palavras: "dreher | conhaque | mel | limao" },

  /* Copão */
  { id: "copao-vodka", cat: "copao", nome: "2 copões de vodka", preco: R(15), desc: "No sabor que você escolher.", opcoes: [{ nome: "Sabores", itens: ["Tradicional", "Tropical", "Melancia", "Morango", "Maçã verde"] }], marcas: ["promo", "compartilhar"], foto: "copao-vodka", palavras: "vodka | copao | copo | promo | dois | 2 | barato | tropical | melancia | morango | maca verde" },
  { id: "copao-gin", cat: "copao", nome: "2 copões de gin", preco: R(30), desc: "No sabor que você escolher.", opcoes: [{ nome: "Sabores", itens: ["Tradicional", "Tropical", "Melancia", "Morango", "Maçã verde"] }], marcas: ["promo", "compartilhar"], foto: "copao-gin", palavras: "gin | copao | copo | promo | dois | 2 | tropical | melancia | morango | maca verde | tonica" },
  { id: "chevette", cat: "copao", nome: "Chevette", preco: R(10), desc: "O copão mais em conta da casa.", opcoes: [{ nome: "Sabores", itens: ["Tradicional", "Morango", "Maracujá"] }], foto: "chevette", palavras: "chevette | chevete | copao | barato | morango | maracuja" },
  { id: "copao-sorrah", cat: "copao", nome: "Copão da Sorrah", preco: R(20), desc: "Dose de Dreher, limão, mel e energético.", foto: "copao-sorrah", palavras: "sorrah | sora | dreher | conhaque | energetico | mel | limao | copao" },
  { id: "whisky-master-gold", cat: "copao", nome: "Whisky Master Gold", preco: R(15), desc: "Master Gold + gelo de sabor + energético.", foto: "whisky-master-gold", palavras: "whisky | uisque | master gold | energetico | gelo de coco | gelo de sabor | copao" },

  /* Litrão & cervejas */
  { id: "litrao-brahma-skol-antarctica", cat: "cervejas", nome: "Litrão Brahma, Skol ou Antarctica", preco: R(17), un: "garrafa de 1 L", opcoes: [{ nome: "Escolha", itens: ["Brahma Chopp", "Skol", "Antarctica"] }], foto: "litrao", palavras: "brahma | skol | antartica | antarctica | chopp | pilsen | cerveja | breja | cerva | gelada | litro | litrao" },
  { id: "litrao-petra", cat: "cervejas", nome: "Litrão Petra", preco: R(17), un: "garrafa de 1 L", foto: "litrao", palavras: "petra | cerveja | litro" },
  { id: "litrao-amstel", cat: "cervejas", nome: "Litrão Amstel", preco: R(18), un: "garrafa de 1 L", foto: "litrao", palavras: "amstel | cerveja | litro" },
  { id: "litrao-budweiser-duplo-malte", cat: "cervejas", nome: "Litrão Budweiser ou Brahma Duplo Malte", preco: R(20), un: "garrafa de 1 L", opcoes: [{ nome: "Escolha", itens: ["Budweiser", "Brahma Duplo Malte"] }], foto: "litrao", palavras: "budweiser | bud | duplo malte | brahma | cerveja | litro" },
  { id: "litrao-original", cat: "cervejas", nome: "Litrão Original", preco: R(24), un: "garrafa de 1 L", foto: "litrao", palavras: "original | cerveja | litro | puro malte" },
  { id: "promo-3-litrao", cat: "cervejas", nome: "3 litrões Brahma ou Skol", preco: R(45), un: "3 garrafas de 1 L", desc: "Sai a R$ 15 cada.", opcoes: [{ nome: "Escolha", itens: ["Brahma Chopp", "Skol"] }], marcas: ["promo", "compartilhar"], foto: "litrao-3", confirmar: true, palavras: "promo | promocao | oferta | combo | balde | rodada | brahma | skol | tres | 3" },
  { id: "promo-3-litrao-original", cat: "cervejas", nome: "3 litrões Original", preco: R(60), un: "3 garrafas de 1 L", desc: "Sai a R$ 20 cada.", marcas: ["promo", "compartilhar"], foto: "litrao-3", confirmar: true, palavras: "promo | promocao | oferta | combo | rodada | original | tres | 3" },
  { id: "heineken-600", cat: "cervejas", nome: "Heineken 600 ml", preco: R(24), un: "garrafa", foto: "garrafa-verde", palavras: "heineken | cerveja | 600 | verdinha" },
  { id: "eisenbahn-600", cat: "cervejas", nome: "Eisenbahn 600 ml", preco: R(15), un: "garrafa", foto: "garrafa-600", palavras: "eisenbahn | cerveja | 600" },
  { id: "cacildis-600", cat: "cervejas", nome: "Cacildis 600 ml", preco: R(15), un: "garrafa", foto: "garrafa-600", palavras: "cacildis | mussum | cerveja | 600" },
  { id: "cerveja-long-neck", cat: "cervejas", nome: "Cerveja long neck", preco: R(15), foto: "longneck", palavras: "long neck | longneck | cerveja | garrafinha" },
  { id: "cerveja-lata", cat: "cervejas", nome: "Cerveja lata 350 ml", preco: R(13), foto: "lata", palavras: "lata | latinha | cerveja | 350" },

  /* Doses & cachaças */
  { id: "dose-jambu-dreher", cat: "doses", nome: "Jambu ou Dreher", preco: R(13), un: "dose", opcoes: [{ nome: "Escolha", itens: ["Cachaça de jambu", "Dreher"] }], foto: "dose-jambu-dreher", palavras: "jambu | dreher | conhaque | cachaca | dose | treme" },
  { id: "dose-51-velho-barreiro", cat: "doses", nome: "51 ou Velho Barreiro", preco: R(5), un: "dose", opcoes: [{ nome: "Escolha", itens: ["51", "Velho Barreiro"] }], foto: "dose-51-velho-barreiro", palavras: "51 | velho barreiro | cachaca | pinga | dose | barato | branquinha" },
  { id: "dose-gengibre-mel", cat: "doses", nome: "Gengibre com mel", preco: R(10), un: "dose", foto: "dose-gengibre-mel", palavras: "gengibre | mel | cachaca | dose | licor" },
  { id: "dose-bananinha-canelinha", cat: "doses", nome: "Bananinha ou Canelinha", preco: R(10), un: "dose", opcoes: [{ nome: "Escolha", itens: ["Bananinha", "Canelinha"] }], foto: "dose-bananinha-canelinha", palavras: "bananinha | banana | canelinha | canela | cachaca | dose | licor" },
  { id: "dose-licor-43", cat: "doses", nome: "Licor 43", preco: R(30), un: "dose", foto: "dose-licor-43", palavras: "licor 43 | licor | dose | doce" },
  { id: "dose-tequila-ouro", cat: "doses", nome: "Tequila ouro", preco: R(28), un: "dose", foto: "dose-tequila-ouro", palavras: "tequila | ouro | gold | dose | shot" },
  { id: "dose-tequila-prata", cat: "doses", nome: "Tequila prata", preco: R(28), un: "dose", foto: "dose-tequila-prata", palavras: "tequila | prata | silver | dose | shot" },

  /* Vinhos & prontos */
  { id: "vinho-tinto", cat: "prontos", nome: "Vinho tinto", preco: R(30), un: "garrafa", marcas: ["compartilhar"], foto: "vinho-tinto", palavras: "vinho | tinto | garrafa | wine" },
  { id: "vinho-rose", cat: "prontos", nome: "Vinho rosé", preco: R(45), un: "garrafa", marcas: ["compartilhar"], foto: "vinho-rose", palavras: "vinho | rose | garrafa | wine" },
  { id: "skol-beats", cat: "prontos", nome: "Skol Beats", preco: R(18), foto: "skol-beats", palavras: "skol beats | beats | pronto | lata | ice" },
  { id: "xeque-mate", cat: "prontos", nome: "Xeque Mate", preco: R(18), foto: "xeque-mate", palavras: "xeque mate | xeque-mate | mate | rum | pronto | lata" },
  { id: "draft", cat: "prontos", nome: "Draft", preco: R(20), foto: "draft", palavras: "draft | pronto | lata" },
  { id: "vibes", cat: "prontos", nome: "Vibes", preco: R(13), foto: "vibes", palavras: "vibes | pronto | lata | barato" },

  /* Sem álcool & extras */
  { id: "refrigerante", cat: "sem-alcool", nome: "Refrigerante", preco: R(10), marcas: ["sem-alcool"], foto: "refrigerante", palavras: "refrigerante | refri | coca cola | guarana | soda | sem alcool" },
  { id: "suco-natural", cat: "sem-alcool", nome: "Suco natural", preco: R(15), desc: "Diversos sabores.", marcas: ["sem-alcool"], foto: "suco-natural", palavras: "suco | natural | fruta | sem alcool | laranja" },
  { id: "soda-italiana", cat: "sem-alcool", nome: "Soda italiana", preco: R(15), desc: "Diversos sabores.", marcas: ["sem-alcool"], foto: "soda-italiana", palavras: "soda | italiana | sem alcool" },
  { id: "agua", cat: "sem-alcool", nome: "Água ou água com gás", preco: R(6), opcoes: [{ nome: "Escolha", itens: ["Sem gás", "Com gás"] }], marcas: ["sem-alcool"], foto: "agua", palavras: "agua | com gas | sem gas | sem alcool | hidratar" },
  { id: "agua-tonica", cat: "sem-alcool", nome: "Água tônica", preco: R(10), marcas: ["sem-alcool"], foto: "agua-tonica", palavras: "tonica | agua tonica | sem alcool" },
  { id: "monster", cat: "sem-alcool", nome: "Monster latão", preco: R(18), marcas: ["sem-alcool"], foto: "monster", palavras: "monster | energetico | latao | energy" },
  { id: "red-bull", cat: "sem-alcool", nome: "Red Bull lata 250 ml", preco: R(18), marcas: ["sem-alcool"], foto: "red-bull", palavras: "red bull | redbull | energetico | lata | energy" },
  { id: "gelo-sabor", cat: "sem-alcool", nome: "Gelo de sabor", preco: R(5), opcoes: [{ nome: "Sabores", itens: ["Coco", "Maracujá", "Morango"] }], foto: "gelo-sabor", palavras: "gelo | gelo de coco | gelo de sabor | coco | maracuja | morango" },
  { id: "copo-energetico", cat: "sem-alcool", nome: "Copo de energético", preco: R(5), un: "300 ml", foto: "copo-energetico", palavras: "energetico | copo | energy" },
  { id: "copo-gelo-300", cat: "sem-alcool", nome: "Copo com gelo 300 ml", preco: R(2), foto: "copo-gelo-300", palavras: "copo | gelo | copo com gelo" },
  { id: "copo-gelo-770", cat: "sem-alcool", nome: "Copo com gelo 770 ml", preco: R(4), foto: "copo-gelo-770", palavras: "copo | gelo | copo com gelo | copao" },
  { id: "shot-limao-sal", cat: "sem-alcool", nome: "Shot de limão + sal", preco: R(1), un: "50 ml", foto: "shot-limao-sal", palavras: "limao | sal | shot | tequila" },
];

export const itemPorId = new Map(itens.map((i) => [i.id, i]));
export const catPorId = new Map(categorias.map((c) => [c.id, c]));
export const itensDa = (c: CatId) => itens.filter((i) => i.cat === c);
export const menorPreco = (i: Item) => (i.variantes ? Math.min(...i.variantes.map((v) => v.preco)) : (i.preco ?? 0));
/** Todo item tem um modelo em tamanho real em /3d, com o mesmo nome da foto (salvo quando `ra` diz outro). */
export const modelo = (i: Item) => (i.ra === false ? undefined : (i.ra ?? i.foto));
export const ehBebida = (i: Item) => catPorId.get(i.cat)?.grupo === "beber";
