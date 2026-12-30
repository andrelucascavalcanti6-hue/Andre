#!/usr/bin/env bash
# Instala as skills de Davi Xavier (github.com/davixavier-coder) em ~/.claude/skills.
# Cada repositório fica travado num commit já revisado. Skill que já existe não é sobrescrita.
# Só copia arquivos: não instala programas nem roda os instaladores das skills.
set -euo pipefail
DEST="${DEST:-$HOME/.claude/skills}"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
mkdir -p "$DEST"

baixar() { # repositório commit
  git init -q "$TMP/$1"
  git -C "$TMP/$1" fetch -q --depth 1 "https://github.com/davixavier-coder/$1" "$2"
  git -C "$TMP/$1" checkout -q FETCH_HEAD
  rm -rf "$TMP/$1/.git"
}
copiar() { # origem nome-da-skill
  if [ -e "$DEST/$2" ]; then echo "já existe, mantida: $2"; return; fi
  cp -R "$TMP/$1" "$DEST/$2"
  echo "instalada: $2"
}

baixar skill-objetivo-7-partes 48bda13f5cd3be8b70395b52a825d4a31d0c9155
baixar skill-de-edicao-xavier  f07637dec02b74a53b9208cde8f29316a17b25e3
baixar skill-clips             489b00e31994b7b57c50f17e506ac101176e5612
baixar animated-23d-xavier     29b46a62b745bcddf07178f90aa758db3c14842a
baixar skills-rip-agentes      d3a94c808ac52d993288a95dc110812dda27713a

copiar skill-objetivo-7-partes/objetivo    objetivo
copiar skill-de-edicao-xavier              edicao-xavier
copiar skill-clips                         clipper-gta6
copiar animated-23d-xavier                 desenho-animado
copiar skills-rip-agentes/me-entrevista    me-entrevista
copiar skills-rip-agentes/relatorio-do-mes relatorio-do-mes

baixar kit-top-1-porcento 975f2bcc64bb9949f931e9a2425bbc16225ea4e8
copiar kit-top-1-porcento/skills/faxina faxina
copiar kit-top-1-porcento/skills/raio-x raio-x
# (a skill me-entrevista do kit é igual à instalada acima)

# Estilo de resposta "Enxuto": só fica disponível, não é ligado
ESTILOS="$(dirname "$DEST")/output-styles"
mkdir -p "$ESTILOS"
if [ -e "$ESTILOS/enxuto.md" ]; then echo "já existe, mantido: estilo Enxuto"
else cp "$TMP/kit-top-1-porcento/output-styles/enxuto.md" "$ESTILOS/"; echo "instalado: estilo Enxuto"; fi
