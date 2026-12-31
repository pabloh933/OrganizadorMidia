# Organizador da mídia

Site que analisa uma pasta de filmes, séries e desenhos direto no navegador.

**Abrir:** https://pabloh933.github.io/OrganizadorMidia/

## O que faz

- Lista os títulos e mede o espaço de cada um e de cada episódio.
- Lê o começo dos vídeos para dizer se são H.264, H.265 ou outro formato, com resolução e duração.
- Mostra episódios e temporadas que faltam, repetidos, nomes fora do padrão e sobras de download.
- Sugere nome e pasta de destino. Você decide: aplicar, manter ou revisar.
- Mostra a árvore de pastas como está e como vai ficar. Dá para arrastar títulos, criar pastas e baixar a lista de mudanças.
- Aponta cópias repetidas, episódios cortados, programas e sobras de download, e deixa você escolher qual cópia fica.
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

A leitura acontece no navegador. Os vídeos não são enviados. A única ação que mexe na pasta é excluir, sempre com confirmação. Só os títulos são consultados no TVMaze, na Wikipédia e, se você conectar, no TheTVDB. Catálogo e escolhas ficam no seu navegador.

## Arquivos

| Arquivo | Função |
|---|---|
| `names.js` | limpa nomes e acha temporada e episódio |
| `scan.js` | percorre a pasta e monta o catálogo |
| `media.js` | lê codec, resolução e duração |
| `gaps.js` | acha o que falta e o que se repete |
| `tree.js` | calcula os destinos e monta a árvore de pastas |
| `clean.js` | acha repetidos e arquivos fora do lugar |
| `remove.js` | exclui da pasta depois da confirmação |
| `online.js` | capas e listas de episódios |
| `app.js` | telas e escolhas |

Não há etapa de build. Para testar localmente: `python3 -m http.server`. Ao publicar uma mudança, aumente o número `v=` em `index.html`, para o navegador não usar arquivos antigos.

## Fontes

Dados de séries do [TVMaze](https://www.tvmaze.com) (CC BY-SA). Imagens de filmes da Wikipédia. Com chave própria, metadata provided by [TheTVDB](https://thetvdb.com).
