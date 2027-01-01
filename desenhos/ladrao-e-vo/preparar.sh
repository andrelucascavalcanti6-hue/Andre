#!/bin/bash
# Empacota as cenas deste vídeo; bonecos e acabamento vêm de ../vo-no-jogo.
set -e; cd "$(dirname "$0")"; P=~/desenho-animado; V=$P/src/videos/ladraovo; mkdir -p $V $P/src/ladraovo
cp ../trem-das-criancas/{chars,lensblur-rapido}.ts ../vo-no-jogo/bloco.ts *.ts *.json $V/; sed 's#"./intro"#"./'${CENA:-capa}'"#' ../vo-no-jogo/Bloco.tsx > $V/Bloco.tsx
sed 's#videos/bloco#videos/ladraovo#' $P/src/bloco/index.tsx > $P/src/ladraovo/index.tsx
cd $P; rm -rf out/pacote-ladraovo; npx remotion bundle src/ladraovo/index.tsx --out-dir out/pacote-ladraovo --log=error
