#!/bin/bash
# Quadros em blocos (retoma de onde parou) → saida/mudo.mp4. Antes: CENA=cenas ./preparar.sh
set -e; cd "$(dirname "$0")"; D=$PWD; N=${N:-2231}; B=240; mkdir -p saida/blocos; cd ~/desenho-animado
for ((a = 0; a < N; a += B)); do z=$((a + B - 1)); [ $z -ge $N ] && z=$((N - 1)); o=$D/saida/blocos/$(printf %04d $a).mp4; [ -s $o ] && continue
  npx remotion render out/pacote-cachorrofala Bloco $o.tmp.mp4 --frames=$a-$z --concurrency 4 --timeout=120000 --crf 15 --muted --gl=angle --browser-executable=/opt/pw-browsers/chromium --log=error; mv $o.tmp.mp4 $o; echo "bloco $a $(date +%T)"; done
cd $D/saida; for f in blocos/????.mp4; do echo "file $f"; done > lista.txt; ffmpeg -y -v error -f concat -safe 0 -i lista.txt -c copy mudo.mp4; echo PRONTO
