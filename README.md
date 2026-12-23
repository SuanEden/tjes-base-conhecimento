# Central de Conhecimento TJES

Biblioteca institucional de procedimentos, orientações e soluções de atendimento do Tribunal de Justiça do Espírito Santo.

## Acesso público

- Site de consulta: https://suaneden.github.io/tjes-base-conhecimento/
- A consulta, pesquisa e leitura são públicas.
- A interface permite pesquisar por código, título, categoria, grupo e conteúdo, com normalização de acentos, filtros e ordenação.
- A biblioteca oficial é `biblioteca-tjes.json`; `versao.json` identifica sua versão e integridade.

## Edição

O botão **Editar** liga o modo de edição para conhecimentos, textos da extensão e unidades. Nada é gravado no site: as alterações ficam no navegador e saem no arquivo `tjes-alteracoes.json` (botão **Baixar alterações**), que depois é aplicado no repositório.

Também dá para renomear categorias; criar, renomear e excluir grupos de textos, mover textos entre grupos e escolher os favoritos; e, no painel do mapa, editar endereços e contatos e renomear ou excluir comarcas.

A pasta `api/` é o antigo serviço de publicação para Vercel e não é usada pela página atual.

## Integrações consumidoras

- **Site offline** [tjes-contingencia-demo](https://github.com/SuanEden/tjes-contingencia-demo): consulta o manifesto, valida os registros e atualiza a cópia local/IndexedDB.
- **Extensão** [assistente-tjes-assyst](https://github.com/SuanEden/assistente-tjes-assyst): consulta a biblioteca central e armazena uma cópia local. A atualização ocorre quando o usuário executa a ação de atualização da extensão, conforme sua configuração atual.

A biblioteca é compartilhada; dados estruturados do Assyst e modelos SATE permanecem separados.

## Alterações locais

- **Baixar alterações** gera o arquivo com o que foi editado neste navegador.
- **Descartar** apaga as alterações locais e volta à versão publicada.

## Integridade e testes

- `biblioteca-tjes.json`: schema v1, IDs originais preservados, IDs únicos sem distinção entre maiúsculas/minúsculas e campo `text` obrigatório.
- `versao.json`: versão do conteúdo, quantidade de registros e SHA do blob Git.
- Teste de integridade: `node --test tests/validate.mjs`.
- Testes de navegador: `node tests/e2e.cjs` (com `node tests/server.mjs` rodando): busca, artigo, favoritos, edição das três abas, computador e celular.

## Segurança

- A página é estática e pública: o modo de edição não grava nada no site, por isso não pede senha.

## Publicar pelo site

Com o endereço do script em `publicar.json`, o modo de edição mostra o botão **Publicar**. O script (`publicar/Code.gs`) confere a senha e guarda os dados no Google Drive de quem o criou; o site e a extensão leem de lá e usam os arquivos deste repositório como reserva. Depois da primeira publicação, mudanças feitas só no repositório deixam de aparecer para o arquivo publicado. Configuração em [publicar/LEIA-ME.md](publicar/LEIA-ME.md).

## Extensão

A extensão Assistente TJES lê deste site os conhecimentos, os textos (`textos-extensao.json`) e os endereços (`unidades.json`). O campo `ref` de cada texto e o `id` de cada endereço ligam o item ao que existe na extensão: não os remova. O site é a fonte; não gere `textos-extensao.json` de novo a partir da extensão sem preservar as edições.
