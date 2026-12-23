-- Apply only after 004 and 011, in a staging database first.
-- Invoker rights preserve existing owner-only RLS; row lock serializes duplicate taps/retries.
create or replace function public.set_invoice_paid(p_invoice_id uuid, p_paid boolean, p_date date)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  inv public.invoices%rowtype;
  tx_id uuid;
  remaining bigint;
  project_kind text;
  income_category text;
begin
  if auth.uid() is null then raise exception 'Login diperlukan'; end if;
  select * into inv from public.invoices
    where id = p_invoice_id and owner_id = auth.uid() for update;
  if not found then raise exception 'Invoice tidak ditemukan'; end if;
  if p_paid then
    if inv.status = 'lunas' then return; end if;
    if inv.transaction_id is not null then
      raise exception 'Invoice memiliki transaksi lama. Rekonsiliasi diperlukan.';
    end if;
    select greatest(0, coalesce(sum((item->>'qty')::numeric * (item->>'price')::numeric), 0)
      - inv.discount - inv.paid_amount)::bigint into remaining
      from jsonb_array_elements(inv.items) as item;
    if remaining > 0 then
      select kind into project_kind from public.projects where id = inv.project_id;
      income_category := case project_kind when 'video' then 'Proyek video'
        when 'foto' then 'Proyek foto' when 'editing' then 'Jasa editing' else 'Lainnya' end;
      insert into public.transactions(owner_id, book, type, amount, category, note, date, project_id)
      values(auth.uid(), 'bisnis', 'masuk', remaining, income_category,
        inv.number || ' · ' || inv.client, p_date, inv.project_id) returning id into tx_id;
    end if;
    update public.invoices set status = 'lunas', transaction_id = tx_id where id = inv.id;
  else
    if inv.status <> 'lunas' then return; end if;
    -- Unlink before deletion; failure anywhere rolls back both operations.
    update public.invoices set status = 'terkirim', transaction_id = null where id = inv.id;
    if inv.transaction_id is not null then
      delete from public.transactions where id = inv.transaction_id and owner_id = auth.uid();
      if not found then raise exception 'Transaksi pelunasan tidak ditemukan. Rekonsiliasi diperlukan.'; end if;
    end if;
  end if;
end;
$$;
revoke all on function public.set_invoice_paid(uuid, boolean, date) from public, anon;
grant execute on function public.set_invoice_paid(uuid, boolean, date) to authenticated;

-- A linked receipt must be changed through the invoice cancellation workflow.
create or replace function public.guard_invoice_transaction()
returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  if exists (select 1 from public.invoices where transaction_id = old.id) then
    raise exception 'Transaksi terkait invoice. Batalkan pelunasan dari halaman tagihan terlebih dahulu.';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
drop trigger if exists guard_invoice_transaction on public.transactions;
create trigger guard_invoice_transaction before update or delete on public.transactions
for each row execute function public.guard_invoice_transaction();
