-- Execute uma vez no SQL Editor do Supabase. Pode ser executado de novo sem perder dados.
create table if not exists public.registros (
  dono uuid not null default auth.uid() references auth.users (id) on delete cascade,
  colecao text not null check (colecao in ('clientes','posts','tarefas','lancamentos','trafego','indicadores','conexoes','config')),
  id text not null check (length(id) between 1 and 200),
  dados jsonb not null check (jsonb_typeof(dados) = 'object'),
  atualizado timestamptz not null default now(),
  primary key (dono, colecao, id)
);

alter table public.registros enable row level security;
revoke all on public.registros from anon;
grant select, insert, update, delete on public.registros to authenticated;

drop policy if exists "cada pessoa vê e muda só o que é seu" on public.registros;
create policy "cada pessoa vê e muda só o que é seu" on public.registros
  for all to authenticated
  using ((select auth.uid()) = dono) with check ((select auth.uid()) = dono);

create or replace function public.marcar_atualizado() returns trigger
language plpgsql set search_path = '' as $$
begin new.atualizado := now(); return new; end $$;
drop trigger if exists atualizado on public.registros;
create trigger atualizado before update on public.registros
  for each row execute function public.marcar_atualizado();

-- Mudanças feitas em outro aparelho, ou por outro Claude, aparecem na hora
do $$ begin
  alter publication supabase_realtime add table public.registros;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- Grava números de anúncios. Repetir o mesmo dia e campanha atualiza, sem duplicar.
create or replace function public.importar_trafego(p_cliente text, p_plataforma text, p_linhas jsonb)
returns table (mes text, linhas int, gasto numeric)
language plpgsql set search_path = '' as $$
declare
  v_dono uuid; v_mes text; v_id text; v_novas jsonb; v_velhas jsonb; v_todas jsonb;
begin
  if p_plataforma not in ('Meta Ads','Google Ads','TikTok Ads') then
    raise exception 'Plataforma inválida: %', p_plataforma;
  end if;
  if jsonb_typeof(p_linhas) <> 'array' then raise exception 'As linhas precisam ser uma lista'; end if;
  if exists (select 1 from jsonb_array_elements(p_linhas) l
             where coalesce(l->>'d','') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(l->>'c','') = '') then
    raise exception 'Toda linha precisa de d (AAAA-MM-DD) e c (campanha)';
  end if;
  begin
    select r.dono into strict v_dono from public.registros r where r.colecao = 'clientes' and r.id = p_cliente;
  exception when no_data_found then raise exception 'Cliente não encontrado: %', p_cliente;
  end;

  for v_mes in select distinct left(l->>'d', 7) from jsonb_array_elements(p_linhas) l order by 1 loop
    v_id := p_cliente || '_' || lower(split_part(p_plataforma, ' ', 1)) || '_' || v_mes;
    -- soma linhas repetidas do mesmo dia e campanha no envio
    select jsonb_agg(x.linha) into v_novas from (
      select jsonb_build_object('d', l->>'d', 'c', l->>'c',
        'gasto', round(sum(coalesce((l->>'gasto')::numeric,0)),2), 'impressoes', sum(coalesce((l->>'impressoes')::numeric,0)),
        'alcance', sum(coalesce((l->>'alcance')::numeric,0)), 'cliques', sum(coalesce((l->>'cliques')::numeric,0)),
        'conversas', sum(coalesce((l->>'conversas')::numeric,0)), 'leads', sum(coalesce((l->>'leads')::numeric,0)),
        'compras', sum(coalesce((l->>'compras')::numeric,0)), 'receita', round(sum(coalesce((l->>'receita')::numeric,0)),2),
        'seguidores', sum(coalesce((l->>'seguidores')::numeric,0))) as linha
      from jsonb_array_elements(p_linhas) l where left(l->>'d', 7) = v_mes group by l->>'d', l->>'c') x;
    select r.dados->'linhas' into v_velhas from public.registros r
      where r.dono = v_dono and r.colecao = 'trafego' and r.id = v_id for update;
    select coalesce(jsonb_agg(v), '[]'::jsonb) into v_velhas from jsonb_array_elements(coalesce(v_velhas, '[]'::jsonb)) v
      where not exists (select 1 from jsonb_array_elements(v_novas) n where n->>'d' = v->>'d' and n->>'c' = v->>'c');
    v_todas := v_velhas || v_novas;
    insert into public.registros (dono, colecao, id, dados)
      values (v_dono, 'trafego', v_id, jsonb_build_object('clienteId', p_cliente, 'plataforma', p_plataforma, 'mes', v_mes, 'linhas', v_todas))
      on conflict on constraint registros_pkey do update set dados = excluded.dados;
    mes := v_mes; linhas := jsonb_array_length(v_todas);
    select sum((t->>'gasto')::numeric) into gasto from jsonb_array_elements(v_todas) t;
    return next;
  end loop;
end $$;
revoke all on function public.importar_trafego(text, text, jsonb) from public, anon;
grant execute on function public.importar_trafego(text, text, jsonb) to authenticated;
