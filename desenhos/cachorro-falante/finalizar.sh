#!/bin/bash
# Junta quadros, som e legenda → saida/E-Se-Seu-Cachorro-Pudesse-Falar.mp4
set -e; cd "$(dirname "$0")"; python3 legenda.py
ffmpeg -v error -y -i saida/mudo.mp4 -i saida/mix.wav -vf "ass=saida/legenda.ass:fontsdir=../loja-do-espelho/fontes,format=yuv420p" -map 0:v:0 -map 1:a:0 -c:v libx264 -crf 17 -preset medium -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart saida/E-Se-Seu-Cachorro-Pudesse-Falar.mp4; echo PRONTO
