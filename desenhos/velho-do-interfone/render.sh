#!/bin/bash
# Gera o vídeo inteiro: voz (se faltar) → trilha → 4 trechos em paralelo → junta. Uso: ./render.sh saida.mp4
set -e; cd "$(dirname "$0")"; [ -d ../loja-do-espelho/node_modules ] || (cd ../loja-do-espelho && npm i)
[ -f saida/voz.wav ] || python3 voz.py
[ -f saida/mix.wav ] || python3 trilha.py
T=$(python3 -c "import json;print(json.load(open('tempos.json'))['total'])"); rm -f saida/p?.mp4 saida/lista.txt; ps=()
for i in 0 1 2 3; do a=$(python3 -c "print(round($T*$i/4*30)/30)"); z=$(python3 -c "print(round($T*($i+1)/4*30)/30)"); node render.js video $a $z saida/p$i.mp4 & ps+=($!); echo "file 'p$i.mp4'" >> saida/lista.txt; done
for p in "${ps[@]}"; do wait $p; done
ffmpeg -v error -y -f concat -safe 0 -i saida/lista.txt -i saida/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart "${1:-saida/O-Velho-do-Interfone.mp4}"
