# Mamadi Food

Site e cardápio do Mamadi, em frente à Praça Roosevelt, São Paulo.
No ar: https://mamadi2026cardapio.vercel.app

O site é uma rolagem só: a Mamadi na porta, COMER, BEBER, a casa, a avaliação e o caminho até lá. Tudo sai do logo: o medalhão vira moeda, moldura e botão; a fita vermelha leva os nomes; a Mamadi do desenho escuta, pisca e reage. A letra e as cores são as do feed.

`/` começa na Mamadi. `/cardapio`, o endereço do QR da mesa, é a mesma página começando em COMER.

## Rodar

```bash
npm install
npm run dev
```

`npm test` confere preços, fotos, busca e avaliação. `npm run build` gera a versão final em `dist/`.
Tudo que entra na branch `main` é publicado sozinho pela Vercel.

## Mudar o cardápio

| O quê | Onde |
| --- | --- |
| Item, preço, descrição | `src/dados/cardapio.ts` (o preço é o número dentro de `R(...)`) |
| Foto | troque o arquivo em `public/fotos` (832 x 1040), a miniatura em `public/fotos/p` (264 x 330) e o story em `public/stories`, mesmo nome, e suba o número do item em `src/dados/versoes.json` (é o que faz quem já visitou receber a nova na hora) |
| Vídeo do item | `public/videos/nome.mp4` (ficha) e `public/stories/v/nome.mp4` (story e destaque), mais `video: true` no item |
| "Vai bem com" | `src/dados/combina.ts` |
| Etiqueta que junta itens parecidos (Promo, Com bacon, Docinho) | `src/dados/etiquetas.ts` |
| Fotos do carrossel da casa | `public/casa/turma-*.webp` (a pessoa recortada) e `turma-*-fundo.webp`, e a frase em `src/paginas/site.ts` |
| Endereço, WhatsApp, iFood, horário das comidinhas | `src/dados/casa.ts` |
| Modelo 3D | `public/3d/nome.glb` (Android) e `nome.usdz` (iPhone), e `ra: "nome"` no item |

Itens com `confirmar: true` aparecem com o aviso "Confirma com a equipe se tá valendo hoje". Apague a marca quando o preço estiver certo.

Chegou foto ou vídeo novo de um item? Um comando troca tudo de uma vez, com o preço junto: `ferramentas/troca.sh nome-do-item --foto foto.jpg --video video.mp4 --preco 30`. O passo a passo, com o 3D, está em [ferramentas/README.md](ferramentas/README.md).

## Como funciona

- `src/paginas` monta o HTML na publicação: o cardápio inteiro já vem pronto, antes do JavaScript.
- `src/js/comum.ts` move as cenas conforme a rolagem. Cada cena tem o seu arquivo: `comer.ts` (a foto vira moeda e o burger se desmonta), `beber.ts` e `liquido.ts` (a tela enche de drink), `roda.ts` (o carrossel que se divide em quatro).
- `src/js/doca.ts` leva os botões Comer e Beber da capa até a barra de baixo. `src/js/viagem.ts` faz a passagem quando alguém toca neles.
- `src/js/filme.ts` dá vida à foto de quem tem vídeo: na ficha, no story e no destaque. O nome do item fica entre o fundo e a comida. Internet fraca, economia de dados ou menos movimento: fica a foto.
- `src/js/vivo.ts` põe cada linha em movimento na hora em que ela chega, sem deixar buraco para quem rola rápido.
- `src/js/entende.ts` entende o pedido falado ou escrito ("tô com fome e tenho 30 reais", "drink da Beyoncé") no próprio aparelho. Nada é enviado para fora por nós; a transcrição da voz é a do navegador.
- `src/js/ra.ts` abre a câmera em tamanho real: Visualização Rápida no iPhone, Scene Viewer no Android, 3D com código para o celular no computador.
- `src/js/comanda.ts` guarda a lista da mesa só naquele celular. Não é pedido.
- `src/marca` tem o logo em vetor, peça por peça. Os arquivos prontos estão em `marca/`.

## Avaliações

Qualquer nota mostra os dois caminhos, com o mesmo tamanho: Google e WhatsApp da casa. A nota só muda qual vem primeiro. Esconder o Google de quem deu nota baixa, pedir só nota boa ou dar brinde em troca é proibido e pode derrubar a ficha: [regra do Google](https://support.google.com/contributionpolicy/answer/7400114).

Para imprimir num QR na mesa ou na conta: https://mamadi2026cardapio.vercel.app/avaliar cai direto nas estrelas. O QR do cardápio é https://mamadi2026cardapio.vercel.app/cardapio.

## Imagens

As fotos da Mamadi e da fachada são da casa. O couvert e as 3 caipirinhas usam a foto e o vídeo enviados pela casa. As outras fotos de itens são ilustrativas, geradas por IA a partir da descrição de cada item, e estão avisadas no site.
