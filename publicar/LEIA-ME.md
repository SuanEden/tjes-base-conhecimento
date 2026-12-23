# Botão Publicar: configuração (uma vez só)

Use a sua conta pessoal do Google se a do trabalho não deixar publicar para "Qualquer pessoa".

1. Abra https://script.google.com e clique em **Novo projeto**. Nome: `Publicar Base`.
2. Apague o que estiver lá e cole o código de `Code.gs`.
3. Na linha `var SENHA = 'troque-esta-senha';`, escreva a sua senha entre as aspas (mínimo 8 caracteres; uma que você não use em outro lugar). Clique em salvar.
4. **Implantar** → **Nova implantação** → tipo **App da Web**. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**.
5. Autorize quando o Google pedir (ele pede acesso ao seu Drive). Se avisar que o app não foi verificado, é o seu próprio script: **Avançado** → continuar.
6. Copie o endereço que termina em `/exec` e mande para o Claude. O endereço pode ser compartilhado; a senha não.

## Depois

No site: **Editar** → faça as mudanças → **Publicar** → digite a senha.

As publicações ficam na pasta **Base TJES - publicações** do seu Drive, com uma cópia da versão anterior a cada vez.

Para trocar a senha, mude a linha, salve e use **Implantar** → **Gerenciar implantações** → editar → **Nova versão** (o endereço continua o mesmo).
