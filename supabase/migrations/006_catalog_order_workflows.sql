
create or replace function public.erp_command(action text, payload jsonb, request_id uuid) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare original_payload jsonb:=payload; actor uuid:=auth.uid(); result jsonb; prior private.requests%rowtype; obj jsonb; item jsonb; rowdata jsonb; tbl text; allowed text[]; defaults jsonb; ident uuid; parent uuid; v public.product_variants%rowtype; o public.orders%rowtype; line public.order_items%rowtype; ret public.order_returns%rowtype; pay public.payments%rowtype; receipt public.stock_receipts%rowtype; entry public.financial_transactions%rowtype; r record; qty integer; amt numeric; total numeric; net numeric; oldstock integer; cost numeric; target text; finance boolean; groupid uuid;
begin
 perform private.require_role(false);
 if request_id is null or payload is null or jsonb_typeof(payload)<>'object' then raise exception 'طلب غير صالح'; end if;
 perform pg_advisory_xact_lock(hashtextextended(request_id::text,0));
 select * into prior from private.requests where event_key=request_id;
 if found then if prior.actor<>actor or prior.action<>action or prior.payload<>payload then raise exception 'مفتاح عملية مستخدم لطلب مختلف'; end if; return prior.result; end if;
 ident:=coalesce(nullif(payload->>'id','')::uuid,gen_random_uuid());
 if action='save_product' then
  -- Save product, its colors/variants and optional private image atomically.
  if jsonb_array_length(coalesce(payload->'variants','[]'::jsonb))=0 then raise exception 'أضف لونًا واحدًا على الأقل'; end if;
  perform public.erp_command('save',jsonb_build_object('table','products','id',ident,'data',payload->'data'),gen_random_uuid());
  for item in select * from jsonb_array_elements(payload->'variants') loop
   if length(trim(coalesce(item->>'color_name','')))=0 then raise exception 'اسم اللون مطلوب'; end if;
   select id into parent from colors where name=trim(item->>'color_name');
   if parent is null then
    insert into colors(name,hex_code) values(trim(item->>'color_name'),nullif(item->>'hex_code','')) on conflict(name) do update set name=excluded.name returning id into parent;
   end if;
   obj:=jsonb_build_object('product_id',ident,'color_id',parent,'sale_price',(item->>'sale_price')::numeric,'purchase_price',(item->>'purchase_price')::numeric,'reorder_level',coalesce((item->>'reorder_level')::integer,2),'is_active',coalesce((item->>'is_active')::boolean,true));
   if nullif(item->>'id','') is not null then
    select * into strict v from product_variants where id=(item->>'id')::uuid and product_id=ident for update;
    if not exists(select 1 from stock_movements where variant_id=v.id) then obj:=obj||jsonb_build_object('default_cost',(item->>'purchase_price')::numeric); end if;
   else obj:=obj||jsonb_build_object('default_cost',(item->>'purchase_price')::numeric); end if;
   perform public.erp_command('save',jsonb_build_object('table','product_variants','id',nullif(item->>'id','')::uuid,'data',obj),gen_random_uuid());
  end loop;
  if nullif(payload->>'image_path','') is not null then
   if payload->>'image_path' not like 'products/%' then raise exception 'مسار صورة غير صالح'; end if;
   update product_images set is_primary=false where product_id=ident;
   insert into product_images(product_id,storage_path,sort_order,is_primary) values(ident,payload->>'image_path',0,true);
  end if;
 elsif action='save' then
  tbl:=payload->>'table'; obj:=payload->'data';
  if tbl not in ('categories','colors','sizes','products','product_variants','product_images','suppliers','customers','ad_campaigns','expense_categories','cash_accounts','users') or obj is null then raise exception 'جدول غير مسموح'; end if;
  perform private.require_role(tbl in ('ad_campaigns','expense_categories','cash_accounts','users'));
  if tbl='users' then
   perform pg_advisory_xact_lock(7144001);
   if ident=actor and (obj->>'role'='staff' or obj->>'is_active'='false') then raise exception 'لا يمكنك سحب صلاحيات حسابك الحالي'; end if;
  end if;
  if tbl='product_variants' then
   perform 1 from product_variants where id=ident for update;
   if exists(select 1 from stock_movements where variant_id=ident) and obj ? 'default_cost' and (obj->>'default_cost')::numeric<>(select default_cost from product_variants where id=ident) then raise exception 'التكلفة تُحدّث من استلام المخزون فقط'; end if;
  end if;
  select array_agg(column_name::text) into allowed from information_schema.columns where table_schema='public' and table_name=tbl and column_name not in ('id','created_at','updated_at');
  if exists(select 1 from jsonb_object_keys(obj) k where not(k=any(allowed))) then raise exception 'حقل غير مسموح'; end if;
  defaults:=jsonb_build_object('id',ident,'created_at',now(),'updated_at',now(),'is_active',true,'role','staff','reorder_level',2,'sale_price',0,'default_cost',0,'purchase_price',0,'sort_order',0,'is_primary',false);
  execute format('select to_jsonb(t) from public.%I t where id=$1 for update',tbl) into rowdata using ident;
  obj:=defaults||coalesce(rowdata,'{}'::jsonb)||obj||jsonb_build_object('id',ident,'updated_at',now());
  if tbl='products' then obj:=obj||jsonb_build_object('product_code',upper(trim(obj->>'product_code'))); end if;
  if tbl='product_variants' then obj:=obj||jsonb_build_object('sku',upper(trim(obj->>'sku'))); end if;
  if rowdata is null then execute format('insert into public.%I select * from jsonb_populate_record(null::public.%I,$1)',tbl,tbl) using obj;
  else
   select string_agg(format('%I=x.%I',c,c),',') into target from unnest(allowed) c;
   execute format('update public.%I t set %s from jsonb_populate_record(null::public.%I,$1) x where t.id=x.id',tbl,target,tbl) using obj;
  end if;
 elsif action='save_order' then
  select * into o from orders where id=ident for update;
  if found and o.status<>'draft' then raise exception 'يمكن تعديل المسودات فقط'; end if;
  if jsonb_array_length(coalesce(payload->'items','[]'::jsonb))=0 then raise exception 'أضف قطعة للطلب'; end if;
  if payload ? 'customer' then
   obj:=payload->'customer';
   if nullif(trim(obj->>'name'),'') is null or nullif(trim(obj->>'phone'),'') is null then raise exception 'اسم الزبون ورقم الهاتف مطلوبان'; end if;
   parent:=coalesce(nullif(payload->>'customer_id','')::uuid,gen_random_uuid());
   perform public.erp_command('save',jsonb_build_object('table','customers','id',parent,'data',obj),gen_random_uuid());
   payload:=payload||jsonb_build_object('customer_id',parent,'shipping_phone',obj->>'phone','shipping_phone_secondary',obj->>'phone_secondary','shipping_address',concat_ws('، ',nullif(obj->>'city',''),nullif(obj->>'address','')));
  end if;
  if o.id is null then
   insert into orders(id,order_number,source,created_by) values(ident,'SDF-'||lpad(nextval('order_number_seq')::text,6,'0'),coalesce(payload->>'source','instagram'),actor);
  end if;
  update orders set customer_id=nullif(payload->>'customer_id','')::uuid,campaign_id=nullif(payload->>'campaign_id','')::uuid,source=coalesce(payload->>'source','instagram'),shipping_phone=nullif(trim(payload->>'shipping_phone'),''),shipping_phone_secondary=nullif(trim(payload->>'shipping_phone_secondary'),''),shipping_address=nullif(trim(payload->>'shipping_address'),''),delivery_fee=coalesce((payload->>'delivery_fee')::numeric,0),discount_amount=coalesce((payload->>'discount_amount')::numeric,0),notes=payload->>'notes' where id=ident;
  delete from order_items where order_id=ident;
  for item in select * from jsonb_array_elements(payload->'items') loop
   select * into strict v from product_variants where id=(item->>'variant_id')::uuid and is_active;
   insert into order_items(order_id,variant_id,quantity,unit_price,discount_amount) values(ident,v.id,(item->>'quantity')::integer,coalesce((item->>'unit_price')::numeric,v.sale_price),coalesce((item->>'discount_amount')::numeric,0));
  end loop;
  if (select discount_amount from orders where id=ident)>(select sum(quantity*unit_price-discount_amount) from order_items where order_id=ident) then raise exception 'الخصم أكبر من قيمة القطع'; end if;
 elsif action='order_status' then
  select * into strict o from orders where id=ident for update; target:=payload->>'status';
  if target=o.status then result:=jsonb_build_object('id',ident); else
   if not ((o.status='draft' and target in ('confirmed','cancelled')) or (o.status='confirmed' and target in ('shipped','cancelled')) or (o.status='shipped' and target='delivered')) then raise exception 'انتقال حالة الطلب غير مسموح'; end if;
   -- Lock all variants in stable order. Reservations and movements commit atomically.
   perform v1.id from product_variants v1 where v1.id in(select variant_id from order_items where order_id=ident) order by v1.id for update;
   if target='confirmed' then
    if nullif(trim(o.shipping_phone),'') is null or nullif(trim(o.shipping_address),'') is null then raise exception 'رقم التواصل وعنوان التوصيل مطلوبان'; end if;
    if not exists(select 1 from order_items where order_id=ident) then raise exception 'الطلب فارغ'; end if;
    for line in select * from order_items where order_id=ident loop
     if not(select is_active from product_variants where id=line.variant_id) or private.on_hand(line.variant_id)-private.reserved(line.variant_id)<line.quantity then raise exception 'المخزون المتاح غير كافٍ'; end if;
     insert into inventory_reservations(order_item_id,quantity,status) values(line.id,line.quantity,'active');
    end loop;
   elsif target='shipped' then
    for line in select * from order_items where order_id=ident loop
     if not exists(select 1 from inventory_reservations where order_item_id=line.id and status='active' and quantity=line.quantity) then raise exception 'حجز المخزون غير صالح'; end if;
     select default_cost into cost from product_variants where id=line.variant_id;
     update order_items set unit_cost_snapshot=cost where id=line.id;
     insert into stock_movements(variant_id,order_item_id,movement_type,quantity_change,unit_cost,created_by,event_key) values(line.variant_id,line.id,'shipment',-line.quantity,cost,actor,'shipment:'||line.id);
     update inventory_reservations set status='consumed' where order_item_id=line.id;
    end loop;
   elsif target='cancelled' then update inventory_reservations set status='released' where order_item_id in(select id from order_items where order_id=ident) and status='active';
   end if;
   update orders set status=target,delivered_at=case when target='delivered' then now() else delivered_at end where id=ident;
   insert into order_status_history(order_id,old_status,new_status,changed_by,notes) values(ident,o.status,target,actor,payload->>'notes');
  end if;
 elsif action='receive_stock' then
  -- Creation and posting in one transaction; request key makes retries safe.
  if jsonb_array_length(coalesce(payload->'items','[]'::jsonb))=0 then raise exception 'أضف أصناف الاستلام'; end if;
  insert into stock_receipts(id,supplier_id,reference_number,status,received_at,notes,created_by) values(ident,nullif(payload->>'supplier_id','')::uuid,payload->>'reference_number','posted',now(),payload->>'notes',actor);
  perform v1.id from product_variants v1 where v1.id in(select (x->>'variant_id')::uuid from jsonb_array_elements(payload->'items') x) order by v1.id for update;
  for item in select * from jsonb_array_elements(payload->'items') loop
   select * into strict v from product_variants where id=(item->>'variant_id')::uuid; qty:=(item->>'quantity')::integer; cost:=(item->>'unit_cost')::numeric;
   insert into stock_receipt_items(receipt_id,variant_id,quantity,unit_cost) values(ident,v.id,qty,cost) returning id into parent;
   oldstock:=private.on_hand(v.id);
   update product_variants set default_cost=round((oldstock*v.default_cost+qty*cost)/(oldstock+qty),2) where id=v.id;
   insert into stock_movements(variant_id,receipt_item_id,movement_type,quantity_change,unit_cost,created_by,event_key) values(v.id,parent,'receipt',qty,cost,actor,'receipt:'||parent);
  end loop;
 elsif action='adjust_stock' then
  perform private.require_role(true);
  if length(trim(coalesce(payload->>'reason','')))<3 then raise exception 'سبب التعديل مطلوب'; end if;
  select * into strict v from product_variants where id=(payload->>'variant_id')::uuid for update;
  qty:=(payload->>'quantity')::integer;
  if private.on_hand(v.id)+qty<private.reserved(v.id) then raise exception 'التعديل سيجعل المتاح سالبًا'; end if;
  insert into stock_movements(id,variant_id,movement_type,quantity_change,unit_cost,reason,created_by,event_key) values(ident,v.id,case when qty<0 then 'damage' else 'adjustment' end,qty,v.default_cost,payload->>'reason',actor,request_id::text);
 elsif action='request_return' then
  select * into strict line from order_items where id=(payload->>'order_item_id')::uuid;
  select * into strict o from orders where id=line.order_id for update;
  if o.status not in ('shipped','delivered') then raise exception 'هذا الطلب غير قابل للإرجاع'; end if;
  qty:=(payload->>'quantity')::integer;
  if qty+coalesce((select sum(quantity) from order_returns where order_item_id=line.id and status<>'rejected'),0)>line.quantity then raise exception 'كمية المرتجع أكبر من المباعة'; end if;
  select sum(quantity*unit_price-discount_amount) into total from order_items where order_id=o.id;
  amt:=round(qty::numeric/line.quantity*(line.quantity*line.unit_price-line.discount_amount)*(case when total=0 then 1 else (total-o.discount_amount)/total end),2);
  insert into order_returns(id,order_item_id,quantity,condition,refund_amount,reason,created_by) values(ident,line.id,qty,payload->>'condition',amt,payload->>'reason',actor);
 elsif action='return_status' then
  -- Same order lock serializes returns, collections and credits.
  select * into strict ret from order_returns where id=ident;
  select * into strict line from order_items where id=ret.order_item_id;
  select * into strict o from orders where id=line.order_id for update;
  select * into strict ret from order_returns where id=ident for update;
  target:=payload->>'status';
  if ret.status=target then null;
  elsif ret.status='requested' and target='rejected' then update order_returns set status='rejected' where id=ident;
  elsif ret.status='requested' and target='received' then
   select * into strict v from product_variants where id=line.variant_id for update;
   if ret.condition='resellable' then
    oldstock:=private.on_hand(v.id);
    update product_variants set default_cost=round((oldstock*v.default_cost+ret.quantity*line.unit_cost_snapshot)/(oldstock+ret.quantity),2) where id=v.id;
    insert into stock_movements(variant_id,return_id,movement_type,quantity_change,unit_cost,created_by,event_key) values(v.id,ret.id,'return',ret.quantity,line.unit_cost_snapshot,actor,'return:'||ret.id);
   end if;
   update order_returns set status='received',received_at=now() where id=ident;
   if not exists(select 1 from order_items i where i.order_id=o.id and i.quantity>coalesce((select sum(rr.quantity) from order_returns rr where rr.order_item_id=i.id and rr.status in ('received','completed')),0)) then
    update orders set status='returned' where id=o.id;
    insert into order_status_history(order_id,old_status,new_status,changed_by) values(o.id,o.status,'returned',actor);
   end if;
  elsif ret.status='received' and target='completed' then update order_returns set status='completed' where id=ident;
  else raise exception 'انتقال حالة المرتجع غير مسموح'; end if;
 elsif action='payment' then
  perform private.require_role(true);
  select * into strict o from orders where id=(payload->>'order_id')::uuid for update;
  amt:=(payload->>'amount')::numeric; target:=payload->>'direction';
  if target='collection' and o.status in ('draft','cancelled','returned') then raise exception 'حالة الطلب لا تسمح بالتحصيل'; end if;
  insert into payments(id,order_id,return_id,amount,direction,method,status,reference) values(ident,o.id,nullif(payload->>'return_id','')::uuid,amt,target,payload->>'method','pending',payload->>'reference');
 elsif action='settle_payment' then
  perform private.require_role(true);
  select * into strict pay from payments where id=ident;
  select * into strict o from orders where id=pay.order_id for update;
  select * into strict pay from payments where id=ident for update;
  if pay.status='settled' then null;
  elsif pay.status<>'pending' then raise exception 'الدفعة غير قابلة للتحصيل';
  else
   net:=private.collections(o.id); total:=private.order_total(o.id)-private.return_credit(o.id);
   if pay.direction='collection' and (o.status in ('draft','cancelled','returned') or pay.amount>total-net) then raise exception 'التحصيل يتجاوز الرصيد المستحق'; end if;
   if pay.direction='refund' then
    if pay.return_id is not null then
     select * into strict ret from order_returns where id=pay.return_id;
     if ret.status not in ('received','completed') or (select order_id from order_items where id=ret.order_item_id)<>o.id then raise exception 'المرتجع لا يتبع الطلب أو لم يُستلم'; end if;
     if pay.amount>ret.refund_amount-coalesce((select sum(amount) from payments where return_id=ret.id and direction='refund' and status='settled'),0) then raise exception 'المبلغ يتجاوز رصيد المرتجع'; end if;
    elsif o.status<>'cancelled' then raise exception 'حدد المرتجع قبل رد المبلغ'; end if;
    if pay.amount>net then raise exception 'لا يمكن رد أكثر من التحصيل الفعلي'; end if;
   end if;
   perform 1 from cash_accounts where id=(payload->>'account_id')::uuid and is_active; if not found then raise exception 'حساب نقدي غير صالح'; end if;
   update payments set status='settled',settled_at=now() where id=ident;
   insert into financial_transactions(account_id,payment_id,direction,kind,amount,event_key,created_by) values((payload->>'account_id')::uuid,ident,case when pay.direction='collection' then 'in' else 'out' end,case when pay.direction='collection' then 'customer_payment' else 'refund' end,pay.amount,'payment:'||ident,actor);
  end if;
 elsif action='void_payment' then
  perform private.require_role(true);
  update payments set status='void' where id=ident and status='pending'; if not found then raise exception 'يمكن إلغاء الدفعات المعلّقة فقط'; end if;
 elsif action='expense' then
  perform private.require_role(true);
  insert into expenses(id,category_id,order_id,campaign_id,description,amount,expense_date,status,receipt_path,created_by) values(ident,(payload->>'category_id')::uuid,nullif(payload->>'order_id','')::uuid,nullif(payload->>'campaign_id','')::uuid,payload->>'description',(payload->>'amount')::numeric,(payload->>'expense_date')::date,'posted',payload->>'receipt_path',actor);
 elsif action='ledger' then
  perform private.require_role(true); target:=payload->>'kind'; amt:=(payload->>'amount')::numeric; parent:=nullif(payload->>'source_id','')::uuid;
  perform 1 from cash_accounts where id=(payload->>'account_id')::uuid and is_active; if not found then raise exception 'حساب نقدي غير صالح'; end if;
  if target='supplier_payment' then
   select * into strict receipt from stock_receipts where id=parent for update;
   if receipt.status<>'posted' then raise exception 'سند الاستلام غير مرحّل'; end if;
   select sum(quantity*unit_cost) into total from stock_receipt_items where receipt_id=parent;
   if amt>total-coalesce((select sum(case when direction='out' then amount else -amount end) from financial_transactions where receipt_id=parent),0) then raise exception 'الدفعة تتجاوز رصيد المورد'; end if;
  elsif target='expense' then
   perform 1 from expenses where id=parent and status='posted' for update; if not found then raise exception 'المصروف غير مرحّل'; end if;
   select amount into total from expenses where id=parent;
   if amt>total-coalesce((select sum(case when direction='out' then amount else -amount end) from financial_transactions where expense_id=parent),0) then raise exception 'الدفعة تتجاوز رصيد المصروف'; end if;
  elsif target not in ('capital','withdrawal','transfer') then raise exception 'نوع القيد غير مسموح'; end if;
  if target='transfer' then
   if payload->>'account_id'=payload->>'to_account_id' then raise exception 'اختر حسابين مختلفين'; end if;
   perform 1 from cash_accounts where id=(payload->>'to_account_id')::uuid and is_active; if not found then raise exception 'الحساب المستلم غير صالح'; end if;
   groupid:=gen_random_uuid();
   insert into financial_transactions(account_id,direction,kind,amount,event_key,transfer_group,notes,created_by) values((payload->>'to_account_id')::uuid,'in','transfer',amt,request_id||':in',groupid,payload->>'notes',actor);
  end if;
  insert into financial_transactions(id,account_id,expense_id,receipt_id,direction,kind,amount,event_key,transfer_group,notes,created_by) values(ident,(payload->>'account_id')::uuid,case when target='expense' then parent end,case when target='supplier_payment' then parent end,case when target='capital' then 'in' else 'out' end,target,amt,request_id::text,groupid,payload->>'notes',actor);
 elsif action='reverse_ledger' then
  perform private.require_role(true); select * into strict entry from financial_transactions where id=ident for update;
  if length(trim(coalesce(payload->>'reason','')))<3 then raise exception 'سبب العكس مطلوب'; end if;
  if entry.kind in ('customer_payment','refund','reversal') then raise exception 'استخدم مسار المرتجع ورد الدفعة لتصحيح التحصيل'; end if;
  if exists(select 1 from financial_transactions where event_key='reversal:'||ident) then raise exception 'تم عكس هذا القيد سابقًا'; end if;
  for r in select * from financial_transactions where id=ident or (entry.transfer_group is not null and transfer_group=entry.transfer_group) loop
   insert into financial_transactions(account_id,expense_id,receipt_id,direction,kind,amount,event_key,transfer_group,notes,created_by) values(r.account_id,r.expense_id,r.receipt_id,case when r.direction='in' then 'out' else 'in' end,'reversal',r.amount,'reversal:'||r.id,r.transfer_group,payload->>'reason',actor);
  end loop;
 elsif action='void_expense' then
  perform private.require_role(true); perform 1 from expenses where id=ident for update;
  if coalesce((select sum(case when direction='out' then amount else -amount end) from financial_transactions where expense_id=ident),0)<>0 then raise exception 'اعكس دفعات المصروف أولًا'; end if;
  update expenses set status='void' where id=ident;
 else raise exception 'عملية غير معروفة'; end if;
 result:=jsonb_build_object('id',ident);
 insert into private.requests(event_key,actor,action,payload,result) values(request_id,actor,action,original_payload,result);
 return result;
end $$;
revoke all on function public.erp_command(text,jsonb,uuid) from public,anon;
grant execute on function public.erp_command(text,jsonb,uuid) to authenticated;
revoke all on all functions in schema private from public,anon,authenticated;
grant execute on function private.member_role() to authenticated;
