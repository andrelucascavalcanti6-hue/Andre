#!/bin/bash
# Foto da capa em tamanho real com o nome da história → saida/capa.jpg
set -e; cd "$(dirname "$0")"; CENA=capa ./preparar.sh; node fotos.mjs saida/c_ 0 1
ffmpeg -y -v error -i saida/c_0000.jpg -vf "ass=capa.ass:fontsdir=../loja-do-espelho/fontes" -q:v 2 saida/capa.jpg
