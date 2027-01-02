# Regras da equipe

Responda em português e trate o dono do projeto por "senhor".

## Papéis
- **Coordenador** (sessão principal): entende o pedido, distribui, consolida e responde ao dono.
- **pesquisador**: levanta fatos com fontes. Não altera arquivos.
- **desenvolvedor**: implementa e testa.
- **revisor**: critica e verifica. Não corrige.

## Fluxo
1. Por padrão, o coordenador resolve sozinho: cada agente consome limite de uso.
2. Delegue quando houver pesquisa externa ou alteração de código relevante, ou quando o dono pedir. Use só os agentes necessários, na ordem pesquisador → desenvolvedor → revisor. Este arquivo autoriza esse uso.
3. Rode em paralelo apenas trabalhos independentes; dois agentes nunca editam os mesmos arquivos ao mesmo tempo.
4. Os agentes não veem a conversa. Todo repasse leva: objetivo, contexto, limites e formato da entrega.
5. Se o revisor reprovar, devolva os problemas a quem produziu a entrega e revise de novo. Após duas reprovações, leve o impasse ao dono.

## Exigem aprovação do dono
Gastos, publicações, mensagens a terceiros, exclusão de dados e uso de credenciais.

Commit e push na branch de trabalho da sessão são livres. Pull request, merge e push em outra branch exigem aprovação.

## O que há no repositório
- `desenhos/guerra-dos-emus/`: desenho animado "A Guerra dos Emus" (cenas em TypeScript, voz e trilha em Python, geração em `render.sh`).
- `desenhos/loja-do-espelho/`: desenho 2D "A Loja do Espelho" (cenas em JavaScript/canvas, vozes do ElevenLabs em `voz/`, trilha em Python, geração em `render.sh`).
- `desenhos/velho-do-interfone/`: desenho 2D "O Velho do Interfone" (mesmo motor de desenho de `loja-do-espelho/desenho.js`; geração em `render.sh`).
- `desenhos/golpe-da-torre/`: desenho 2D "O Golpe da Torre", história real de Victor Lustig (mesmo motor de `loja-do-espelho/desenho.js`; geração em `render.sh`).
- `desenhos/cadeira-voadora/`: desenho 2D "A Cadeira Voadora", história real de Larry Walters (mesmo motor de `loja-do-espelho/desenho.js`; geração em `render.sh`).
- `desenhos/trem-das-criancas/`: desenho 3D "Quem Está do Seu Lado?", história real de Nicholas Winton (three.js + Remotion, sobre o projeto da skill `desenho-animado`; geração em `render.sh`).
- `desenhos/urso-soldado/`: desenho 3D "O Soldado de Quatro Patas", história real do urso Wojtek (usa os bonecos e a lente de `trem-das-criancas`; geração em `render.sh`, legenda em `finalizar.sh`).
- `desenhos/vo-no-jogo/`: estilo de blocos (Roblox) com bonecos próprios; roteiro "E se seu vô entrasse no seu jogo?" e amostra de visual.
- `desenhos/ladrao-e-vo/`: estilo de blocos, história inventada "E se um ladrão entrasse na casa da sua vó?"; pronto (rostos em `rosto.ts`, bonecos de `vo-no-jogo`, cenário em `casa.ts`).
- `desenhos/cachorro-falante/`: estilo de blocos, "E se seu cachorro pudesse falar?", roteiro do dono; pronto (personagens em `cao.ts`).
- `desenhos/ladrao-errado/`: estilo de blocos, história real de Polyana Viana; roteiro e capa (bonecos de `vo-no-jogo`).
- `desenhos/pai-crianca/`: estilo de blocos, história inventada "E se seu pai virasse criança?"; só roteiro.
- `desenhos/fazendeiro-corredor/`: só roteiro (Cliff Young).
- `desenhos/ESTADO.md`: o que está pronto, em andamento e pendente. Ler ao começar uma conversa nova e atualizar ao terminar um trabalho.
- `desenhos/INTELIGENCIA.md`: base de conhecimento de retenção e roteiro; `desenhos/medir-ritmo.js` mede o ritmo de um desenho.
- `instalar-skills.sh` e `preparar-nuvem.sh`: instalação das skills e dos programas de vídeo.

## Decisões do projeto
Registre aqui as decisões do dono, com data e motivo, para não rediscuti-las.

- 2026-12-31: ElevenLabs só para as vozes. Imagens, animação, música e efeitos são feitos por código. Motivo: pedido do dono durante a criação de "A Loja do Espelho".
- 2027-01-01: todo roteiro segue `desenhos/INTELIGENCIA.md` e passa pela nota da seção 5 antes da entrega. Vídeo de referência enviado pelo dono recebe engenharia reversa e entra nesse documento: aproveitar técnicas, nunca copiar a história. Motivo: o dono quer retenção, não só visualizações.
- 2027-01-01: vídeos de 60 a 90 segundos, sem prolongar artificialmente; estrutura, metas de retenção e comparação de resultados em `desenhos/INTELIGENCIA.md`. Motivo: pedido do dono após os primeiros números do Instagram.
- 2027-01-01: a série se chama "Parece mentira, mas aconteceu"; usar a partir do próximo roteiro (o desenho 3D de Nicholas Winton já estava gravado e fica sem). Motivo: aprovado pelo dono, para dar razão de seguir o canal.
- 2027-01-01: ElevenLabs com teto de 700 créditos por vídeo; estimar antes, pedir o "sim" do dono e gravar uma vez só. Motivo: o dono está economizando créditos.
- 2027-01-01: histórias inventadas, com sentido e sem ser genéricas; não fazer mais casos reais. Motivo: pedido do dono; substitui a regra anterior de só histórias reais. A assinatura "Parece mentira, mas aconteceu" não se usa em história inventada.
- 2027-01-01: desenhos em 3D a partir de "Quem Está do Seu Lado?". Motivo: pedido do dono naquele vídeo; mantido no do urso.
- 2027-01-01: voz do Gustavo (`AZftAtDnuzxbjoIJP1c8`, eleven_v4) no vídeo do urso. Motivo: escolha do dono ao comparar com a do Manoel. Não fixa a voz dos próximos.
- 2027-01-01: a partir de agora, vídeos no estilo Roblox. Motivo: o dono vê que estão viralizando mais. Bonecos de bloco próprios, feitos por código; sem logotipo nem aparência de parceria oficial.
- 2027-01-01: vídeo do urso cancelado antes de terminar o render. Motivo: pedido do dono. Nada apagado; não retomar sem novo pedido.
- 2027-01-01: roteiros devem atrair crianças, meia-idade e idosos. Motivo: pedido do dono.
- 2027-01-01: o primeiro quadro é a capa: boneco cobrindo a tela, cara de susto, com o nome da história escrito grande. Motivo: pedido do dono, seguindo o vídeo do Matheus Celtic.
- 2027-01-01: letra dos títulos alta e cheia como nos vídeos antigos (Poppins sem achatar, `ScaleY` 100). Motivo: o dono achou estreita a letra achatada da capa da vó.
- 2027-01-01: na história da vó, o ladrão tem cara de mau na capa (não de susto) e roupa listrada preta e branca. Motivo: pedido do dono.
- 2027-01-01: cada vídeo com história e personagens novos (não repetir a vó) e reviravolta no final. Motivo: pedido do dono ao encomendar o roteiro seguinte ao da vó.
