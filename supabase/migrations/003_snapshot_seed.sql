create function public.erp_snapshot() returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare output jsonb:='{}'; tbl text; rows jsonb; role_name text;
begin
 perform private.require_role(false); role_name:=private.member_role();
 foreach tbl in array array['categories','colors','sizes','products','product_variants','product_images','suppliers','stock_receipts','stock_receipt_items','stock_movements','customers','orders','order_items','inventory_reservations','order_status_history','order_returns'] loop
 execute format('select coalesce(jsonb_agg(to_jsonb(t)),''[]''::jsonb) from public.%I t',tbl) into rows; output:=output||jsonb_build_object(tbl,rows);
 end loop;
 if role_name='owner' then
 foreach tbl in array array['ad_campaigns','payments','expense_categories','expenses','cash_accounts','financial_transactions','users','audit_logs'] loop
 execute format('select coalesce(jsonb_agg(to_jsonb(t)),''[]''::jsonb) from public.%I t',tbl) into rows; output:=output||jsonb_build_object(tbl,rows);
 end loop;
 end if;
 return output||jsonb_build_object('profile',(select to_jsonb(u) from public.users u where id=auth.uid()));
end $$;
revoke all on function public.erp_snapshot() from public,anon;
grant execute on function public.erp_snapshot() to authenticated;
insert into categories(name) values ('شنط'),('إكسسوارات');
insert into colors(name,hex_code) values ('أسود','#292626'),('بيج','#D4BFA6'),('بني','#795847'),('توتي','#541D35');
insert into sizes(name) values ('قياس موحد');
insert into expense_categories(name) values ('إعلانات وتسويق'),('تغليف'),('توصيل'),('تشغيل');
insert into cash_accounts(name,type) values ('الصندوق','cash'),('البنك','bank'),('شركة التوصيل','courier');
