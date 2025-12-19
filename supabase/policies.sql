-- Enable Row Level Security on all key tables
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.inventory enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.invitations enable row level security;

-- STORES: owners manage their stores; authenticated users can read
create policy stores_select on public.stores for select using (true);
create policy stores_insert on public.stores for insert to authenticated with check (auth.uid() = coalesce(owner_id, auth.uid()));
create policy stores_update on public.stores for update to authenticated using (owner_id = auth.uid());
create policy stores_delete on public.stores for delete to authenticated using (owner_id = auth.uid());

-- PRODUCTS: readable by anyone; only store owner can write
create policy products_select on public.products for select using (true);
create policy products_modify on public.products for all to authenticated using (
  exists(select 1 from public.stores s where s.id = products.store_id and s.owner_id = auth.uid())
) with check (
  exists(select 1 from public.stores s where s.id = products.store_id and s.owner_id = auth.uid())
);

-- INVENTORY: only store owner can read/write
create policy inventory_access on public.inventory for all to authenticated using (
  exists(select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = inventory.product_id and s.owner_id = auth.uid())
) with check (
  exists(select 1 from public.products p join public.stores s on s.id = p.store_id where p.id = inventory.product_id and s.owner_id = auth.uid())
);

-- CUSTOMERS: only store owner can read/write
create policy customers_access on public.customers for all to authenticated using (
  exists(select 1 from public.stores s where s.id = customers.store_id and s.owner_id = auth.uid())
) with check (
  exists(select 1 from public.stores s where s.id = customers.store_id and s.owner_id = auth.uid())
);

-- ORDERS: only owner can read/write
create policy orders_access on public.orders for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- INVITATIONS: only issuer can read/write; public validate is done via backend service role
create policy invitations_access on public.invitations for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Suggested indexes for performance
create index if not exists idx_stores_owner on public.stores(owner_id);
create index if not exists idx_products_store on public.products(store_id);
create index if not exists idx_inventory_product on public.inventory(product_id);
create index if not exists idx_customers_store on public.customers(store_id);
create index if not exists idx_customers_email on public.customers(email);
create index if not exists idx_orders_owner on public.orders(owner_id);
create index if not exists idx_orders_store on public.orders(store_id);
create index if not exists idx_invitations_owner on public.invitations(owner_id);
create index if not exists idx_invitations_email on public.invitations(email);
