# Login e salvamento na nuvem (Supabase)
1. Crie um projeto grátis em supabase.com.
2. SQL Editor → cole e rode `supabase/schema.sql`.
3. Authentication → Providers → Email: para testar rápido, desative "Confirm email".
4. Project Settings → API: copie a Project URL e a chave `anon public`.
5. Copie `.env.example` para `.env` e preencha as duas variáveis.
6. `npm install && npm run dev`. Sem o `.env`, o app roda sem login (só neste navegador).
7. Para acessar de qualquer dispositivo, publique na Vercel ou Netlify (build: `npm run build`, pasta: `dist`)
   e cadastre as mesmas duas variáveis nas configurações do site.
