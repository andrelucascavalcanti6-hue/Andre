#!/bin/bash
# Intro: quadros + som + legenda → saida/intro.mp4
set -e; cd "$(dirname "$0")"; D=$PWD; python3 legenda-intro.py >/dev/null; python3 som-intro.py; cd ~/desenho-animado
npx remotion render out/pacote-bloco Bloco $D/saida/intro-mudo.mp4 --concurrency 4 --timeout=120000 --crf 16 --muted --gl=angle --browser-executable=/opt/pw-browsers/chromium --log=error
cd $D; ffmpeg -y -v error -i saida/intro-mudo.mp4 -i saida/intro.wav -vf "ass=saida/intro.ass:fontsdir=../loja-do-espelho/fontes" -map 0:v:0 -map 1:a:0 -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart saida/intro.mp4; echo PRONTO
