-- Base de datos de CyberPad para Supabase.
--
-- Se puede ejecutar en un proyecto que ya tenga otras cosas: todo va en el esquema «cyberpad», salvo una función en
-- «public», que es por donde entra la web. No toca otras tablas, ni usuarios, ni ajustes. Repetirlo no borra nada.
--
-- Cada usuario ve y escribe solo sus filas. La web no lee las tablas directamente: llama a cyberpad_sincronizar().

create schema if not exists cyberpad;
create sequence if not exists cyberpad.rev;

-- Una fila por sesión terminada.
create table if not exists cyberpad.sesiones (
  usuario             uuid not null references auth.users (id) on delete cascade,
  guardada            timestamptz not null,
  empezo              timestamptz,
  nombre              text,
  segundos            double precision not null,
  km                  double precision,
  subida_m            double precision,
  pasos               double precision,
  kcal                double precision,
  como_fue            smallint,
  trabajando          boolean,
  ruta                text,
  al_menos_la_mitad   boolean,
  dura                boolean,
  medida_por_la_cinta boolean,
  ritmo               jsonb,
  rev                 bigint not null default nextval('cyberpad.rev'),
  primary key (usuario, guardada)
);
comment on table  cyberpad.sesiones is 'Una fila por sesión terminada.';
comment on column cyberpad.sesiones.empezo is 'Vacío en las primeras sesiones, de cuando aún no se guardaba.';
comment on column cyberpad.sesiones.como_fue is '1 fácil, 0 en su punto, -1 muy duro. Al trabajar no se pregunta y queda 0.';
comment on column cyberpad.sesiones.medida_por_la_cinta is 'Falso si no había cinta conectada: los datos son los previstos.';
comment on column cyberpad.sesiones.ritmo is 'Cada cambio de ritmo: [segundo, km/h, % de cuesta].';

-- Todo lo caminado cada día, con sesión o sin ella. Ya incluye las sesiones: no hay que sumarlas.
create table if not exists cyberpad.dias (
  usuario  uuid not null references auth.users (id) on delete cascade,
  aparato  text not null,
  dia      date not null,
  segundos double precision not null default 0,
  km       double precision not null default 0,
  pasos    double precision not null default 0,
  subida_m double precision not null default 0,
  kcal     double precision not null default 0,
  rev      bigint not null default nextval('cyberpad.rev'),
  primary key (usuario, aparato, dia)
);
comment on table cyberpad.dias is 'Todo lo caminado cada día en cada aparato, con sesión o sin ella. Ya incluye las sesiones.';

create table if not exists cyberpad.aparatos (
  usuario uuid not null references auth.users (id) on delete cascade,
  id      text not null,
  nombre  text not null,
  rev     bigint not null default nextval('cyberpad.rev'),
  primary key (usuario, id)
);

-- Plan, peso, preferencias y contadores de la cinta. Vale el cambio más reciente de cada uno.
create table if not exists cyberpad.ajustes (
  usuario  uuid not null references auth.users (id) on delete cascade,
  clave    text not null,
  valor    jsonb not null,
  cambiado bigint not null,
  rev      bigint not null default nextval('cyberpad.rev'),
  primary key (usuario, clave)
);
comment on table  cyberpad.ajustes is 'Plan, peso, preferencias y contadores de la cinta.';
comment on column cyberpad.ajustes.cambiado is 'Hora del cambio en el aparato, en milisegundos desde 1970.';

create index if not exists sesiones_rev on cyberpad.sesiones (usuario, rev);
create index if not exists dias_rev     on cyberpad.dias     (usuario, rev);

-- Cada cambio, también los hechos a mano en el panel, recibe un número nuevo. Así un aparato pide solo lo que no ha visto.
create or replace function cyberpad.numerar() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.rev := nextval('cyberpad.rev');
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['sesiones', 'dias', 'aparatos', 'ajustes'] loop
    execute format('drop trigger if exists numerar on cyberpad.%I', t);
    execute format('create trigger numerar before update on cyberpad.%I for each row execute function cyberpad.numerar()', t);
    execute format('alter table cyberpad.%I enable row level security', t);
    execute format('drop policy if exists solo_lo_mio on cyberpad.%I', t);
    execute format('create policy solo_lo_mio on cyberpad.%I for all to authenticated using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()))', t);
    execute format('revoke all on cyberpad.%I from public, anon, authenticated', t);
    execute format('grant select, insert, update on cyberpad.%I to authenticated', t);
  end loop;
end $$;
revoke all on schema cyberpad from public, anon;
grant usage on schema cyberpad to authenticated;
grant usage on sequence cyberpad.rev to authenticated;

-- Recibe lo nuevo de un aparato y devuelve lo que ese aparato aún no ha visto. Repetir una llamada no cambia nada.
create or replace function public.cyberpad_sincronizar(cambios jsonb, desde bigint default 0) returns jsonb
language plpgsql security invoker set search_path = '' as $$
declare
  yo uuid := auth.uid();
  visto bigint := coalesce(desde, 0);
