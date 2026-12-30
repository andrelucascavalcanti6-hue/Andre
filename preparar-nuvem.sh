#!/usr/bin/env bash
# Prepara uma sessão do Claude Code na nuvem (Linux) com as skills e os programas que elas usam.
# Pode rodar de novo: só faz o que falta. Precisa da rede do ambiente "Andre - videos".
set -euo pipefail
AQUI="$(cd "$(dirname "$0")" && pwd)"
SK="$HOME/.claude/skills"
CLIP="$HOME/clipper-gta6"
ED="$SK/edicao-xavier"
DES="$HOME/desenho-animado"
HF_COMMIT=6a79f314121c6fd0ed1fd74dc6409a81c664929a
YUNET_SHA=8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4
YUNET_URL=https://huggingface.co/opencv/face_detection_yunet/resolve/3cc26e7f1014a5ee5d74a42acee58bafc9d0a310/face_detection_yunet_2023mar.onnx
AV="av==17.1.0"  # as versões mais novas quebram o faster-whisper 1.2.1
export HF_HUB_DISABLE_XET=1
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT

bash "$AQUI/instalar-skills.sh"

# detector de rosto oficial da OpenCV (conferido por checksum), usado por duas skills
mkdir -p "$CLIP/modelos" "$ED/modelos"
Y1="$CLIP/modelos/face_detection_yunet_2023mar.onnx"; Y2="$ED/modelos/yunet.onnx"
if [ ! -s "$Y1" ] || [ ! -s "$Y2" ]; then
  curl -fsSL -o "$T/yunet" "$YUNET_URL"
  echo "$YUNET_SHA  $T/yunet" | sha256sum -c --quiet
  cp "$T/yunet" "$Y1"; cp "$T/yunet" "$Y2"
fi

# relatorio-do-mes: o caminho do Chrome vem fixo pro Mac
if [ -x /usr/bin/google-chrome ]; then
  sed -i 's|^CHROME = "/Applications/.*|CHROME = "/usr/bin/google-chrome"|' "$SK/relatorio-do-mes/scripts/gerar_pdf.py"
fi

# skills oficiais do HyperFrames (HeyGen), em versão fixa
if [ ! -f "$SK/hyperframes/SKILL.md" ]; then
  git init -q "$T/hf"
  GIT_LFS_SKIP_SMUDGE=1 git -C "$T/hf" fetch -q --depth 1 https://github.com/heygen-com/hyperframes "$HF_COMMIT"
  GIT_LFS_SKIP_SMUDGE=1 git -C "$T/hf" checkout -q FETCH_HEAD -- skills
  for s in hyperframes hyperframes-cli; do [ -e "$SK/$s" ] || cp -R "$T/hf/skills/$s" "$SK/$s"; done
fi

# fonte Inter, do pacote oficial no npm
if [ ! -s "$ED/motor/Inter.woff2" ]; then
  (cd "$T" && npm pack --silent inter-ui@4.1.1 >/dev/null && tar -xzf inter-ui-*.tgz)
  cp "$(find "$T/package" -name InterVariable.woff2 | head -1)" "$ED/motor/Inter.woff2"
fi

# os três conjuntos de programas, em paralelo
clipper() { python3 "$SK/clipper-gta6/scripts/clip.py" instalar; "$CLIP/ambiente/bin/python" -m pip install -q "$AV"; ln -sf "$CLIP/ambiente/bin/yt-dlp" /usr/local/bin/yt-dlp; }
edicao() {
  [ -x "$ED/ambiente/bin/python" ] || python3 -m venv "$ED/ambiente"
  "$ED/ambiente/bin/python" -m pip install -q numpy opencv-python-headless faster-whisper "$AV"
  "$ED/ambiente/bin/python" "$ED/scripts/sons.py" "$ED/sons"
  npm ls -g hyperframes@0.10.82 >/dev/null 2>&1 || npm install -g --silent hyperframes@0.10.82
  hyperframes telemetry disable
}
desenho() {
  if [ ! -d "$DES" ]; then
    mkdir -p "$DES"; cp -R "$SK/desenho-animado/templates/projeto/." "$DES/"
    mkdir -p "$DES/src/videos" "$DES/public" "$DES/out"
    cp -R "$SK"/desenho-animado/templates/{pisa,bridge,dumont3d} "$DES/src/videos/"
  fi
  [ -d "$DES/node_modules/remotion" ] || (cd "$DES" && npm install --no-fund --no-audit --silent)
}
declare -A P
for f in clipper edicao desenho; do ( set -e; "$f" ) >"$T/$f.log" 2>&1 & P[$f]=$!; done
ruim=0
for f in clipper edicao desenho; do
  if wait "${P[$f]}"; then echo "pronto: $f"; else echo "FALHOU: $f"; tail -15 "$T/$f.log"; ruim=1; fi
done
[ "$ruim" = 0 ] && echo "TUDO PRONTO"
exit "$ruim"
