# Botão Publicar: configuração (uma vez só)

Use a sua conta pessoal do Google se a do trabalho não deixar publicar para "Qualquer pessoa".

## 1. Criar o token no GitHub
1. Abra https://github.com/settings/personal-access-tokens/new
2. Nome: `publicar-base`. Validade: a que preferir (quando vencer, é preciso criar outro).
3. Repository access: **Only select repositories** → `tjes-base-conhecimento`.
4. Permissions → Repository permissions → **Contents: Read and write**.
5. Clique em **Generate token** e copie. Não mande o token para ninguém, nem para o Claude.

## 2. Criar o script no Google
1. Abra https://script.google.com e clique em **Novo projeto**. Nome: `Publicar Base`.
2. Apague o que estiver no arquivo `Code.gs` e cole o conteúdo de [Code.gs](Code.gs).
3. Clique na engrenagem **Configurações do projeto** → **Propriedades do script** e crie:
   - `GITHUB_TOKEN`: o token copiado.
   - `SENHA`: a senha que você vai digitar ao publicar (mínimo 8 caracteres; use uma que não use em outro lugar).
4. Clique em **Salvar**.

## 3. Publicar o script
1. **Implantar** → **Nova implantação** → tipo **App da Web**.
2. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**.
3. Autorize quando o Google pedir.
4. Copie o endereço que termina em `/exec`.

## 4. Ligar o botão
Mande o endereço `/exec` para o Claude (o endereço pode ser compartilhado; a senha e o token não).

## Depois
No site: **Editar** → faça as mudanças → **Publicar** → digite a senha. Leva de 1 a 3 minutos para aparecer.
Para desfazer uma publicação, o histórico fica no GitHub.
