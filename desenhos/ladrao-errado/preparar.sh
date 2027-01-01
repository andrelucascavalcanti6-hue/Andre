#!/bin/bash
# Empacota as cenas deste vídeo; bonecos e acabamento vêm de ../vo-no-jogo.
set -e; cd "$(dirname "$0")"; P=~/desenho-animado; V=$P/src/videos/ladrao; mkdir -p $V $P/src/ladrao
cp ../trem-das-criancas/{chars,lensblur-rapido}.ts ../vo-no-jogo/bloco.ts *.ts $V/; sed 's#"./intro"#"./capa"#' ../vo-no-jogo/Bloco.tsx > $V/Bloco.tsx
sed 's#videos/bloco#videos/ladrao#' $P/src/bloco/index.tsx > $P/src/ladrao/index.tsx
cd $P; rm -rf out/pacote-ladrao; npx remotion bundle src/ladrao/index.tsx --out-dir out/pacote-ladrao --log=error
