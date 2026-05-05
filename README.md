# Controle de Presença

MVP em Next.js App Router para registrar presença em eventos acadêmicos com QR Code dinâmico, token único e Supabase/PostgreSQL.

## Stack

- Next.js App Router
- Supabase PostgreSQL
- QR Code com `qrcode`
- Deploy na Vercel

## Configuração

1. Crie um projeto no Supabase.
2. Abra o SQL Editor e execute `database/schema.sql`.
3. Crie `.env.local` com:

```bash
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key
```

Use a service role key apenas no servidor. Ela não é exposta ao navegador.

## Rodar localmente

```bash
npm install
npm run dev
```

Abra `http://localhost:3000/admin/checkin`.

## Rotas

- `GET /api/current-token`: retorna token atual, URL do QR Code e contador.
- `POST /api/validate-token`: valida token e registra presença.
- `GET /api/attendances/export`: exporta CSV.
- `/admin/checkin`: tela do evento com QR Code, token e contador.
- `/presenca?token=XYZ`: formulário do aluno.

## Concorrência

A rota `POST /api/validate-token` chama a função PostgreSQL `register_attendance`. Ela executa a checagem do aluno, bloqueio do token, registro da presença, marcação de uso e criação do próximo token dentro da mesma transação. Assim, múltiplos envios com o mesmo token competem no banco e apenas o primeiro válido consome o token.

## Deploy Vercel

1. Publique o projeto em um repositório.
2. Importe na Vercel.
3. Configure `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` nas Environment Variables.
4. Faça o deploy gratuito.
