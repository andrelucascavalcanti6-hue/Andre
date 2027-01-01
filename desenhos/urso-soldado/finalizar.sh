#!/bin/bash
# Queima a legenda no vídeo pronto. Uso: ./finalizar.sh entrada.mp4 saida.mp4
cd "$(dirname "$0")"; python3 legenda.py && ffmpeg -v error -y -i "$1" -vf "ass=saida/legenda.ass:fontsdir=../loja-do-espelho/fontes,format=yuv420p" -c:v libx264 -crf 18 -preset medium -c:a copy -movflags +faststart "$2"
