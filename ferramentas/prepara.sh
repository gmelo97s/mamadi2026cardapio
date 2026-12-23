#!/bin/bash
# Instala o que as ferramentas usam em ferramentas/.trabalho, que fica fora do repositório. Só precisa rodar uma vez por computador.
#   ferramentas/prepara.sh img   fotos e vídeos (uns 2 GB)
#   ferramentas/prepara.sh 3d    modelos 3D (uns 1,5 GB)
# Precisa de Python 3.13, Node, ffmpeg e, para achar a altura do nome no story, do Playwright com o Chromium.
set -e
T="$(cd "$(dirname "$0")" && pwd)/.trabalho"; mkdir -p "$T"
case "$1" in
  img)
    python3 -m venv "$T/img"
    "$T/img/bin/pip" install -q torch==2.16.0 torchvision --index-url https://download.pytorch.org/whl/cpu
    "$T/img/bin/pip" install -q transformers==5.27.1 timm==1.0.32 einops==0.8.2 kornia==0.9.2 opencv-python-headless scipy pillow numpy ;;
  3d)
    python3 -m venv "$T/blender"
    "$T/blender/bin/pip" install -q bpy==5.3.1 usd-core==26.11 oidn==0.2.1 opencv-python-headless pillow numpy ;;
  *) sed -n 2,5p "$0"; exit 1 ;;
esac
echo "Pronto."
