// Permisos y reglas de la base de datos, con las migraciones del repositorio.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { as, database, supabase } from './apoyo.js';

const sync = (id, changes = {}, since = 0) => as(id, 'select public.cyberpad_sincronizar($1::jsonb, $2::bigint) as o', [JSON.stringify(changes), since]).then(r => r[0].o);
const one = { d: 1798712345678, a: 1798710000001, n: 'Base', s: 1800, km: 2.345, r: -1, by: 'movil001', v: 8, p: [[0, 3, 0], [65, 4.5, 8]] };

test('sin cuenta no se puede hacer nada', async () => {
  await assert.rejects(sync(null), /permission denied/);
  for (const t of ['sesiones', 'dias', 'ajustes', 'aparatos', 'rutas']) await assert.rejects(as(null, `select * from cyberpad.${t}`), /permission denied/);
});
test('cada usuario ve y escribe solo lo suyo, y nadie borra', async () => {
  const a = await supabase(), b = await supabase(); await sync(a.id, { sesiones: [one], dias: { movil001: { '2026-12-30': { s: 1, km: 1, steps: 1, up: 1, k: 1 } } }, ajustes: { peso: { v: 75, at: 1 } }, aparatos: { movil001: 'iPhone' }, rutas: { ruta0001: { at: 1, v: { n: 'Mía' } } } });
  const o = await sync(b.id); assert.deepEqual([o.sesiones, o.dias, o.ajustes, o.aparatos, o.rutas], [[], {}, {}, {}, {}]);
  for (const t of ['sesiones', 'dias', 'ajustes', 'aparatos', 'rutas']) { assert.equal((await as(b.id, `select * from cyberpad.${t} where usuario = $1`, [a.id])).length, 0); await assert.rejects(as(a.id, `delete from cyberpad.${t}`), /permission denied/); }
  await assert.rejects(as(b.id, 'insert into cyberpad.sesiones (usuario, guardada, segundos) values ($1, now(), 1)', [a.id]), /row-level security/);
  await as(b.id, "update cyberpad.sesiones set nombre = 'x'"); assert.equal((await sync(a.id)).sesiones[0].n, 'Base');
});
test('lo que se sube vuelve igual, y repetirlo no cambia nada', async () => {
  const a = await supabase(), first = await sync(a.id, { sesiones: [one] }); assert.deepEqual(first.sesiones, [one]);
  const again = await sync(a.id, { sesiones: [{ ...one, n: 'otra' }] }, first.rev); assert.deepEqual([again.rev, again.sesiones], [first.rev, []]);
  const old = { d: 1000, s: 60 }, o = await sync(a.id, { sesiones: [old] }, first.rev); await sync(a.id, { sesiones: [old] }); assert.deepEqual(o.sesiones, [old]); assert.equal((await sync(a.id)).sesiones.length, 2, 'tampoco las antiguas, sin aparato');
});
test('en los ajustes vale el cambio más reciente y los días solo crecen', async () => {
  const a = await supabase(), d = s => ({ movil001: { '2026-12-30': { s, km: s / 10, steps: s, up: 1, k: 1 } } });
  await sync(a.id, { ajustes: { peso: { v: 75, at: 1000 } }, dias: d(100) }); const o = await sync(a.id, { ajustes: { peso: { v: 60, at: 999 } }, dias: d(50) });
  assert.equal(o.ajustes.peso.v, 75); assert.equal(o.dias.movil001['2026-12-30'].s, 100);
});
test('no toca lo que ya hubiera en el proyecto', async () => { assert.deepEqual((await (await database()).query('select * from public.sesiones')).rows, [{ otra_cosa: 'de otra aplicación' }]); });
