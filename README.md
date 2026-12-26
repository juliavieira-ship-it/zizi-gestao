# Zizi Gestão

Sistema de gestão de marketing: clientes, calendário de posts, tarefas, financeiro, tráfego pago e lançamentos por voz. É um site estático, sem etapa de build.

## 1. Colocar no ar com o GitHub Pages

1. Crie um repositório no GitHub e envie **todo o conteúdo desta pasta** para a raiz dele. No plano gratuito do GitHub, o Pages exige repositório público. Isso é seguro aqui: seus dados e senhas não ficam no código.
2. No repositório, abra **Settings > Pages**.
3. Em **Source**, escolha **Deploy from a branch**, depois `main` e `/ (root)`, e salve.
4. Em alguns minutos o endereço aparece nessa mesma página: `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

Já funciona, com os dados guardados **só naquele navegador**. Para usar no celular e no computador, siga o passo 2.

Arquivos que começam com ponto (`.nojekyll` e `.gitignore`) podem ficar ocultos no seu computador. Se não conseguir enviá-los, o site funciona mesmo assim.

## 2. Guardar os dados na nuvem com o Supabase

1. Crie um projeto em supabase.com.
2. Abra o **SQL Editor**, cole o conteúdo de `supabase/esquema.sql` e execute.
3. Em **Authentication**, crie o seu usuário com e-mail e senha, já confirmado.
4. Ainda em Authentication, **desligue o cadastro de novos usuários**. Só você deve entrar.
5. Nas configurações do projeto, copie o endereço do projeto e a **chave publicável** (`sb_publishable_...`).
6. Cole os dois em `config.js` e envie o arquivo para o GitHub.

> Nunca coloque a chave secreta (`sb_secret_...` ou `service_role`) no `config.js` nem em outro arquivo do repositório. Ela dá acesso a tudo.

## 3. Trazer os dados que já existem

No Zizi antigo, use **Baixar backup**. No novo, use **Restaurar backup** e escolha o arquivo. Não envie o backup para o GitHub: ele tem os dados dos seus clientes.

## 4. Voz com o Claude

O ditado usa o reconhecimento de fala do navegador, que varia de um navegador para outro. Se não houver, use o microfone do teclado.

Para separar o texto em lançamentos há dois caminhos:

- **Sem custo extra:** o app gera um pedido, você cola em qualquer Claude e cola a resposta de volta.
- **Automático:** precisa de uma chave da API do Claude (cobrada por uso, separada da assinatura):
  1. No Supabase, publique a função `supabase/functions/organizar`, com a verificação de JWT desligada. A própria função confere quem entrou.
  2. Nos segredos das funções, crie `ANTHROPIC_API_KEY` com a sua chave. Se quiser outro modelo, crie também `MODELO`.
  3. Em `config.js`, mude `ia` para `true`.

Com a linha de comando do Supabase:

```
supabase link --project-ref SEU-PROJETO
supabase secrets set ANTHROPIC_API_KEY=sua-chave
supabase functions deploy organizar
supabase functions deploy planilha
```

## 5. Anúncios

**Google Ads, automático:** publique a função `supabase/functions/planilha`. Depois, no app, abra **Conexões** e siga o cartão do Google Ads. A planilha precisa estar aberta para leitura por link, então quem tiver o link vê os números.

**Meta Ads e TikTok Ads, por outro Claude:** veja o próximo item.

**Qualquer plataforma, manual:** use **Importar relatório** com CSV ou Excel.

## 6. Conectar outro Claude

**Para alimentar os dados.** No outro Claude, ligue o conector do Supabase e os de anúncios:

- Meta Ads: conector personalizado com o endereço `https://mcp.facebook.com/ads`
- TikTok: conector TikTok for Business, no diretório do Claude

No app, abra **Conexões**, toque em **Copiar pedido** e cole na conversa. Para rodar todo dia, peça que ele agende a tarefa.

O conector do Supabase alcança o banco inteiro. Use um projeto só para o Zizi e revise o que o Claude pedir para gravar.

**Para continuar o desenvolvimento.** Abra o repositório no Claude Code. O arquivo `CLAUDE.md` explica a estrutura e as regras do projeto.

## Instalar como aplicativo

Com o site aberto no celular, use a opção de adicionar à tela de início. No Chrome do computador, use a opção de instalar.

## Testar no computador

```
python3 -m http.server 8000
```

Abra `http://localhost:8000`.
