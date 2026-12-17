# CRM Corsino Imóveis

CRM interno da Lumix Agency para a Corsino Imóveis: acompanhamento dos leads do curso TTI (Técnico em Transações Imobiliárias), dos documentos de matrícula, do follow-up automático e das objeções.

Front-end apenas. Conversa com o Supabase **SDR** (tabelas, views, RLS e bucket privado `corsino`). O atendimento da IA e o follow-up rodam em workflows do n8n que gravam nas mesmas tabelas.

## Stack

- React 19 + Vite + TypeScript (estrito)
- Tailwind CSS v4 + shadcn/ui
- TanStack Router (rotas por arquivo)
- Recharts
- `@supabase/supabase-js`

## Variáveis de ambiente

Crie um `.env` na raiz (veja `.env.example`):

```
VITE_SUPABASE_URL=https://<projeto>.supabase.co
VITE_SUPABASE_ANON_KEY=<chave publishable/anon>
```

No EasyPanel, as duas variáveis precisam estar definidas como **build args** (o Dockerfile já as recebe).

## Rodando

```
npm install
npm run dev
```

## Build

```
npm run build
```

Saída em `dist/` (site estático servido pelo nginx do Dockerfile, porta 80, com fallback de SPA).

## Rotas

| Rota        | Descrição                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------- |
| `/login`    | Login com e-mail e senha (Supabase Auth)                                                    |
| `/`         | Dashboard: leads, cursos vendidos, taxa de conversão, prontos pra fechar e gráficos diários |
| `/leads`    | Lista de leads com busca por nome/número; ao abrir: dados, documentos, resumo e conversa    |
| `/followup` | Follow-up: métricas, número do WhatsApp (liga/desliga), gráfico e histórico                 |
| `/objecoes` | Pipeline de objeções (uma coluna por objeção) e gráfico das maiores objeções                |

## Acesso

Usuários são criados manualmente no Supabase Auth (não há cadastro). Além de existir no Auth, o usuário precisa estar na tabela `corsino_usuarios`: sem isso o login funciona, mas nenhum dado aparece (o RLS bloqueia).

```sql
insert into corsino_usuarios (user_id, email, nome)
select id, email, 'Nome' from auth.users where email = 'email@exemplo.com';
```

## Banco (prefixo `corsino_`)

- `corsino_leads`: um lead por contato do WhatsApp (status, dados coletados, objeção, compra, follow-up)
- `corsino_v_leads`: view do lead com a situação dos documentos obrigatórios
- `corsino_documentos` + bucket privado `corsino`: documentos de matrícula (recebidos no WhatsApp ou enviados pelo CRM)
- `corsino_mensagens`: conversa completa (lead, IA e Rogério), que é a memória do agente
- `corsino_followups`: follow-ups enviados e quando o lead respondeu
- `corsino_instancias`: número conectado na Evolution, com as chaves de follow-up e de atendimento da IA
- `corsino_config`: regras do follow-up (etapas, janela) e endereços usados pelos workflows

Deploy: todo commit precisa estar no GitHub antes do deploy no EasyPanel.
