# Bar Mamadi · Cardápio 2027

Proposta independente na branch `codex/mamadi-experiencia`. A base dos 93 itens é o catálogo no commit `6e5815e` de `gmelo97s/mamadi2026cardapio`. A interface e a mídia foram criadas de novo.

## Direção de arte

A [Codem publicada](https://codem-sites.vercel.app/) usa o O do logotipo como moldura no texto, expande o recorte com a rolagem e retoma o símbolo no final. A referência no GitHub é [MeuSiteV1, branch codem-2027](https://github.com/gmelo97s/MeuSiteV1/tree/codem-2027), especialmente a abertura e o encerramento em `src/cenas`.

O Mamadi ganha uma assinatura inclinada com uma rodela de limão no i, repetida no rodapé. “Copo cheio. Papo solto.” abre a conversa enquanto o visitante pode pular direto ao cardápio. O traço amarelo se desenha, a bebida flutua e a marca reage à rolagem em navegadores compatíveis. Há uma versão com movimento reduzido. O selo, a nova assinatura e as imagens são propostas visuais para aprovação da casa.

## Ambiente

Use Node 24 e npm. Execute `npm ci`, depois `npm run dev`. Rode `npm test`, `npm run lint` e `npm run build` antes da publicação. `npm run preview` serve a pasta `dist`. A aplicação é estática, feita com React, Vite e TypeScript. A Vercel pode servir a pasta `dist`.

## Manutenção do cardápio

- Em `src/catalog.json` os valores são inteiros em centavos. Cada produto tem um preço ou uma lista de variantes. Confira com o bar as duas promoções de litrão, as três caipirinhas e a porção de coxinhas. Essas quatro entradas trazem `confirmar: true` desde a base de origem.
- As fotos de produto em `public/fotos/{id}.webp` são imagens geradas por IA, ilustrativas. A mesma imagem sem marca atende às duas promoções de três garrafas. Verifique com a cozinha os tamanhos, guarnições e ingredientes antes de publicar. Os quatro recortes da abertura ficam em `public/destaques`.
- Para um vídeo curto, acrescente `public/loops/{id}.mp4` e recompile. A ficha usa o clipe em repetição, sem som, com a foto como capa. A opção de movimento reduzido preserva a imagem estática.
- O visualizador 3D é baixado sob demanda. Os arquivos GLB são representações artísticas com dimensões aproximadas. Em um celular compatível, abra Mamadi Original, Viva o Nordeste ou Bad Romance, toque em **Ver em 3D e na mesa** e em **Ver na minha mesa**. O visualizador oferece WebXR, Scene Viewer ou Quick Look conforme suporte. Verifique Android e iPhone por HTTPS. O visualizador externo pode não conseguir buscar um modelo protegido por login na prévia privada.
- A busca aceita texto, ingredientes, nomes de artistas, 3D e limites de preço. A busca por voz depende de SpeechRecognition em português do Brasil. O navegador pode processar áudio em serviço externo. O site não grava áudio. Os favoritos ficam no armazenamento local deste navegador.

## Avaliações

Google e WhatsApp têm a mesma visibilidade e ordem para todas as notas, inclusive sem uma nota. A nota pode ajustar a pergunta, nunca o acesso a um canal. A pessoa decide onde enviar sua opinião. Consulte a [política de conteúdo do Google Maps](https://support.google.com/contributionpolicy/answer/7400114?hl=pt-BR).

O [perfil do bar](https://maps.app.goo.gl/4LcVRzNus9EyrkAG9?g_st=ic) identifica o estabelecimento por `0x94ce59cd61df1263:0x3131600cd404f76c`. A avaliação usa o Place ID `ChIJYxLfYc1ZzpQRbPcE1AxgMTE`. Para substituir esse endereço, configure `VITE_GOOGLE_REVIEW_URL` e recompile. O visitante precisa publicar pessoalmente no Google. O WhatsApp abre uma mensagem editável para +55 11 95898-4481. O site não mantém um banco de avaliações e não faz disparos automáticos.
