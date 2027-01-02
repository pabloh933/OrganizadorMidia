# Organizador da mídia

Site que analisa uma pasta de filmes, séries e desenhos direto no navegador.

**Abrir:** https://pabloh933.github.io/OrganizadorMidia/

## O que faz

- Lista os títulos e mede o espaço de cada um e de cada episódio.
- Lê o começo dos vídeos para dizer se são H.264, H.265 ou outro formato, com resolução e duração.
- Mostra episódios e temporadas que faltam, repetidos, nomes fora do padrão e sobras de download.
- Sugere nome e pasta de destino. Você decide: aplicar, manter ou revisar.
- Abre cada título em uma página só dele: temporadas como subpastas em que se entra com um clique, episódios que faltam no lugar, e ajuste de temporada, número, nome e pasta de cada arquivo, um a um ou vários de uma vez. O botão **Organizar agora** aplica só aquele título.
- Explica em frases o que será feito, com antes e depois: em cada título, no total do plano e na tela de confirmação.
- Tem um padrão de nomes editável: nome, ano, qualidade, formato e origem, por categoria, com exemplos dos próprios títulos. As pastas de temporada podem ser `1 Temporada`, `Temporada 01` ou `Season 01`.
- Troca nomes de episódio em inglês pelo título em português, buscado no TheTVDB e na Wikipédia, com a tradução do navegador como último recurso.
- Divide vídeos MKV que têm mais de um episódio, sem converter: acha a troca de episódio pelas telas pretas, mostra antes e depois, e mantém dublagens e legendas. O original só sai do lugar depois que as partes são conferidas.
- Mostra a árvore de pastas como está e como vai ficar. Dá para arrastar títulos, criar pastas e baixar a lista de mudanças.
- Reúne as duplicatas por título, com escolha automática só quando título e duração batem, e pode separá-las em uma pasta `Duplicatas` em vez de apagar.
- Aponta cópias repetidas, episódios cortados, programas e sobras de download, e deixa você escolher qual cópia fica.
- Toca os vídeos e compara cópias lado a lado, em sincronia, para você decidir qual fica.
- Abre o lugar do arquivo no Finder e cria pasta para vídeos soltos.
- Exclui da pasta o que você confirmar: um arquivo, um título, uma pasta ou tudo o que foi marcado.
- Acha os arquivos que o Chrome esconde dos sites (nomes com `? : " * |` ou espaço no fim) e prepara o comando que corrige esses nomes no servidor.
- Tira a mensagem que aparece no início do vídeo no VLC, um texto que quem distribuiu gravou dentro do arquivo: de um título pelo navegador, ou de tudo com um comando no servidor.
- Relê só a pasta aberta, de um título ou de uma categoria, sem passar pelas outras.
- Marca quanto a biblioteca ocupa hoje, quanto vai ocupar, quanto as mudanças economizam e quanto já foi apagado, no total e em cada título. O que você apaga direto na pasta entra na conta na próxima leitura.
- Mostra quando cada vídeo foi adicionado, pela data do arquivo, e ordena pelos mais novos.
- Lista os discos na lateral, com o tamanho de cada um. Compara com a pasta principal e copia o que falta, nos dois sentidos, conferindo cada cópia. Reconhece pelo conteúdo o que está lá com outro nome. Não apaga nem troca nada.
- Marca com contorno verde o título que já está todo no padrão.
- Converte vídeos MKV de H.264 para H.265 na placa de vídeo, sem mexer em áudios, legendas e capítulos. O convertido vai para uma pasta nova dentro do título, ou para o lugar do original, que nunca é apagado sozinho.
- Mostra o uso da placa de vídeo, do processador e da memória, com um medidor opcional para Windows.
- Mostra os títulos em pastas, em lista ou em grade, com o que já está organizado no fim.
- Tira a intro dos vídeos MKV sem converter: acha o trecho que se repete entre os episódios, mostra e emenda.
- Abre a ficha de cada vídeo com tudo que dá para fazer: assistir, converter, tirar intro, dividir, renomear, marcar e excluir.
- Busca capas e listas oficiais de episódios pelo título.
- Ajustes na engrenagem, no rodapé da lateral, com o padrão dos nomes, a conversão, as capas e a lista de versões.

