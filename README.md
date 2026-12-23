# Sam Esthetic Lash

A loja usa React, Vite, Node 22 e npm. O pacote estático fica em `dist/`. O domínio é [samestheticlash.shop](https://samestheticlash.shop). A Hostinger acompanha o ramo `main` deste repositório.

## Edição e testes

```sh
npm ci --ignore-scripts
npm run dev
npm test -- --maxWorkers=2 --minWorkers=1
npx tsc -p tsconfig.app.json --noEmit
node scripts/check-database.mjs
npm run build
npm run preview -- --host 127.0.0.1
```

Use as variáveis de `.env.example` em `.env.local` para desenvolvimento. O arquivo `.env.production` contém somente a URL e a chave publicável do projeto da Sam. A prévia usa esse projeto real. Pedidos e alterações administrativas na prévia podem gravar dados. Os testes unitários usam valores fictícios. O contador de visitas ignora domínios locais.

## Operação

- O projeto [sam-esthetic-lash](https://supabase.com/dashboard/project/rluwmwgaipaigfdjxqdw) fica em São Paulo. O banco aplica RLS às 13 tabelas. Os usuários do painel ficam em `admin_users`. A sessão assinada expira após 24 horas e deve ser renovada na mudança de servidor.
- Fotos usam o espaço público `product-images`. A função `admin-image` exige sessão administrativa e grava um arquivo novo. Os PDFs ficam em `order-pdfs`, privado. O painel gera links de 10 minutos ao abrir o pedido.
- As funções estão em `supabase/functions`. A loja usa chave publicável e sessão própria. O painel valida a assinatura em cada operação protegida. Para qualquer alteração, revisar a autorização no próprio manipulador antes de publicar. O acesso administrativo ao banco e as chaves de terceiros ficam apenas no servidor.
- As chaves `GOOGLE_MAPS_API_KEY` (Routes API), `STRIPE_LIVE_API_KEY` e, se houver ambiente de testes separado, `STRIPE_TEST_API_KEY` pertencem aos [segredos do servidor](https://supabase.com/dashboard/project/rluwmwgaipaigfdjxqdw/functions/secrets). A função de pagamento prioriza a chave real. Nunca misture as credenciais de teste e produção.
- O webhook da Stripe deve receber `checkout.session.completed` e `checkout.session.async_payment_succeeded` em `https://rluwmwgaipaigfdjxqdw.supabase.co/functions/v1/stripe-webhook`. A confirmação consulta a Stripe e confere referência, moeda, valor e status antes da baixa.
- `node scripts/check-sam.mjs` testa o servidor novo com leituras e solicitações inválidas sem gerar compra. Verifique separadamente os resultados que indicam chave ausente.
- Os SQL antigos e as integrações desativadas ficam em `archive/`. A primeira instalação combinou esses arquivos com `drizzle/migrations`. O teste `scripts/check-database.mjs` usa PostgreSQL em memória e simula os objetos gerenciados pelo Supabase. O script de inicialização destina-se exclusivamente a um projeto vazio. A automação de venda em `scripts/activate.sql` já está instalada. Não reaplique o histórico nem os registros de exemplo sobre a loja.

## Publicação e retorno

A migração está no ramo `infra/supabase`. Ele remove a cópia programada do Git da conta anterior. A publicação acontece apenas após integrar a mudança em `main`. Até lá, o sistema anterior continua recebendo os dados.

1. Validar em ambiente controlado o frete, checkout, retorno de pagamento, webhook, login administrativo, upload e PDF. Manter os pagamentos pendentes do sistema anterior sob acompanhamento.
2. Combinar uma janela curta sem novas gravações na origem. Conferir as alterações posteriores à cópia inicial, incluindo arquivos atualizados, remoções e pedidos pendentes. Comparar por identificador e conteúdo, sem aplicar cegamente registros antigos.
3. Na sincronização final, usar transação com bloqueio das gravações de pedidos e estoque no destino. Suspender o gatilho `paid_order_into_pos` apenas nessa transação enquanto importar o histórico e as vendas já registradas. Reativar e conferir estoque, pagamentos, vendas e contagens antes de confirmar a transação. Verificar também que não ficou nenhuma URL antiga de mídia. Abortar se a conciliação falhar.
4. Conferir os commits de ambos os repositórios e as variáveis de ambiente na Hostinger. Integrar o ramo, acompanhar a publicação, testar o domínio real e conferir o webhook ativo antes de liberar novas vendas. Revisar a antiga sincronização com o Lovable depois da estabilização.
5. Para retorno, a versão anterior da Hostinger é `49bfe807a7053c4aa844007517e02fce4d31e95a`. Se já existirem gravações no novo banco, suspender vendas e reconciliá-las antes de apontar para o antigo. Preservar as duas origens e evitar eventos duplicados.
