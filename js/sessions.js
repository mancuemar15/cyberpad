// Sesiones guardadas: lista, detalle y exportación a CSV.
import { $, clock, dec, num, row } from './base.js';
import { dayKey } from './days.js';
import { goal } from './plan.js';
import { bars } from './screen.js';
import { me } from './store.js';

const FEEL = { 1: 'Fácil', 0: 'En su punto', [-1]: 'Muy duro' };
const realLegs = x => (x.p || []).map((q, j, p) => [((p[j + 1]?.[0] ?? x.s) - q[0]) / 60, q[1], q[2]]).filter(y => y[0] > 0);
const mean = x => x.s ? (x.km || 0) / x.s * 3600 : 0;
const when = ms => { const d = new Date(ms), y = d.getFullYear() !== new Date().getFullYear(); return d.toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', ...y && { year: 'numeric' }, hour: '2-digit', minute: '2-digit' }); };
let shown = 20;
export function drawLog() {
  $('logn').textContent = `Mis sesiones (${me.log.length})`; $('logmore').hidden = me.log.length <= shown;
  if ($('logbox').open) $('log').replaceChildren(...me.log.slice(-shown).reverse().map(sessionItem));
}

function sessionItem(x) {
  const e = document.createElement('details'), h = document.createElement('summary'), a = document.createElement('span'); e.className = 'ses';
  a.append(x.n || 'Sesión', Object.assign(document.createElement('small'), { textContent: `${when(x.a || x.d)}. ${dec(x.s / 60, 0)} min, ${dec(x.km || 0, 1)} km` })); h.append(a); e.append(h);
  e.ontoggle = () => {
    if (!e.open || e.children.length > 1) return;
    const facts = document.createElement('ul'), t = realLegs(x), add = (a, b) => facts.append(row('li', a, b)); facts.className = 'facts';
    if (t.length) { const b = document.createElement('div'); b.className = 'sbars'; b.append(...bars(t, !!(x.desk || x.id))); e.append(b); }
    if (x.a) add('Empezó', when(x.a)); add('Guardada', when(x.d));
    add('Duración', clock(Math.round(x.s))); add('Distancia', `${dec(x.km || 0, 2)} km`); add('Velocidad media', `${dec(mean(x), 1)} km/h`);
    if (x.up !== undefined) add('Subida', `${num(x.up)} m`); if (x.steps) add('Pasos', num(x.steps)); if (x.k) add('Calorías estimadas', `${num(x.k)} kcal`);
    if (!x.desk && x.r !== undefined) add('Cómo fue', FEEL[x.r]); if (x.ok === false) add('Completada', 'Menos de la mitad');
    if (x.m !== undefined) add('Datos', x.m ? 'Medidos por la cinta' : 'Previstos, sin cinta conectada');
    if (me.names[x.by]) add('Aparato', me.names[x.by]);
    e.append(facts); if (!t.length) return;
    const legs = document.createElement('ul'); legs.className = 'facts'; legs.append(...x.p.map(q => row('li', `Desde ${clock(q[0])}`, goal(q))));
    e.append(Object.assign(document.createElement('h3'), { textContent: 'Ritmo y cuesta' }), legs);
  };
  return e;
}

// Para hojas de cálculo en español: punto y coma entre columnas y coma decimal.
function table() {
  const two = x => String(x).padStart(2, '0'), date = ms => { const d = new Date(ms); return ms ? `${dayKey(d)} ${two(d.getHours())}:${two(d.getMinutes())}` : ''; }, n = (x, f) => x === undefined ? '' : String(Math.round(x * 10 ** f) / 10 ** f).replace('.', ',');
  const cell = x => /^[=+\-@\t]/.test(x) && !/^-?[\d,]+$/.test(x) ? `"'${x.replace(/"/g, '""')}"` : /[";\n\r]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x;   // un nombre pegado no puede colar una fórmula
  return '\ufeff' + [['Inicio', 'Guardada', 'Sesión', 'Tipo', 'Minutos', 'Km', 'Velocidad media (km/h)', 'Subida (m)', 'Pasos', 'Kcal', 'Cómo fue', 'Al menos la mitad', 'Medida por la cinta', 'Ritmo y cuesta'],
    ...me.log.map(x => [date(x.a), date(x.d), x.n || '', x.desk ? 'Trabajar' : x.id ? 'Ruta o reto' : 'Entreno', n(x.s / 60, 1), n(x.km, 2), n(mean(x), 1), n(x.up, 0), n(x.steps || undefined, 0), n(x.k || undefined, 0), x.desk || x.r === undefined ? '' : FEEL[x.r],
      ...[x.ok, x.m].map(y => y === undefined ? '' : y ? 'Sí' : 'No'), (x.p || []).map(q => `${clock(q[0])} ${goal(q)}`).join(' | ')])].map(r => r.map(cell).join(';')).join('\r\n');
}

export function init() {
  $('logbox').ontoggle = drawLog;
  $('logmore').onclick = () => { shown += 50; drawLog(); };
  $('csv').onclick = async () => {
    const text = table(), name = `cyberpad-sesiones-${dayKey()}.csv`, tell = t => { $('csvmsg').textContent = t; }; tell('');
    if (/iPhone|iPad/.test(navigator.userAgent)) {           // los navegadores de iPhone con Bluetooth no siempre dejan descargar: compartir o copiar
      const file = new File([text], name, { type: 'text/csv' });
      if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(text.slice(1)); tell('Copiadas: pégalas en Notas o en un correo.'); } catch { tell('Este navegador no deja descargarlas. Pruébalo en el ordenador.'); }
      return;
    }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
  };
}
