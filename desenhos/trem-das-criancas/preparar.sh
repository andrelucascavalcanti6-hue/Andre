#!/bin/bash
# Copia as cenas para o projeto Remotion (~/desenho-animado, criado pela skill desenho-animado) e empacota em out/pacote
set -e; cd "$(dirname "$0")"; P=~/desenho-animado; mkdir -p $P/src/videos/trem $P/src/trem
cp *.ts *.tsx tempos.json $P/src/videos/trem/
cat > $P/src/trem/index.tsx <<'X'
import React from "react";
import { Composition, registerRoot } from "remotion";
import { TremShort, TREM_FRAMES } from "../videos/trem/Trem";
registerRoot(() => <Composition id="Trem" component={TremShort} durationInFrames={TREM_FRAMES} fps={30} width={1080} height={1920} />);
X
cd $P; rm -rf out/pacote-trem; npx remotion bundle src/trem/index.tsx --out-dir out/pacote-trem --log=error
