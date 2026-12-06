-- Requested catalog/customer extensions. Existing codes and records are preserved.
alter table public.categories add column code_prefix text unique check(code_prefix ~ '^[A-Z]{2,8}$');
update public.categories set code_prefix=case when name='شنط' then 'HB' when name='نظارات' then 'SG' when name in ('إكسسوارات','اكسسوارات') then 'AC' when name='ساعات' then 'WA' end;
insert into public.categories(name,code_prefix) select 'نظارات','SG' where not exists(select 1 from public.categories where code_prefix='SG');
insert into public.categories(name,code_prefix) select 'ساعات','WA' where not exists(select 1 from public.categories where code_prefix='WA');
alter table public.products add column supplier_url text check(supplier_url is null or supplier_url ~ '^https?://[^[:space:]]+$'), add column length_cm numeric(8,2) check(length_cm>0), add column width_cm numeric(8,2) check(width_cm>0), add column height_cm numeric(8,2) check(height_cm>0);
alter table public.product_variants add column purchase_price numeric(14,2) not null default 0 check(purchase_price>=0);
update public.product_variants set purchase_price=default_cost;
alter table public.customers add column phone_secondary text;
alter table public.orders add column shipping_phone_secondary text;
create table private.product_counters(prefix text primary key,last_number bigint not null check(last_number>0));
create table private.variant_counters(product_id uuid primary key references public.products(id),last_number bigint not null check(last_number>0));
create function private.product_code() returns trigger language plpgsql security definer set search_path='' as $$
declare prefix_value text; n bigint;
begin
 if tg_op='UPDATE' then if new.product_code<>old.product_code then raise exception 'رقم المنتج ثابت ولا يمكن تغييره'; end if; return new; end if;
 select code_prefix into prefix_value from public.categories where id=new.category_id and is_active;
 if prefix_value is null then raise exception 'أضف مقدمة رقم المنتج لهذا القسم أولًا'; end if;
 loop
  insert into private.product_counters values(prefix_value,1) on conflict(prefix) do update set last_number=private.product_counters.last_number+1 returning last_number into n;
  new.product_code:=prefix_value||'|'||lpad(n::text,greatest(6,length(n::text)),'0');
  exit when not exists(select 1 from public.products where product_code=new.product_code);
 end loop;
 return new;
end $$;
create trigger generated_product_code before insert or update on public.products for each row execute function private.product_code();
create function private.variant_sku() returns trigger language plpgsql security definer set search_path='' as $$
declare code text;n bigint;
begin
 if nullif(trim(new.sku),'') is null then
  select product_code into strict code from public.products where id=new.product_id;
  loop
   insert into private.variant_counters values(new.product_id,1) on conflict(product_id) do update set last_number=private.variant_counters.last_number+1 returning last_number into n;
   new.sku:=replace(code,'|','-')||'-'||lpad(n::text,greatest(3,length(n::text)),'0');
   exit when not exists(select 1 from public.product_variants where sku=new.sku);
  end loop;
 end if;
 return new;
end $$;
create trigger generated_variant_sku before insert on public.product_variants for each row execute function private.variant_sku();
revoke all on function private.product_code() from public,anon,authenticated;
revoke all on function private.variant_sku() from public,anon,authenticated;
