// Sesiones guardadas: detalle, lista y CSV.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { describe, test } from 'node:test';
import { beat, device, done, entry, saved } from './apoyo.js';

describe('sesiones guardadas', { concurrency: 3 }, () => {
  test('sesión con cinta: guarda los cambios reales de ritmo', async () => {
    const p = await device(null, { belt: true, clock: '2026-06-10T18:05:00' }), beat = async (n, kmh) => { for (let i = 0; i < n; i++) { await p.evaluate(k => { const b = window.belt; b.kmh = k; b.s++; b.n += 2; b.m = Math.round(b.m + k / 3.6); window.emit(); }, kmh); await p.clock.runFor(1000); } };
    await p.evaluate(() => document.querySelector('#go').click()); await p.clock.runFor(500); await p.evaluate(() => document.querySelector('#tgo').click());
    await beat(20, 3); await beat(2, 3.4); await beat(20, 4); await p.reload(); await p.clock.runFor(1000); const r = (await saved(p)).run; assert.ok(r.p.length >= 2, 'el detalle sobrevive a una recarga');
    await p.evaluate(() => { document.querySelector('#end').click(); document.querySelector('[data-r="-1"]').click(); }); const x = (await saved(p)).log[0];
    assert.deepEqual([x.m, x.r, x.p[0][0], x.p[0][1], x.p[1][1]], [true, -1, 0, 3, 3.4]); assert.ok(x.p.some(q => q[1] === 4)); assert.ok(Math.abs(x.p[1][0] - 20) < 3); assert.ok(x.a < x.d && new Date(x.a).getHours() === 18);
    await done(p);
  });
  test('sesión sin cinta: guarda lo previsto y lo dice', async () => {
    const p = await device(null, { clock: '2026-06-10T18:05:00' }); await p.evaluate(() => document.querySelector('#tgo').click()); for (let i = 0; i < 240; i++) await p.clock.fastForward(2000); await p.evaluate(() => { document.querySelector('#end').click(); document.querySelector('[data-r="0"]').click(); });
    const x = (await saved(p)).log[0]; assert.equal(x.m, false); assert.deepEqual(x.p.map(q => q.slice(1)), [[3, 0], [4, 1], [4.8, 3]]); assert.ok(Math.abs(x.p[1][0] - 180) <= 3 && Math.abs(x.p[2][0] - 360) <= 3, JSON.stringify(x.p));
    await p.evaluate(() => { document.querySelector('#logbox').open = true; }); await p.clock.runFor(100); await p.evaluate(() => { document.querySelector('.ses').open = true; }); await p.clock.runFor(100); const s = await p.evaluate(() => document.querySelector('.ses').textContent); assert.match(s, /Base.*8 min/); assert.match(s, /Previstos, sin cinta/); assert.match(s, /Desde (2:5|3:0)\d4,0 km\/h y 1 %/);
    await done(p);
  });
  test('lista: sesiones antiguas incluidas, y ver más', async () => {
    const old = { d: 1000, n: 'Paseo', s: 600, km: 1, k: 50, r: 0 }, p = await device({ i: 0, days: {}, log: [old, { d: 1500, s: 60, km: 'x', n: 5, p: [[1]], raro: 1 }, ...Array.from({ length: 30 }, (_, i) => entry(2000 + i))] }); await p.evaluate(() => { document.querySelector('#logbox').open = true; }); await p.waitForTimeout(80);
    const n = () => p.evaluate(() => document.querySelectorAll('.ses').length); assert.equal(await n(), 20); await p.evaluate(() => document.querySelector('#logmore').click()); assert.equal(await n(), 32); assert.ok(await p.evaluate(() => document.querySelector('#logmore').hidden));
    await p.evaluate(() => document.querySelectorAll('.ses').forEach(x => { x.open = true; })); await p.waitForTimeout(100); assert.match(await p.evaluate(() => [...document.querySelectorAll('.ses')].at(-1).textContent), /Paseo.*10:00.*1,00 km.*6,0 km\/h.*50 kcal/); const o = await saved(p); assert.deepEqual([o.log[0], o.log[1]], [old, { d: 1500, s: 60 }]);
    await done(p);
  });
  test('CSV: columnas, decimales y nombres con trampa', async () => {
    const p = await device({ i: 0, days: {}, log: [entry(Date.UTC(2026, 5, 1, 12), { a: Date.UTC(2026, 5, 1, 11), km: 2.345, m: true, p: [[0, 3, 0], [65, 4.5, 8]] }), entry(Date.UTC(2026, 5, 2), { n: '=1+1;"x"' })] }), [d] = await Promise.all([p.waitForEvent('download'), p.evaluate(() => document.querySelector('#csv').click())]);
    const t = fs.readFileSync(await d.path(), 'utf8'), r = t.split('\r\n'); assert.match(d.suggestedFilename(), /^cyberpad-sesiones-.*\.csv$/); assert.equal(t.charCodeAt(0), 0xfeff); assert.equal(r.length, 3); assert.equal(r[0].split(';').length, r[1].split(';').length); assert.match(r[1], /^2026-06-01 11:00;2026-06-01 12:00;Base;Entreno;30;2,35;4,7;40;;100;En su punto;Sí;Sí;0:00 3,0 km\/h y 0 % \| 1:05 4,5 km\/h y 8 %$/); assert.ok(r[2].includes(`"'=1+1;""x"""`));
    await done(p);
  });
});
