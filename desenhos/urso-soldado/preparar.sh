#!/bin/bash
# Copia as cenas para o projeto Remotion (~/desenho-animado) e empacota. Bonecos e lente vêm de ../trem-das-criancas.
set -e; cd "$(dirname "$0")"; P=~/desenho-animado; mkdir -p $P/src/videos/urso $P/src/urso
cp ../trem-das-criancas/{chars,lensblur-rapido}.ts *.ts *.tsx tempos.json $P/src/videos/urso/
cat > $P/src/urso/index.tsx <<'X'
import React from "react";
import { Composition, registerRoot } from "remotion";
import { UrsoShort, URSO_FRAMES } from "../videos/urso/Urso";
registerRoot(() => <Composition id="Urso" component={UrsoShort} durationInFrames={URSO_FRAMES} fps={30} width={1080} height={1920} />);
X
cd $P; rm -rf out/pacote-urso; npx remotion bundle src/urso/index.tsx --out-dir out/pacote-urso --log=error
