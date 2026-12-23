# Trocar a foto, o vídeo e o 3D de um item

Chegou material novo de um item: ele entra na lista, na ficha, no story, no destaque e na realidade aumentada. Com preço junto, o preço muda também.

## Uma vez por computador

```bash
ferramentas/prepara.sh img
ferramentas/prepara.sh 3d
```

## Foto e vídeo

```bash
ferramentas/troca.sh couvert-da-mamadi --foto couvert.jpg --video couvert.mp4 --preco 30
```

O nome é o `id` do item em `src/dados/cardapio.ts`. Pode ir só a foto ou só o vídeo. O comando:

1. recorta a comida do fundo, para ela passar na frente do nome no story e no destaque;
2. alinha a foto com o primeiro quadro do vídeo, para um virar o outro sem pulo;
3. refaz o vídeo em vai e volta, com a câmera freando nas pontas, até onde a comida não é cortada;
4. grava foto, miniatura, story e os dois vídeos, com `video: true` e o preço no cardápio;
5. sobe o número do item em `src/dados/versoes.json`, para quem já visitou ver os arquivos novos na hora;
6. acha a altura do nome no story sem a comida cobrir as letras.

Se algo não agradar, rode de novo com o ajuste: `--fim 36` (onde a câmera para), `--seg 3.9` (velocidade), `--nome 0.44` (altura do nome), `--chao 0.8` (altura do prato), `--mini 58,130,1362,1760` (corte da miniatura). O recorte, que é a parte demorada, é aproveitado.

O item com vídeo passa a abrir o story da categoria. O destaque da página, aquele de tela cheia antes da lista, mostra um item por categoria: troque o id e o nome em `abre(...)`, em `src/paginas/partes.ts`. Categoria sem destaque ganha um com mais uma linha igual.

Alguns itens também aparecem em arte própria, fora desses lugares. Se a troca for num deles, refaça a arte:

- `selos/cam-pao`, `cam-carne` e `cam-base`: o hambúrguer que se monta depois da capa;
- `selos/prato-churrasco` e `selos/prato-baiao`: os pratos que rolam em Comidinhas;
- `selos/<categoria>` e `selos/p/<categoria>`: os círculos do menu de cima e das aberturas;
- `casa/copos` e `casa/turma`: as mãos com os copos da capa e o carrossel das mesas.

## 3D

Cada modelo é uma receita em Python que desenha a comida, assa a luz na textura e exporta. As peças prontas (pratos, copos, gelo, limão, pão, carnes, rótulos) estão em `comidas.py`, `copos.py` e `bebidas.py`; `couvert.py` e `caipirinhas.py` são os exemplos mais completos, feitos a partir de foto. A receita precisa seguir a foto nova: louça, quantidades e cores.

```bash
RAS=1 ferramentas/modelo.sh caipirinhas promo-3-caipirinhas
ferramentas/modelo.sh caipirinhas promo-3-caipirinhas
```

O primeiro é o rascunho. O segundo assa, põe no site em `glb` (Android) e `usdz` (iPhone) e confere os dois arquivos.

## Conferir antes de publicar

```bash
npm run build && npm run preview
node ferramentas/confere/prova.cjs couvert-da-mamadi
node ferramentas/confere/videos.cjs
```

`prova.cjs` junta numa imagem o item em todos os lugares do site. `videos.cjs` testa quando os vídeos tocam, param e nem carregam. Depois de publicado, `ra.cjs` confere o arquivo que cada celular recebe.

## O material que funciona melhor

- Foto em pé, 4:5, com 1408 x 1760 ou mais, prato inteiro na metade de baixo e fundo escuro.
- Vídeo com o mesmo enquadramento da foto, uns 5 segundos, câmera lenta em volta do prato, comida sem mudar.
- Para o 3D: mais duas ou três fotos, de cima, de lado e de trás.
