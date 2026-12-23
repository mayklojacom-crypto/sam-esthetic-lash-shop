# Frete da Sam

O código da migração já inclui frete grátis acima de R$ 270 em produtos após desconto, apenas para rotas válidas em Goiânia e Aparecida de Goiânia. O total exato de R$ 270 ainda paga frete. A regra está em `checkoutRules.ts` e `payment-pricing.ts`.

O cálculo por CEP foi instalado no Supabase da Sam. Consulte o [procedimento de atualização](README.md#entrega-por-cep) para manter as rotas. A publicação do site e a conferência de uma venda completa continuam pendentes.
