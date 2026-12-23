#!/bin/bash
# Assa um modelo 3D e põe no site, para Android (glb) e iPhone (usdz). Exemplo:
#   ferramentas/modelo.sh caipirinhas promo-3-caipirinhas
# Com RAS=1 na frente sai um rascunho em segundos, sem mexer no site. A foto do modelo fica em ferramentas/.trabalho/3d/sai.
set -e
D="$(cd "$(dirname "$0")" && pwd)"; P="$D/.trabalho/blender/bin/python"
[ -x "$P" ] || { echo "Primeiro rode: ferramentas/prepara.sh 3d"; exit 1; }
"$P" "$D/3d/$1.py" "$2" | grep "^\[\|Error\|Traceback" || true
[ -n "$RAS" ] && exit 0
"$P" "$D/3d/usdz.py" "$2" 2>/dev/null
sed -i "/^  { id: \"$2\",/ s/, ra: \"[^\"]*\"//" "$D/../src/dados/cardapio.ts"   # o item que usava o modelo de outro passa a usar o dele
"$P" "$D/3d/valida.py" "$D/../public/3d/$2.usdz"
"$P" "$D/3d/confere.py" | grep "$2\|pares"
