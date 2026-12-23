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
- A chave restrita `STRIPE_LIVE_API_KEY` fica nos [segredos do servidor](https://supabase.com/dashboard/project/rluwmwgaipaigfdjxqdw/functions/secrets). Use `STRIPE_TEST_API_KEY` somente em ambiente de testes separado. A função de pagamento prioriza a chave real. Nunca misture as credenciais de teste e produção.
- O webhook da Stripe deve receber `checkout.session.completed` e `checkout.session.async_payment_succeeded` em `https://rluwmwgaipaigfdjxqdw.supabase.co/functions/v1/stripe-webhook`. A confirmação consulta a Stripe e confere referência, moeda, valor e status antes da baixa.
- `node scripts/check-sam.mjs` testa o servidor novo com leituras e solicitações inválidas sem gerar compra. Verifique separadamente os resultados que indicam chave ausente.
- Os SQL antigos e as integrações desativadas ficam em `archive/`. A primeira instalação combinou esses arquivos com `drizzle/migrations`. O teste `scripts/check-database.mjs` usa PostgreSQL em memória e simula os objetos gerenciados pelo Supabase. O script de inicialização destina-se exclusivamente a um projeto vazio. A automação de venda em `scripts/activate.sql` já está instalada. Não reaplique o histórico nem os registros de exemplo sobre a loja.

## Entrega por CEP

A função `local-route-freight` usa uma tabela local de rotas, sem Google Maps ou serviço pago de roteamento. A consulta ao ViaCEP usa só o CEP para conferir rua, cidade e UF. O servidor assina a cotação por seis horas para aquele CEP e número. O checkout exige a cotação e recalcula tudo. CEP desconhecido, sem rua confirmada ou sem rota não libera pagamento. O WhatsApp serve apenas para suporte.

A tabela cobre 4.923 CEPs de Aparecida de Goiânia e 12.640 de Goiânia. A saída é o CEP 74963-580. O cálculo usa um ponto representativo de cada CEP, não a porta de cada imóvel. Trajetos com menos de 5 km custam R$ 7. A partir de 5 km, cada quilômetro custa R$ 1,20, com arredondamento do total para centavos. Acima de R$ 500 em produtos após o desconto, o frete é grátis para rotas válidas. A transição de R$ 7 para R$ 6 aos 5 km reproduz a regra original.

### Atualizar a tabela

Use uma pasta de trabalho separada. Baixe os dois arquivos ZIP do [CNEFE 2022 do IBGE](https://ftp.ibge.gov.br/Cadastro_Nacional_de_Enderecos_para_Fins_Estatisticos/Censo_Demografico_2022/Arquivos_CNEFE/CSV/Municipio/52_GO/) e salve como `5201405.zip` e `5208707.zip`. Salve o [extrato Centro-Oeste da Geofabrik](https://download.geofabrik.de/south-america/brazil/centro-oeste.html) como `co.pbf`. Com Python 3.12 e a biblioteca osmium 4.4.0, execute a partir dessa pasta:

```sh
python /caminho/do/repositorio/scripts/freight-map.py --prepare --build
```

O script agrupa pontos distintos do censo por CEP e exclui centros muito dispersos. Seleciona uma via de acesso até 180 m do ponto, estima tempo de viagem por classe de via e soma os metros das ruas percorridas. Considera sentidos de circulação e restrições simples de conversão em nós. Não prevê trânsito, bloqueios recentes ou todas as restrições complexas. Revise a cobertura e as distâncias, rode os testes e publique novamente a função e o site. Não inclua arquivos brutos ou intermediários no repositório.

O arquivo `supabase/functions/local-route-freight/cep.json` contém somente CEP → [código IBGE do município, metros]. A compilação disponibiliza o mesmo arquivo em `/frete-cep.json`. Fonte dos logradouros e rotas © [colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright). A base derivada é disponibilizada sob [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Os pontos dos CEPs provêm do IBGE, CNEFE 2022.

## Fotos ao compartilhar links

O build consulta os produtos ativos com a chave pública e gera HTML por endereço em `dist/produto/<slug>/index.html` e `dist/vicya/<item>/index.html`. Os robôs de prévia recebem o nome, a descrição e uma foto JPEG sem executar o React. A página aberta pelo cliente continua a consultar preço e estoque no Supabase.

Depois de cadastrar um produto ou mudar sua foto, nome ou descrição, publique um novo build para atualizar as prévias. A loja usa o primeiro arquivo da galeria. Para atualizar também as cópias de contingência no Git, rode `node --input-type=module -e "import {buildPreviews} from './scripts/product-previews.mjs'; await buildPreviews('public','production',true)"` e revise `scripts/share-products.json` e `public/share/`. Se a consulta falhar durante a compilação, a última lista salva é usada. O catálogo de venda independe dessa lista.

Valide os itens da lista salva com `node scripts/check-previews.mjs` depois de `npm run build`. Use `node scripts/check-previews.mjs --live` para conferir as páginas e fotos já publicadas.

## Publicação e retorno

A migração está no ramo `infra/supabase`. Ele remove a cópia programada do Git da conta anterior. A publicação acontece apenas após integrar a mudança em `main`. Até lá, o sistema anterior continua recebendo os dados.

1. Validar em ambiente controlado o frete, checkout, retorno de pagamento, webhook, login administrativo, upload e PDF. Manter os pagamentos pendentes do sistema anterior sob acompanhamento.
2. Combinar uma janela curta sem novas gravações na origem. Conferir as alterações posteriores à cópia inicial, incluindo arquivos atualizados, remoções e pedidos pendentes. Comparar por identificador e conteúdo, sem aplicar cegamente registros antigos.
3. Na sincronização final, usar transação com bloqueio das gravações de pedidos e estoque no destino. Suspender o gatilho `paid_order_into_pos` apenas nessa transação enquanto importar o histórico e as vendas já registradas. Reativar e conferir estoque, pagamentos, vendas e contagens antes de confirmar a transação. Verificar também que não ficou nenhuma URL antiga de mídia. Abortar se a conciliação falhar.
4. Conferir os commits de ambos os repositórios e as variáveis de ambiente na Hostinger. Integrar o ramo, acompanhar a publicação, testar o domínio real e conferir o webhook ativo antes de liberar novas vendas. Revisar a antiga sincronização com o Lovable depois da estabilização.
5. Para retorno, a versão anterior da Hostinger é `49bfe807a7053c4aa844007517e02fce4d31e95a`. Se já existirem gravações no novo banco, suspender vendas e reconciliá-las antes de apontar para o antigo. Preservar as duas origens e evitar eventos duplicados.