## Como usar

1. Abra o site no Chrome ou no Edge de um computador.
2. Clique em **Escolher pasta** e aponte para a pasta da mídia. Pasta de rede também serve, desde que esteja conectada.
3. Marque as decisões e copie o resumo em **Meu plano**.

No Safari e no Firefox o navegador usa o seletor comum, e é preciso escolher a pasta de novo a cada leitura.

A primeira leitura de uma biblioteca grande em rede pode demorar. As próximas aproveitam o que já foi lido. Em **Salvar catálogo** você guarda o resultado em um arquivo e abre em outro computador.

## Excluir

A exclusão funciona no Chrome e no Edge e pede a permissão do navegador. O arquivo **não vai para a lixeira**. Antes de apagar, o site confere se o arquivo ainda tem o mesmo tamanho da última leitura e, no caso de repetidos, se a cópia que fica existe. Uma pasta só sai quando está vazia de verdade: se restar qualquer arquivo, até um que o navegador não mostra, ela fica.

## Mover e renomear

O site nunca grava por cima de um arquivo que já existe. Quando o navegador não consegue mover direto, ele copia, confere a cópia e só então apaga o original. Se a aba fechar no meio, o próximo início avisa e pede para reler a pasta. Só uma aba funciona por vez, para uma não gravar por cima da outra.

Quando a pasta só muda de maiúsculas (`h265` para `H265`), os arquivos passam por uma pasta provisória com `(organizando)` no nome, porque muitos servidores tratam as duas como a mesma.

## Arquivos que o Chrome não mostra

Por segurança, o Chrome esconde dos sites os nomes com `? : " * | < >`, com caracteres invisíveis ou com espaço ou ponto no fim. Em **Limpeza**, arraste a pasta do Finder para a página: o site lista o que está escondido e copia um comando em Python para rodar no servidor. O comando mostra a lista, pede confirmação, não sobrescreve nada e guarda os nomes antigos.

## Mensagem no início do vídeo

O VLC mostra nos primeiros segundos o título gravado dentro do arquivo. Quando esse título não é o nome do episódio, o site trata como mensagem. Para tirar, o lugar do texto vira um espaço vazio que os programas pulam: o tamanho do arquivo não muda, e imagem, som e legendas ficam iguais. Vale para MKV, WebM, MP4 e MOV.

O navegador só sabe gravar o arquivo inteiro de novo, então em muitos vídeos demora. O comando em Python para o servidor troca só o texto, mostra o que achou, pede confirmação e sabe desfazer. Se um vídeo ainda estiver sendo semeado por torrent, o programa de torrent vai notar a mudança.

## Reler só uma pasta

**Reler só esta pasta** confere apenas a pasta aberta e mantém o resto como na última leitura. O resultado é o mesmo de reler tudo quando só ela mudou. Se a pasta foi renomeada, ou se um filme solto ganhou uma pasta, o site procura no mesmo lugar e continua no título.

## Mac e Windows

As decisões, as marcas e a conta do que já foi apagado ficam em cada navegador, então cada computador tem as suas. No Mac, o Chrome esconde os nomes com `? : "`. No Windows, os mesmos arquivos aparecem com esses sinais trocados por outro caractere, e o site tira esse caractere do nome novo ao organizar.

## Pastas

O site reconhece pastas de primeiro nível com nomes como `Filmes`, `Series` e `Desenhos e Animes`. Sem elas, decide pelo conteúdo: se os arquivos têm número de episódio, é série.

## Privacidade

A leitura acontece no navegador. Nenhum vídeo sai do computador sem você mandar. O site só mexe na pasta para excluir, mover ou renomear o que você mandou, sempre com confirmação. Só os títulos são consultados no TVMaze, na Wikipédia e, se você conectar, no TheTVDB. Se você configurar o Telegram e clicar em enviar, os vídeos daquele título vão para o seu grupo. As chaves do robô ficam só no navegador. Catálogo e escolhas ficam no seu navegador.

