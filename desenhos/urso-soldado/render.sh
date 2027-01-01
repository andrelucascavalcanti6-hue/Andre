#!/bin/bash
# Gera o vídeo inteiro: voz e trilha (se faltarem) → blocos de quadros (retoma se parar) → som → legenda. Precisa de ~/desenho-animado.
cd "$(dirname "$0")"; D=$PWD; mkdir -p saida; [ -f saida/voz.wav ] || python3 voz.py; [ -f saida/mix.wav ] || python3 trilha.py
./preparar.sh; B=$D/saida/blocos; mkdir -p $B; N=$(python3 -c "import json;print(round(json.load(open('tempos.json'))['total']*30))"); cd ~/desenho-animado
for ((a=0;a<N;a+=120)); do e=$((a+119)); ((e>=N)) && e=$((N-1)); f=$B/$(printf %05d $a).mp4; [ -f $f ] && continue
 for k in 1 2 3; do npx remotion render out/pacote-urso Urso $B/tmp.mp4 --frames=$a-$e --concurrency 4 --timeout=120000 --crf 17 --muted --gl=angle --browser-executable=/opt/pw-browsers/chromium --log=error >/dev/null 2>&1 && mv $B/tmp.mp4 $f && break; done; echo "$(date +%T) $a-$e de $N"; done
for f in $B/0*.mp4; do echo "file '$f'"; done > $B/lista.txt
ffmpeg -y -v error -f concat -safe 0 -i $B/lista.txt -i $D/saida/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest $D/saida/sem-legenda.mp4 && $D/finalizar.sh saida/sem-legenda.mp4 "${1:-saida/O-Soldado-de-Quatro-Patas.mp4}" && echo PRONTO
