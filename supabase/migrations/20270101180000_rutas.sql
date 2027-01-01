-- Rutas propias, añadidas desde un archivo GPX.

create table if not exists cyberpad.rutas (
  usuario  uuid not null references auth.users (id) on delete cascade,
  id       text not null,
  nombre   text,
  km       double precision,
  subida_m double precision,
  datos    jsonb,
  cambiado bigint not null,
  rev      bigint not null default nextval('cyberpad.rev'),
  primary key (usuario, id)
);
comment on table  cyberpad.rutas is 'Rutas propias, añadidas desde un archivo GPX.';
comment on column cyberpad.rutas.datos is 'Tramos [km, % de pendiente], altitudes y recorrido. Vacío si se ha quitado.';
comment on column cyberpad.rutas.cambiado is 'Hora del cambio en el aparato, en milisegundos desde 1970.';

create or replace trigger numerar before update on cyberpad.rutas for each row execute function cyberpad.numerar();
alter table cyberpad.rutas enable row level security;
drop policy if exists solo_lo_mio on cyberpad.rutas;
create policy solo_lo_mio on cyberpad.rutas for all to authenticated using (usuario = (select auth.uid())) with check (usuario = (select auth.uid()));
revoke all on cyberpad.rutas from public, anon, authenticated;
grant select, insert, update on cyberpad.rutas to authenticated;

-- La misma función de antes, que ahora también lleva las rutas.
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

  -- Rutas propias: vale el cambio más reciente. Sin datos, la ruta está quitada.
  insert into cyberpad.rutas as t (usuario, id, nombre, km, subida_m, datos, cambiado)
  select yo, x.key, x.value -> 'v' ->> 'n', (x.value -> 'v' ->> 'km')::float8, (x.value -> 'v' ->> 'up')::float8, nullif(x.value -> 'v', 'null'), (x.value ->> 'at')::numeric::bigint
  from jsonb_each(cambios -> 'rutas') x
  on conflict (usuario, id) do update set nombre = coalesce(excluded.nombre, t.nombre), km = coalesce(excluded.km, t.km), subida_m = coalesce(excluded.subida_m, t.subida_m), datos = excluded.datos, cambiado = excluded.cambiado
  where excluded.cambiado > t.cambiado;

  return jsonb_build_object(
    'origen', (select t.valor from cyberpad.ajustes t where t.usuario = yo and t.clave = 'origen'),
    'rev', greatest(
      (select max(t.rev) from cyberpad.ajustes t where t.usuario = yo), (select max(t.rev) from cyberpad.aparatos t where t.usuario = yo),
      (select max(t.rev) from cyberpad.dias t where t.usuario = yo), (select max(t.rev) from cyberpad.sesiones t where t.usuario = yo),
      (select max(t.rev) from cyberpad.rutas t where t.usuario = yo)),
    'ajustes', (select coalesce(jsonb_object_agg(t.clave, jsonb_build_object('v', t.valor, 'at', t.cambiado)), '{}')
      from cyberpad.ajustes t where t.usuario = yo and t.rev > visto and t.clave <> 'origen'),
    'aparatos', (select coalesce(jsonb_object_agg(t.id, t.nombre), '{}') from cyberpad.aparatos t where t.usuario = yo and t.rev > visto),
    'rutas', (select coalesce(jsonb_object_agg(t.id, jsonb_build_object('v', t.datos, 'at', t.cambiado)), '{}') from cyberpad.rutas t where t.usuario = yo and t.rev > visto),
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
