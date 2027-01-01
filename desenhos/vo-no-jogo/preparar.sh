#!/bin/bash
# Copia o estilo de blocos para o projeto Remotion e empacota.
set -e; cd "$(dirname "$0")"; P=~/desenho-animado; mkdir -p $P/src/videos/bloco $P/src/bloco
cp ../trem-das-criancas/{chars,lensblur-rapido}.ts *.ts *.tsx $P/src/videos/bloco/
cat > $P/src/bloco/index.tsx <<'X'
import React from "react";
import { Composition, registerRoot } from "remotion";
import { BlocoShort, BLOCO_FRAMES } from "../videos/bloco/Bloco";
registerRoot(() => <Composition id="Bloco" component={BlocoShort} durationInFrames={BLOCO_FRAMES} fps={30} width={1080} height={1920} />);
X
cd $P; rm -rf out/pacote-bloco; npx remotion bundle src/bloco/index.tsx --out-dir out/pacote-bloco --log=error
