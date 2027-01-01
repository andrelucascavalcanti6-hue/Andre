#!/bin/bash
# Empacota as cenas deste vídeo; bonecos e acabamento vêm de ../vo-no-jogo.
set -e; cd "$(dirname "$0")"; P=~/desenho-animado; V=$P/src/videos/cachorrofala; mkdir -p $V $P/src/cachorrofala
cp ../trem-das-criancas/{chars,lensblur-rapido}.ts ../vo-no-jogo/bloco.ts ../ladrao-e-vo/casa.ts *.ts *.json $V/; sed 's#"./intro"#"./'${CENA:-capa}'"#' ../vo-no-jogo/Bloco.tsx > $V/Bloco.tsx
sed 's#videos/bloco#videos/cachorrofala#' $P/src/bloco/index.tsx > $P/src/cachorrofala/index.tsx
cd $P; rm -rf out/pacote-cachorrofala; npx remotion bundle src/cachorrofala/index.tsx --out-dir out/pacote-cachorrofala --log=error
