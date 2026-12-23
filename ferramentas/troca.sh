#!/bin/bash
# Troca a foto e o vídeo de um item no site inteiro. Exemplo:
#   ferramentas/troca.sh couvert-da-mamadi --foto couvert.jpg --video couvert.mp4 --preco 30
D="$(cd "$(dirname "$0")" && pwd)"
[ -x "$D/.trabalho/img/bin/python" ] || { echo "Primeiro rode: ferramentas/prepara.sh img"; exit 1; }
exec "$D/.trabalho/img/bin/python" "$D/item/troca.py" "$@"