## Arquivos

| Arquivo | Função |
|---|---|
| `names.js` | limpa nomes e acha temporada e episódio |
| `scan.js` | percorre a pasta e monta o catálogo |
| `media.js` | lê codec, resolução e duração |
| `intro.js` e `notice.js` | acha e tira a mensagem do início, e as telas dela |
| `hevc.js`, `convert.js` | conversão para H.265 e troca segura do arquivo |
| `mend.js` | anota cada troca e desfaz a que parou no meio; mantém a tela ligada |
| `episode.js` | ficha de um vídeo |
| `explorer.js` | no Windows, o link que abre o Explorador na pasta do arquivo |
| `float.js` | avisos que flutuam no pé da tela e somem sozinhos |
| `calm.js` | tela simples ou completa, menus "Mais", quadros que abrem, "?" e filtros recolhidos |
| `weak.js` | em Formatos, a lista dos vídeos por qualidade e a marca "Substituir" |
| `native.js` | conversão fora do navegador: grava a fila em `.organizador` e gera o comando do PowerShell que usa o ffmpeg |
| `sync.js` | junta o que foi feito em duas máquinas, por arquivos em `.organizador`, dentro da pasta |
| `update.js` | avisa quando há versão nova e recarrega a página |
| `quality.js` | nota de qualidade do convertido: escolhe os trechos, mede e mostra |
| `vmaf.js` | trabalhador que abre os dois vídeos e calcula o VMAF com `lib/vmaf.wasm` (código em `tools/vmaf`) |
| `grade.js` | lê o nível de compressão (QP) de H.264 e H.265 dentro do arquivo, para a nota de quem não tem original |
| `telegram.js` | envio de um título para um grupo do Telegram, com um robô do usuário |
| `opening.js` | tirar a intro |
| `folders.js` | visão de pastas em Organizar |
| `monitor.js` | uso do computador |
| `backup.js` | comparação e cópia para outro disco |
| `server.js` | comandos em Python para rodar no servidor |
| `gaps.js` | acha o que falta e o que se repete |
| `tree.js` | calcula os destinos e monta a árvore de pastas |
| `clean.js` | acha repetidos e arquivos fora do lugar |
| `disk.js` | exclui, move e cria pastas, depois da confirmação |
| `catalog.js` | confere o catálogo e o atualiza depois de cada mudança |
| `hidden.js` | arquivos que o Chrome não mostra |
| `title.js` | página de um título |
| `pattern.js` e `standard.js` | modelo dos nomes e a aba Padrão |
| `dub.js` | nomes de episódio em português |
| `split.js` e `cut.js` | cortador de MKV e a tela de corte |
| `plan.js` | explica em frases o que o plano vai fazer |
| `player.js` | assiste e compara vídeos |
| `lib/` | [Mediabunny](https://mediabunny.dev) e o decodificador AC-3 dela (MPL-2.0, com partes do FFmpeg em LGPL), usados só para o som que o navegador não toca |
| `icons.js` | o ícone de cada ação |
| `sweep.js` | limpar a pasta: sobras do download e comando para os atalhos .url |
| `online.js` | capas e listas de episódios |
| `covers.js` | capas guardadas no computador e quadro do vídeo quando não há capa |
| `app.js` | telas e escolhas |
| `tests/` | testes das mudanças na pasta, com um servidor simulado que falha de propósito |

Não há etapa de build. Para testar localmente: `python3 -m http.server`. Depois de mexer em `disk.js`, `scan.js` ou `catalog.js`, rode `node tests/casos.mjs`, `node tests/pasta.mjs` e `node tests/releitura.mjs`. Ao publicar uma mudança, aumente o número `v=` em `index.html`, para o navegador não usar arquivos antigos.

## Fontes

Dados de séries do [TVMaze](https://www.tvmaze.com) (CC BY-SA). Imagens de filmes da Wikipédia. Com chave própria, metadata provided by [TheTVDB](https://thetvdb.com).
