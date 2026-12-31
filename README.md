# Organizador da mídia

Site que analisa uma pasta de filmes, séries e desenhos direto no navegador.

**Abrir:** https://pabloh933.github.io/OrganizadorMidia/

## O que faz

- Lista os títulos e mede o espaço de cada um e de cada episódio.
- Lê o começo dos vídeos para dizer se são H.264, H.265 ou outro formato, com resolução e duração.
- Mostra episódios e temporadas que faltam, repetidos, nomes fora do padrão e sobras de download.
- Sugere nome e pasta de destino. Você decide: aplicar, manter ou revisar.
- Abre cada título em uma página só dele: temporadas como subpastas em que se entra com um clique, episódios que faltam no lugar, e ajuste de temporada, número, nome e pasta de cada arquivo, um a um ou vários de uma vez. O botão **Organizar esta pasta agora** aplica só aquele título.
- Explica em frases o que será feito, com antes e depois: em cada título, no total do plano e na tela de confirmação.
- Tem um padrão de nomes editável: nome, ano, qualidade, formato e origem, por categoria, com exemplos dos próprios títulos.
- Troca nomes de episódio em inglês pelo título em português, buscado no TheTVDB e na Wikipédia, com a tradução do navegador como último recurso.
- Divide vídeos MKV que têm mais de um episódio, sem converter: acha a troca de episódio pelas telas pretas, mostra antes e depois, e mantém dublagens e legendas. O original só sai do lugar depois que as partes são conferidas.
- Mostra a árvore de pastas como está e como vai ficar. Dá para arrastar títulos, criar pastas e baixar a lista de mudanças.
- Reúne as duplicatas por título, com escolha automática só quando título e duração batem, e pode separá-las em uma pasta `Duplicatas` em vez de apagar.
- Aponta cópias repetidas, episódios cortados, programas e sobras de download, e deixa você escolher qual cópia fica.
- Toca os vídeos e compara cópias lado a lado, em sincronia, para você decidir qual fica.
- Abre o lugar do arquivo no Finder e cria pasta para vídeos soltos.
- Exclui da pasta o que você confirmar: um arquivo, um título, uma pasta ou tudo o que foi marcado.
- Busca capas e listas oficiais de episódios pelo título.

## Como usar

1. Abra o site no Chrome ou no Edge de um computador.
2. Clique em **Escolher pasta** e aponte para a pasta da mídia. Pasta de rede também serve, desde que esteja conectada.
3. Marque as decisões e copie o resumo em **Meu plano**.

No Safari e no Firefox o navegador usa o seletor comum, e é preciso escolher a pasta de novo a cada leitura.

A primeira leitura de uma biblioteca grande em rede pode demorar. As próximas aproveitam o que já foi lido. Em **Salvar catálogo** você guarda o resultado em um arquivo e abre em outro computador.

## Excluir

A exclusão funciona no Chrome e no Edge e pede a permissão do navegador. O arquivo **não vai para a lixeira**. Antes de apagar, o site confere se o arquivo ainda tem o mesmo tamanho da última leitura e, no caso de repetidos, se a cópia que fica existe. Pastas que ficam vazias também saem.

## Pastas

O site reconhece pastas de primeiro nível com nomes como `Filmes`, `Series` e `Desenhos e Animes`. Sem elas, decide pelo conteúdo: se os arquivos têm número de episódio, é série.

## Privacidade

A leitura acontece no navegador. Os vídeos não são enviados. O site só mexe na pasta para excluir, mover ou renomear o que você mandou, sempre com confirmação. Só os títulos são consultados no TVMaze, na Wikipédia e, se você conectar, no TheTVDB. Catálogo e escolhas ficam no seu navegador.

## Arquivos

| Arquivo | Função |
|---|---|
| `names.js` | limpa nomes e acha temporada e episódio |
| `scan.js` | percorre a pasta e monta o catálogo |
| `media.js` | lê codec, resolução e duração |
| `gaps.js` | acha o que falta e o que se repete |
| `tree.js` | calcula os destinos e monta a árvore de pastas |
| `clean.js` | acha repetidos e arquivos fora do lugar |
| `disk.js` | exclui, move e cria pastas, depois da confirmação |
| `title.js` | página de um título |
| `pattern.js` e `standard.js` | modelo dos nomes e a aba Padrão |
| `dub.js` | nomes de episódio em português |
| `split.js` e `cut.js` | cortador de MKV e a tela de corte |
| `plan.js` | explica em frases o que o plano vai fazer |
| `player.js` | assiste e compara vídeos |
| `lib/` | [Mediabunny](https://mediabunny.dev) e o decodificador AC-3 dela (MPL-2.0, com partes do FFmpeg em LGPL), usados só para o som que o navegador não toca |
| `online.js` | capas e listas de episódios |
| `app.js` | telas e escolhas |

Não há etapa de build. Para testar localmente: `python3 -m http.server`. Ao publicar uma mudança, aumente o número `v=` em `index.html`, para o navegador não usar arquivos antigos.

## Fontes

Dados de séries do [TVMaze](https://www.tvmaze.com) (CC BY-SA). Imagens de filmes da Wikipédia. Com chave própria, metadata provided by [TheTVDB](https://thetvdb.com).
