#!/bin/bash
# ./folha.sh posição(0-1) [filtro] | ./folha.sh q quadros : folhas de conferência, um quadro por plano → saida/folha-*.jpg
cd "$(dirname "$0")"; rm -rf saida/q; mkdir -p saida/q
[ "$1" = q ] && Q=$2 || Q=$(node -e 's=require("fs").readFileSync("cenas.ts","utf8");P=eval(s.match(/= (\[\["capa".*?\]\]);/)[1]);k=+process.argv[1];f=process.argv[2];console.log(P.map((x,i)=>[x[0],Math.round(30*(x[1]+k*((P[i+1]||[0,74.367])[1]-x[1])))]).filter(x=>!f||f.split(",").includes(x[0])).map(x=>x[1]).join(","))' $1 $2)
node fotos.mjs saida/q/ $Q 0.25 | awk '{s+=$2} END {print NR" fotos, media "s/NR" ms"}'; rm -f saida/folha-*.jpg
ffmpeg -v error -y -pattern_type glob -i 'saida/q/*.jpg' -vf "tile=8x3:padding=4" -q:v 3 saida/folha-%d.jpg; ls saida/folha-*
