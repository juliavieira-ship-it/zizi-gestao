# Zizi Gestão: guia para o Claude

Sistema de gestão de marketing de uma profissional autônoma brasileira, com 6 a 15 clientes. Responda em português simples: ela não é programadora.

## Estrutura

HTML, CSS e JavaScript puros, sem build. A ordem dos scripts em `index.html` importa.

| Arquivo | Função |
|---|---|
| `config.js` | Endereço e chave publicável do Supabase |
| `plataforma.js` | Fora do Claude, cria `window.claude.use()` com `db`, `sample`, `dictation`, `downloads` e `mcp` |
| `base.js` | Datas, números, formulários (`FORM`), indicadores, fórmulas e leitura de CSV |
| `exemplo.js` | Dados inventados do modo de demonstração, nunca gravados |
| `app.js` | Telas (`T`), ações (`AC`), voz, importação, conexões e início |
| `estilo.css` | Visual, com as cores em variáveis no topo |
| `sw.js` | Uso sem internet, rede primeiro |
| `supabase/` | Esquema do banco e funções do servidor |

O mesmo `app.js` roda como artifact do Claude e aqui. Não chame Supabase nem `localStorage` direto no `app.js`: isso é papel do `plataforma.js`. `window.ZIZI` só existe fora do Claude.

## Dados

Tabela única `registros (dono, colecao, id, dados jsonb)`, com RLS por dono. No modo local, o mesmo conteúdo fica em `localStorage['zizi-dados']`.

- `clientes`: nome, contato, servico, mensalidade, dia, inicio, fim, objetivo, verbaMeta, verbaGoogle, verbaTiktok, metaInd, metaValor, notas, painel
- `posts`: titulo, clienteId, rede, data, hora, formato, status, legenda, link
- `tarefas`: titulo, clienteId, prazo, etapa, prioridade, notas
- `lancamentos`: tipo (`Entrada` ou `Saída`), descricao, valor, clienteId, categoria, data, pago, pagoEm, mens
- `trafego`: um registro por cliente, plataforma e mês, com `linhas`
- `indicadores`: nome, formula, formato, melhor
- `conexoes`: plataforma, planilha, aba, clienteId, contas, nome, ultima, erro
- `config`: registro `app` com real, painel, semGuia

Listas de opções válidas (redes, status, etapas, objetivos) ficam no começo do `base.js`. Datas são `AAAA-MM-DD`, meses `AAAA-MM`, valores são números em reais.

**Mensalidades não são gravadas até serem recebidas.** Elas nascem do contrato, em `mensalidades()`. O recebimento grava `lancamentos/mens_<clienteId>_<AAAA-MM>` com `mens` preenchido.

## Gravar pelo conector do Supabase

O SQL do conector ignora o RLS e não tem `auth.uid()`. Em `insert`, informe `dono`, copiado de um registro existente. Leia antes de alterar, mude só o campo pedido com `dados || '{...}'::jsonb` e confirme com ela antes de apagar algo.

Números de anúncios entram sempre pela função, que atualiza sem duplicar:

```sql
select * from importar_trafego('ID_DO_CLIENTE', 'Meta Ads',
  '[{"d":"2026-12-25","c":"Campanha","gasto":10.5,"impressoes":900,"alcance":700,"cliques":12,"conversas":3,"leads":0,"compras":0,"receita":0,"seguidores":0}]'::jsonb);
```

- Uma linha por campanha e por dia. Nunca estime: o que a plataforma não informou é 0.
- Só leia as contas de anúncio. Não crie, pause nem edite campanhas sem pedido claro.
- Na primeira vez, confirme com ela qual conta é de qual cliente.
- No fim, compare o gasto gravado com o da plataforma.

## Regras

- Nunca grave chave secreta, senha, backup ou dado de cliente no repositório, que pode ser público.
- Texto vindo de dados entra no HTML sempre por `esc()`.
- Fórmulas passam por `calc()`. Nunca use `eval`.
- Nada ditado por voz é salvo sem a tela de conferência.
- Confira cada mudança em 1360 px e 390 px, no tema claro e no escuro.
- Ao publicar arquivos novos, atualize a lista e o nome do cache em `sw.js`.

## Visual

Vinho `#852833`, ocre `#E39C48`, vinho escuro `#5C1A24` e creme `#F5E7D6`. Títulos em Schibsted Grotesk 800, texto em Inter. Blocos chapados, cantos retos, sem sombras. O logo não deve ser redesenhado.

## Próximos passos

Ligar a leitura da Meta e do TikTok, publicar posts direto nas redes e enviar áudio já gravado.