begin
  if yo is null then
    raise exception 'Hay que entrar con una cuenta' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('cyberpad ' || yo::text, 0));   -- los aparatos de un usuario, de uno en uno

  -- Marca de esta base de datos: si cambia, los aparatos saben que tienen que volver a subirlo todo.
  insert into cyberpad.ajustes (usuario, clave, valor, cambiado)
  values (yo, 'origen', to_jsonb(gen_random_uuid()::text), 0)
  on conflict do nothing;

  insert into cyberpad.ajustes as t (usuario, clave, valor, cambiado)
  select yo, x.key, x.value -> 'v', (x.value ->> 'at')::numeric::bigint
  from jsonb_each(cambios -> 'ajustes') x
  where x.key <> 'origen'
  on conflict (usuario, clave) do update set valor = excluded.valor, cambiado = excluded.cambiado
  where excluded.cambiado > t.cambiado or (excluded.cambiado = t.cambiado and excluded.valor > t.valor);

  insert into cyberpad.aparatos as t (usuario, id, nombre)
  select yo, x.key, x.value from jsonb_each_text(cambios -> 'aparatos') x
  on conflict (usuario, id) do update set nombre = excluded.nombre
  where excluded.id = cambios ->> 'aparato' and excluded.nombre <> t.nombre;

  -- Los totales de un día en un aparato solo crecen.
  insert into cyberpad.dias as t (usuario, aparato, dia, segundos, km, pasos, subida_m, kcal)
  select yo, a.key, d.key::date, (d.value ->> 's')::float8, (d.value ->> 'km')::float8, (d.value ->> 'steps')::float8, (d.value ->> 'up')::float8, (d.value ->> 'k')::float8
  from jsonb_each(cambios -> 'dias') a, jsonb_each(a.value) d
  on conflict (usuario, aparato, dia) do update set
    segundos = greatest(t.segundos, excluded.segundos), km = greatest(t.km, excluded.km), pasos = greatest(t.pasos, excluded.pasos),
    subida_m = greatest(t.subida_m, excluded.subida_m), kcal = greatest(t.kcal, excluded.kcal)
  where excluded.segundos > t.segundos or excluded.km > t.km or excluded.pasos > t.pasos or excluded.subida_m > t.subida_m or excluded.kcal > t.kcal;

  insert into cyberpad.sesiones (usuario, guardada, empezo, nombre, segundos, km, subida_m, pasos, kcal, como_fue, trabajando, ruta, al_menos_la_mitad, dura, medida_por_la_cinta, ritmo)
  select yo, to_timestamp(x.d / 1000.0), to_timestamp(x.a / 1000.0), x.n, x.s, x.km, x.up, x.steps, x.k, x.r, x.desk, x.id, x.ok, x.hard, x.m, x.p
  from jsonb_to_recordset(cambios -> 'sesiones') as x (d numeric, a numeric, n text, s float8, km float8, up float8, steps float8, k float8, r smallint, id text, desk boolean, ok boolean, hard boolean, m boolean, p jsonb)
  on conflict do nothing;

  return jsonb_build_object(
    'origen', (select t.valor from cyberpad.ajustes t where t.usuario = yo and t.clave = 'origen'),
    'rev', greatest(
      (select max(t.rev) from cyberpad.ajustes t where t.usuario = yo), (select max(t.rev) from cyberpad.aparatos t where t.usuario = yo),
      (select max(t.rev) from cyberpad.dias t where t.usuario = yo), (select max(t.rev) from cyberpad.sesiones t where t.usuario = yo)),
    'ajustes', (select coalesce(jsonb_object_agg(t.clave, jsonb_build_object('v', t.valor, 'at', t.cambiado)), '{}')
      from cyberpad.ajustes t where t.usuario = yo and t.rev > visto and t.clave <> 'origen'),
    'aparatos', (select coalesce(jsonb_object_agg(t.id, t.nombre), '{}') from cyberpad.aparatos t where t.usuario = yo and t.rev > visto),
    'dias', (select coalesce(jsonb_object_agg(g.aparato, g.dias), '{}') from (
      select t.aparato, jsonb_object_agg(to_char(t.dia, 'YYYY-MM-DD'), jsonb_build_object('s', t.segundos, 'km', t.km, 'steps', t.pasos, 'up', t.subida_m, 'k', t.kcal)) as dias
      from cyberpad.dias t where t.usuario = yo and t.rev > visto group by t.aparato) g),
    'sesiones', (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'd', round(extract(epoch from t.guardada) * 1000)::bigint, 'a', round(extract(epoch from t.empezo) * 1000)::bigint,
        'n', t.nombre, 's', t.segundos, 'km', t.km, 'up', t.subida_m, 'steps', t.pasos, 'k', t.kcal, 'r', t.como_fue, 'id', t.ruta,
        'desk', t.trabajando, 'ok', t.al_menos_la_mitad, 'hard', t.dura, 'm', t.medida_por_la_cinta, 'p', t.ritmo)) order by t.guardada), '[]')
      from cyberpad.sesiones t where t.usuario = yo and t.rev > visto));
end $$;
revoke all on function public.cyberpad_sincronizar(jsonb, bigint) from public, anon;
grant execute on function public.cyberpad_sincronizar(jsonb, bigint) to authenticated;
