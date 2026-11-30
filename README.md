# Central de Conhecimento TJES

Biblioteca institucional de procedimentos, orientações e soluções de atendimento do Tribunal de Justiça do Espírito Santo.

## Interface

A interface utiliza a linguagem visual e os padrões de interação da Base-InteligencIA como referência de apresentação, adaptados à identidade e às operações da biblioteca TJES. O tema escuro, cartões, hierarquia de resultados e controles de pesquisa foram reaproveitados; o conteúdo e os dados continuam sendo exclusivamente os 472 conhecimentos do TJES. Nenhum registro do projeto de referência é importado.

## Acesso público

- Site de consulta: https://suaneden.github.io/tjes-base-conhecimento/
- A consulta, pesquisa e leitura são públicas.
- A interface permite pesquisar por código, título, categoria, grupo e conteúdo, com normalização de acentos, filtros e ordenação.
- A biblioteca oficial é `biblioteca-tjes.json`; `versao.json` identifica sua versão e integridade.

## Administração

A interface separa consulta pública de operações administrativas. Visitantes não autenticados podem pesquisar e ler, mas não podem criar, editar, remover, importar, restaurar ou publicar conhecimentos.

O painel administrativo usa GitHub OAuth. A autorização é restrita aos logins definidos em `GITHUB_ALLOWED_USERS`. As sessões são armazenadas em cookie HttpOnly, Secure e SameSite, criptografadas com `SESSION_SECRET`; as operações de publicação exigem proteção CSRF e conferência da origem.

### Hospedagem necessária

GitHub Pages hospeda apenas arquivos estáticos e não executa as funções de servidor. Para autenticação e publicação, o mesmo repositório deve estar implantado em Vercel, na raiz do projeto, com as funções de `api/`.

Configure na Vercel, no ambiente Production:

| Variável | Finalidade |
|---|---|
| `GITHUB_CLIENT_ID` | ID da GitHub OAuth App |
| `GITHUB_CLIENT_SECRET` | Segredo da OAuth App |
| `SESSION_SECRET` | Segredo aleatório com pelo menos 32 caracteres |
| `GITHUB_ALLOWED_USERS` | Logins GitHub autorizados, separados por vírgula |
| `PUBLIC_BASE_URL` | URL HTTPS fixa do painel Vercel, sem barra final |

Crie uma GitHub OAuth App com:

- Homepage URL: `PUBLIC_BASE_URL`
- Authorization callback URL: `PUBLIC_BASE_URL/api/auth?action=callback`
- Escopo solicitado pelo fluxo: `public_repo read:user`

Após configurar as variáveis, faça redeploy. Não coloque Client Secret, SESSION_SECRET ou tokens no repositório, no HTML ou em arquivos públicos. A autorização deve ser concedida apenas a pessoas responsáveis pela manutenção da biblioteca.

### Fluxo de administração

1. Entre com uma conta GitHub autorizada.
2. Crie ou edite conhecimentos; as alterações são salvas como rascunho local no navegador.
3. Exporte um backup antes de alterações importantes.
4. Revise o conteúdo e selecione **Publicar alterações**.
5. O servidor verifica sessão, CSRF, versão esperada, SHA-1 do blob de origem, formato, IDs únicos e limites de tamanho.
6. A publicação atualiza `biblioteca-tjes.json` e `versao.json` no mesmo commit. Se a base tiver sido alterada por outra pessoa, a publicação é recusada para evitar sobrescrita.

Rascunhos são locais ao navegador e não são sincronizados entre computadores. Use backup para transportar rascunhos. A publicação oficial é explícita e não ocorre ao salvar um rascunho.

## Integrações consumidoras

- **Site offline** [tjes-contingencia-demo](https://github.com/SuanEden/tjes-contingencia-demo): consulta o manifesto, valida os registros e atualiza a cópia local/IndexedDB.
- **Extensão** [assistente-tjes-assyst](https://github.com/SuanEden/assistente-tjes-assyst): consulta a biblioteca central e armazena uma cópia local. A atualização ocorre quando o usuário executa a ação de atualização da extensão, conforme sua configuração atual.

A biblioteca é compartilhada; dados estruturados do Assyst e modelos SATE permanecem separados.

## Backup e recuperação

- Exportar backup gera um JSON com os registros do rascunho atual.
- Importar backup substitui o rascunho local após validação e confirmação.
- Restaurar base publicada descarta as alterações locais e recarrega a biblioteca oficial.
- Antes de limpar os dados do navegador ou trocar de dispositivo, exporte o backup necessário.

## Integridade e testes

- `biblioteca-tjes.json`: schema v1, IDs originais preservados, IDs únicos sem distinção entre maiúsculas/minúsculas e campo `text` obrigatório.
- `versao.json`: versão do conteúdo, quantidade de registros e SHA do blob Git.
- Teste de integridade: `node --test tests/validate.mjs`.
- Testes de navegador: Chromium com pesquisa, leitura, filtros, sessão administrativa simulada, CRUD de rascunho, backup e breakpoints de 320, 390, 768 e 1440 px.

## Segurança e limitações

- GitHub Pages não oferece autenticação de servidor; por isso, o painel administrativo deve ser acessado pela hospedagem Vercel configurada.
- A configuração OAuth e os segredos de ambiente são dependências de implantação, não podem ser substituídos por senha embutida no frontend.
- O OAuth App com escopo `public_repo` concede acesso a repositórios públicos do usuário. Para restringir permissões no futuro, planeje migrar para GitHub App com acesso somente a este repositório.
- Antes de ampliar o número de administradores, configure revisão e proteção de branch no GitHub.
