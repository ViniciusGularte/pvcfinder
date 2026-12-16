# PVC Village · multiplayer

No PVC Finder, o antigo dist fica em ../village. Execute os comandos locais em village-server. Em produção a Vercel serve /village/ e o Caddy encaminha /village/live e /village/health à porta 8081 removendo o prefixo /village. O serviço pvc-village usa Node 24 em runtime e aceita a origem configurada em VILLAGE_ORIGIN.

Uma sala com até dez pessoas. Uma instância Node.js controla o mapa inteiro. Use um único processo por sala, inclusive com PM2. A memória de duas réplicas não é compartilhada.

## Teste local

Extraia o ZIP. Na pasta com package.json, use Node.js 24 e execute

```sh
npm ci
npm test
npm start
```

Abra http://localhost:3000 em duas janelas. Use nicks diferentes. Também é possível entrar sem nick e receber um nome Guest. Para testar um celular na mesma rede, abra o IP local do computador na porta 3000. Abrir o HTML direto do disco não inicia uma partida.

## VPS

Com Docker Compose instalado, rode na pasta extraída

```sh
docker compose up -d --build
curl http://127.0.0.1:3000/health
docker compose logs -f village
```

O Compose deixa a porta disponível apenas na própria VPS. Para acesso externo, aponte o DNS de um subdomínio para a VPS. No Caddy instalado no host, use o bloco de Caddyfile.example com seu domínio no lugar de village.example.com. Publique o jogo na raiz desse domínio. O mesmo proxy deve atender o site e o WebSocket /live. Se já usa outro proxy, preserve Host e os cabeçalhos de upgrade do WebSocket. O cliente escolhe WSS quando a página usa HTTPS.

Sem Docker, configure HOST=127.0.0.1 e PORT=3000 para rodar atrás do proxy. Sem definir HOST, npm start escuta em todas as interfaces para o teste em rede local. Para um teste privado, restrinja o acesso no proxy. Não há login, senha de sala ou verificação de propriedade de nick. Quem tem acesso pode entrar e ler o chat durante a conexão. O nick escolhido é enviado ao MCHeads para buscar a skin. Falhas carregam o traje local.

## Controles

- WASD e Shift para andar e correr. E liga a lanterna. F interage. M abre o mapa. Selecionar um destino destaca o marcador. O teleporte e os 12 cartões já salvos exigem o nome sr_dbage e um link privado com #admin= seguido de uma chave de 64 caracteres cujo SHA-256 hexadecimal corresponde a VILLAGE_ADMIN_HASH na VPS.
- G abre os emotes. Escolha 1 a 5. A câmera volta para a primeira pessoa.
- T abre o chat global. Enter envia e Esc fecha. No celular, use Chat. Não há pausa.
- O PC do quarto guarda os cards só durante a conexão. A captura remove apenas os cards carregados. Os 12 depósitos liberam um código gerado pelo servidor. O código não é um token de autenticação e não tem verificador externo.
- Sair, perder a conexão ou atualizar a aba termina a sessão. O jogador volta sem inventário. O servidor mantém Orwell entre entradas e saídas e suspende a simulação quando a sala fica vazia. Reiniciar o processo reinicia o mundo.

## Implementação

- server.cjs serve os arquivos e gerencia conexões, chat e limite da sala. O chat mantém até 32 linhas na interface e não é gravado no servidor.
- world-server.cjs carrega colisões, IA e animações do GLB sem renderizar o mapa. room.js simula o mundo a 30 Hz. O servidor envia até 15 atualizações por segundo, incluindo transformações dos membros do Orwell. A distância visual entre clientes depende da latência.
- dist/online.js interpola a posição dos jogadores e do Orwell. O jogador local prevê o próprio movimento. O servidor verifica deslocamento e colisões. É um protótipo para amigos e não inclui antitrapaça completo, fila de reconexão ou moderação.
- Orwell troca de alvo ao detectar outro jogador mais próximo durante a perseguição. Em caso de empate, durante o bote e na captura, mantém o alvo atual. Perder contato por mais de quatro segundos, entrar em abrigo, desconectar ou ser capturado libera o alvo. Ruído, luz e cards competem pela atenção dele.
- Portas, rádio, TV, interruptores e carinho no Merlin são compartilhados. As pistas dos quadros, suas telas, a câmera, as chaves e os cards são pessoais. Os efeitos visuais e sons são reproduzidos localmente. A versão sem WebGL usa iluminação simplificada.
- multiplayer-test.cjs abre dez clientes WebSocket locais e simula posições de teste no servidor. check.cjs e card-test.cjs verificam física, IA e progresso individual.

### Captura do Orwell

Durante 2,85 segundos o servidor bloqueia o movimento da vítima e mantém o mesmo alvo. As mãos acompanham o corpo durante a elevação. A boca se abre e o avatar encolhe ao ser engolido. A câmera da vítima acompanha a subida. Depois da captura, o Orwell retoma a patrulha e a vítima volta à casa após a mensagem de 0,9 segundo. Se a vítima desconectar durante a animação, a patrulha recomeça imediatamente.

### Nerchius Brizius

Sete gravuras em dist/nerchius.js. Inspecione com F ou Use nas cabanas Pines, Quarry e Marsh, no segundo andar da Manor e nos bunkers 01, 02 e 03. Os relatos são uma adaptação original inspirada no verbete enviado da Peaceful Vanilla Club Wiki. A leitura é opcional e não pausa o servidor. Para atualizar a versão Multiplayer 10 sem alterar o servidor, copie dist/index.html e dist/nerchius.js para o mesmo diretório dist. Com Docker, reconstrua a imagem.

## Histórico de entradas

O serviço systemd usa Node 24 e grava o apelido e o instante de cada entrada aceita em `/var/lib/pvc-village/joins.sqlite`. Cada reconexão gera uma nova linha. Os horários são armazenados em milissegundos Unix e exibidos no horário de Brasília. Sem `STATE_DIRECTORY`, o registro fica desativado.

Para ver as 50 entradas mais recentes na VPS, execute

```sh
sudo /opt/pvc-village/runtime/node_modules/node-linux-x64/bin/node /opt/pvc-village/village-server/joins.cjs 50
```
