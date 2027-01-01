# Estado dos trabalhos (atualizado em 2027-01-01)

Repositório público: não pôr aqui números do canal nem dados pessoais.

## Prontos e entregues na conversa
A Guerra dos Emus · A Loja do Espelho · O Velho do Interfone · O Golpe da Torre · A Cadeira Voadora · Quem Está do Seu Lado? (3D, com legenda)

## Em andamento
- **O Soldado de Quatro Patas** (`urso-soldado/`): roteiro aprovado, voz gravada, cenas e trilha prontas, imagem melhorada (pelo, explosões, cenários), rosto e título no quadro 0, "Comenta URSO" no fim; render rodando.
  - Para retomar: `desenhos/urso-soldado/render.sh` (pula os blocos já feitos; os blocos ficam em `saida/`, fora do git, e somem com a máquina).
  - Falta: conferir o vídeo final (som, tela preta, congelamento, fala, legenda) e enviar ao dono.
  - Postagem: título "O soldado que era um urso 🐻"; legenda "Mande para aquele amigo que nunca largou você."; comentário fixado "Comenta URSO se você não conhecia essa história 🐻"

- **O Fazendeiro de Bota** (`fazendeiro-corredor/`): roteiro pronto (Cliff Young, 1983), aguardando o sim do dono e a escolha da voz. Abrir as fontes de `FATOS.md` antes de gravar.

## Depende do dono
- Gráfico de retenção da Cadeira Voadora e prints de cada vídeo com 24 h e 48 h.
- Tornar o repositório privado, se quiser guardar nele os resultados do canal (hoje só existem na máquina da sessão).

## Como montar a máquina de novo
Skill `desenho-animado` com o projeto em `~/desenho-animado` (`npm install`). `preparar.sh` copia as cenas e empacota; `fotos.mjs` tira fotos de conferência; `render.sh` gera o vídeo.

## Aprendizados de produção
- Informar horários no fuso do dono (UTC-3); o servidor usa UTC.
- Render 3D leva cerca de 1 hora por minuto de vídeo.
- Antes de gravar voz: `urso-soldado/estimar.py` e `checar-roteiro.js`.
- Dizer qual voz será usada antes de gravar: no vídeo do Winton saiu a do Manoel no lugar da do Gustavo.
