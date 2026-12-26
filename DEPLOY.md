# CONQUER — Deploy em 3 Minutos

## 1. Criar projeto no Supabase (gratis)

1. Acesse https://supabase.com e crie uma conta
2. Clique em **New Project**
3. Nome: `conquer-platform`
4. Senha do banco: anote uma senha forte
5. Regiao: **South America (Sao Paulo)**
6. Aguarde o projeto ser criado (~2 min)
7. Va em **Settings > API** e copie:
   - `Project URL` → sera o `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → sera o `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 2. Criar tabelas no banco

1. No Supabase, va em **SQL Editor**
2. Clique em **New Query**
3. Cole o conteudo do arquivo `supabase/migrations/001_initial_schema.sql`
4. Clique **Run**

## 3. Subir para GitHub

```bash
# No terminal, na pasta do projeto:
git init
git add -A
git commit -m "CONQUER platform - initial commit"
gh repo create conquer-platform --private --source=. --push
```

Ou crie o repositorio manualmente no GitHub e faca o push.

## 4. Deploy na Vercel (gratis)

1. Acesse https://vercel.com e faca login com GitHub
2. Clique **Add New > Project**
3. Importe o repositorio `conquer-platform`
4. Em **Environment Variables**, adicione:
   - `NEXT_PUBLIC_SUPABASE_URL` = (URL do passo 1)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = (key do passo 1)
   - `NEXT_PUBLIC_SITE_URL` = (sera preenchido apos o deploy)
5. Clique **Deploy**
6. Apos o deploy, copie a URL (ex: conquer-platform.vercel.app)
7. Volte em Environment Variables e atualize `NEXT_PUBLIC_SITE_URL` com essa URL
8. Faca um Redeploy

## 5. Dominio personalizado (opcional)

Na Vercel, va em **Settings > Domains** e adicione seu dominio.

## Pronto!

O site estara acessivel em https://conquer-platform.vercel.app (ou seu dominio).
