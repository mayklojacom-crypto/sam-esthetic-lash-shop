// @vitest-environment node
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';

const productId = '11111111-1111-4111-8111-111111111111';
let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE TABLE products (id uuid PRIMARY KEY, name text, price numeric, stock integer, updated_at timestamptz DEFAULT now());
    CREATE TABLE orders (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), external_reference text UNIQUE, payment_status text DEFAULT 'pending', items jsonb, total numeric);
    CREATE TABLE pos_sales (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), items jsonb, subtotal numeric, discount numeric, total numeric, payment_method text, notes text, created_by text, cancelled boolean DEFAULT false, cancelled_at timestamptz, created_at timestamptz DEFAULT now());
  `);
  await db.exec(readFileSync('drizzle/migrations/0006_paid_online_orders_into_pos.sql', 'utf8'));
  await db.exec(readFileSync('drizzle/migrations/0007_fix_paid_order_stock_warning.sql', 'utf8'));
  await db.query('INSERT INTO products(id,name,price,stock) VALUES ($1,$2,99,20)', [productId, 'Pinça']);
}, 30000);
afterAll(async () => { await db?.close(); });

async function order(ref: string, total = 43) {
  const items = [{ id: productId, name: 'Pinça', quantity: 2, price: 20 },
    { id: 'discount', name: 'Cupom', quantity: 1, price: -4 }, { id: 'freight', name: 'Frete', quantity: 1, price: 7 }];
  const result = await db.query<{ id: string }>('INSERT INTO orders(external_reference,items,total) VALUES ($1,$2,$3) RETURNING id', [ref, JSON.stringify(items), total]);
  return result.rows[0].id;
}
async function approve(id: string) { return db.query("UPDATE orders SET payment_status='approved' WHERE id=$1", [id]); }
async function stock() { return (await db.query<{ stock: number }>('SELECT stock FROM products WHERE id=$1', [productId])).rows[0].stock; }

describe('pagamentos online no caixa — banco isolado, sem pedidos reais', () => {
  it('pedido não pago não entra no caixa nem baixa estoque', async () => {
    const id = await order('pending-test'); const before = await stock();
    expect((await db.query('SELECT id FROM pos_sales WHERE source_order_id=$1', [id])).rows).toHaveLength(0);
    await db.query("UPDATE orders SET payment_status='cancelled' WHERE id=$1", [id]);
    expect(await stock()).toBe(before);
    expect((await db.query('SELECT id FROM pos_sales WHERE source_order_id=$1', [id])).rows).toHaveLength(0);
  });
  it('pagamento aprovado lança uma venda de R$43 com R$4 de desconto e R$7 de frete', async () => {
    const id = await order('paid-test'); const before = await stock(); await approve(id);
    const sale = (await db.query<{ subtotal: string; discount: string; freight: string; total: string; items: unknown[] }>('SELECT * FROM pos_sales WHERE source_order_id=$1', [id])).rows[0];
    expect([Number(sale.subtotal), Number(sale.discount), Number(sale.freight), Number(sale.total)]).toEqual([40, 4, 7, 43]);
    expect(sale.items).toEqual([{ product_id: productId, name: 'Pinça', quantity: 2, unit_price: 20, line_total: 40 }]);
    expect(await stock()).toBe(before - 2);
  });
  it('confirmações repetidas não duplicam venda nem baixa de estoque', async () => {
    const id = await order('repeat-test'); await approve(id); const before = await stock();
    await approve(id); await approve(id);
    await db.query("UPDATE orders SET payment_status='pending' WHERE id=$1", [id]); await approve(id);
    expect((await db.query('SELECT id FROM pos_sales WHERE source_order_id=$1', [id])).rows).toHaveLength(1);
    expect(await stock()).toBe(before);
  });
  it('cancelar no caixa não simula reembolso de uma venda online', async () => {
    const id = await order('cancel-test'); await approve(id); const before = await stock();
    const sale = (await db.query<{ id: string }>('SELECT id FROM pos_sales WHERE source_order_id=$1', [id])).rows[0];
    await expect(db.query('SELECT pos_cancel_sale($1)', [sale.id])).rejects.toThrow('reembolso no Stripe');
    expect(await stock()).toBe(before);
    expect((await db.query<{ cancelled: boolean }>('SELECT cancelled FROM pos_sales WHERE id=$1', [sale.id])).rows[0].cancelled).toBe(false);
  });
  it('total inconsistente desfaz lançamento, aprovação e estoque na mesma transação', async () => {
    const id = await order('invalid-test', 99); const before = await stock();
    await expect(approve(id)).rejects.toThrow('Total do pedido inconsistente');
    expect(await stock()).toBe(before);
    expect((await db.query('SELECT id FROM pos_sales WHERE source_order_id=$1', [id])).rows).toHaveLength(0);
    expect((await db.query<{ payment_status: string }>('SELECT payment_status FROM orders WHERE id=$1', [id])).rows[0].payment_status).toBe('pending');
  });
  it('falta de estoque posterior ao checkout não oculta receita paga e sinaliza a falta', async () => {
    await db.query('UPDATE products SET stock=1 WHERE id=$1', [productId]);
    const id = await order('shortage-test'); await approve(id);
    expect(await stock()).toBe(0);
    const sale = (await db.query<{ notes: string; total: string }>('SELECT notes,total FROM pos_sales WHERE source_order_id=$1', [id])).rows[0];
    expect(Number(sale.total)).toBe(43); expect(sale.notes).toContain('faltam 1');
  });
});