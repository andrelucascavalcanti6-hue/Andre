# Estado dos trabalhos (atualizado em 2027-01-01)

Repositório público: não pôr aqui números do canal nem dados pessoais.

## Prontos e entregues na conversa
A Guerra dos Emus · A Loja do Espelho · O Velho do Interfone · O Golpe da Torre · A Cadeira Voadora · Quem Está do Seu Lado? (3D, com legenda)

## Em andamento
- **E se seu vô entrasse no seu jogo?** (`vo-no-jogo/`, estilo blocos): roteiro, capa e intro de 11 s sem voz (`render-intro.sh`) prontos; falta o sim do dono e a voz. Depois: cenas completas, trilha, render.

- **E se um ladrão entrasse na casa da sua vó?** (`ladrao-e-vo/`, estilo blocos, inventada): **pronto e entregue** em 2027-01-01 (63,4 s). Gerar: `CENA=cenas ./preparar.sh`, `./render.sh`, `python3 trilha.py`, `./finalizar.sh`. Falta o dono postar e mandar os números.
- **E se seu cachorro pudesse falar?** (`cachorro-falante/`, estilo blocos, roteiro do dono): **pronto e entregue** em 2027-01-01 (74,4 s; vozes 728 créditos, não regravar). Falta o dono postar e mandar os números. Gerar: `python3 voz.py`, `CENA=cenas ./preparar.sh`, `./render.sh`, `python3 trilha.py`, `./finalizar.sh`.
- **E se seu pai virasse criança?** (`pai-crianca/`, estilo blocos, história inventada): só roteiro (`roteiro.json`), aguardando aprovação do dono. Vozes não gravadas.

## Parados
- **O ladrão que escolheu a moça errada** (`ladrao-errado/`, estilo blocos, história real de Polyana Viana): roteiro, capa e 2 cenas de amostra prontos; parado: o dono não quer casos reais. Abrir as fontes de `FATOS.md` antes de gravar.
- **O Soldado de Quatro Patas** (`urso-soldado/`): cancelado pelo dono em 2027-01-01 antes do fim do render. Voz e cenas guardadas.
- **O Fazendeiro de Bota** (`fazendeiro-corredor/`): roteiro pronto, sem voz. Abrir as fontes de `FATOS.md` antes de gravar.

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
