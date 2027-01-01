// Maquetas del rediseño: dibujan las pantallas propuestas con datos de ejemplo y la lógica real de los entrenos. No controlan nada.
//   npm run sim, y abrir http://localhost:5173/docs/maquetas/index.html?p=hoy
//   c: fucsia, violeta o azul, las paletas a elegir. z: easy, mid o hard, el momento del entreno.
//   p: hoy, entreno, aviso, ajustar, sin-conexion, rutas, ruta, trabajar, datos, sesion, ajustes
import { clock, dec, num } from '../../js/base.js';
import { asGroup, stages } from '../../js/gpx.js';
import { build, buildDesk, buildRoute, climb, kcalPlan, km, met, ROUTES, summit, total } from '../../js/plan.js';
import { sample } from '../../sim/datos.js';
import { ICONS } from './iconos.js';

const Q = new URLSearchParams(location.search); if (Q.has('c')) document.documentElement.dataset.palette = Q.get('c');
const NOW = new Date('2026-12-31T19:40:00'), D = sample(+NOW), KG = D.kg;
const i = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const zoneOf = (k, inc) => { const m = met(k, inc); return m < 3.6 ? 'easy' : m < 5.7 ? 'mid' : 'hard'; }, ZONES = { easy: ['Suave', 'Puedes charlar sin problema.'], mid: ['Medio', 'Hablas con frases completas.'], hard: ['Fuerte', 'Solo te salen frases cortas.'] };
const high = (k, inc) => Math.max(8, Math.min(100, (met(k, inc) - 1.6) / 6.2 * 100));
const bars = t => t.map(x => `<i data-zone="${zoneOf(x[1], x[2])}" style="flex:${x[0]} 0 0;height:${high(x[1], x[2])}%"></i>`).join('');
const byZone = t => t.reduce((o, x) => { o[zoneOf(x[1], x[2])] += x[0]; return o; }, { easy: 0, mid: 0, hard: 0 });
const legend = z => `<p class="legend">${Object.keys(ZONES).filter(k => z[k]).map(k => `<span data-zone="${k}">${ZONES[k][0]}, ${dec(z[k], 0)} min</span>`).join('')}</p>`;
const facts = l => `<dl class="facts">${l.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const factsOf = t => facts([['min', dec(total(t), 0)], ['km', dec(km(t), 1)], ['m de subida', dec(climb(t), 0)], ['kcal', dec(kcalPlan(t, KG), 0)]]);
const pressed = (l, n) => l.map((x, j) => `<button aria-pressed="${j === n}">${x}</button>`).join('');
const TABS = [['hoy', 'Hoy'], ['rutas', 'Rutas'], ['trabajar', 'Trabajar'], ['datos', 'Datos'], ['ajustes', 'Ajustes']];
const page = (tab, title, body, action = `<button class="btn">${i('bt')}Conectar</button>`) => `<div class="app"><header class="top">${title.startsWith("<") ? title : `<h1>${title}</h1>`}${action}</header>${body}</div><nav class="tabs" aria-label="Secciones">${TABS.map(([k, n]) => `<a href="?p=${k}"${k === tab ? ' class="on" aria-current="page"' : ''}>${i(k)}${n}</a>`).join('')}</nav>`;
const legsOf = x => x.p.map((q, j) => [((x.p[j + 1]?.[0] ?? x.s) - q[0]) / 60, q[1], q[2]]);
const dayName = (d, o) => d.toLocaleDateString('es-ES', o), key = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');

// ---------- Semana ----------
const monday = new Date(NOW); monday.setHours(12, 0, 0, 0); monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
function week(back = 0) {
  return Array.from({ length: 7 }, (_, j) => { const d = new Date(monday); d.setDate(d.getDate() + j - back * 7); const k = key(d), z = { easy: 0, mid: 0, hard: 0 }; for (const x of D.log.filter(x => key(new Date(x.d)) === k)) for (const [n, v] of Object.entries(byZone(legsOf(x)))) z[n] += v; const all = (D.days[k]?.s || 0) / 60; return { d, z, all, rest: Math.max(0, all - z.easy - z.mid - z.hard), day: D.days[k] }; });
}
const sum = (w, f) => w.reduce((a, x) => a + (f(x) || 0), 0), hours = m => m >= 60 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${Math.round(m)} min`;
function columns(list, label, now) {
  const top = Math.max(...list.map(x => x.all), 60), part = (v, z) => v >= 1 ? `<i${z ? ` data-zone="${z}"` : ''} style="height:${v / top * 84}%"></i>` : '';
  return `<div class="columns" role="img" aria-label="Minutos por día, por esfuerzo">${list.map(x => `<div>${x.all >= 1 ? `<b>${Math.round(x.all)}</b>` : ''}${part(x.z.hard, 'hard')}${part(x.z.mid, 'mid')}${part(x.z.easy, 'easy')}${part(x.rest)}</div>`).join('')}</div><div class="axis">${list.map((x, j) => `<span${j === now ? ' class="on"' : ''}>${label(x, j)}</span>`).join('')}</div>`;
}

// ---------- Pantallas ----------
const S = {};
const plan = build(6, 0, 7);
S.hoy = () => page('hoy', 'Hoy', `<div class="two"><section class="stack">
  <div class="gap-s"><h2 class="title title--l">${plan.n}</h2><p class="soft">Semana 2, sesión 2 de 5</p></div>
  <div class="profile full" role="img" aria-label="Perfil de la sesión">${bars(plan.t)}</div>${legend(byZone(plan.t))}
  ${factsOf(plan.t)}<button class="btn btn--main">Empezar</button>
  <div class="rows"><div><span class="grow"><b>Cambios automáticos</b><br><span class="small soft">La cinta cambia sola. Siempre avisa antes.</span></span><span class="switch on"></span></div><button><span class="grow">Ver los 13 tramos</span>${i('ir')}</button><button><span class="grow">Elegir otra sesión del plan</span>${i('ir')}</button></div></section>
  <section class="stack"><div class="gap-s"><h2>Esta semana</h2><p class="soft">${hours(sum(week(), x => x.all))} en ${week().filter(x => x.all > 1).length} días</p></div><div>${columns(week(), x => dayName(x.d, { weekday: 'narrow' }), 3)}</div></section></div>`);

const walk = (o, ground, dock, cls = '') => `<main class="walk ${cls}"><div class="view" style="--inc:${o.inc}"><div class="walk__top">${o.cut ? `${i('sinbt')}<span class="grow">Sin conexión</span>` : `<span class="dot"></span><span class="grow">${plan.n}</span>`}<span class="soft">${o.cut ? 'Último dato, hace 12 s' : 'Quedan 34 min'}</span></div>
  ${o.small ? `<section class="figures" aria-label="Ahora"><div class="fit"><div class="pair trio"><p><b>${o.kmh}</b>km/h</p><p><b>${o.inc} %</b>cuesta</p><p><b>${o.left}</b>para el cambio</p></div></div>` : `<section class="figures" aria-label="Ahora"><div class="fit"><p class="xl"><b>${o.kmh}</b>km/h</p><div class="pair"><p><b>${o.inc} %</b>cuesta</p><p><b>${o.left}</b>${o.label || 'para el cambio'}</p></div></div>`}</section>${ground}</div><footer class="dock">${dock}</footer></main>`;
const trail = el => { let a = 0; return `<div class="trail" style="--at:${el / total(plan.t) * 100}%">${plan.t.map(x => { a += x[0]; return `<i class="${a <= el ? 'past' : ''}" style="flex:${x[0]} 0 0;height:${high(x[1], x[2])}%"></i>`; }).join('')}</div>`; };
const STOP = `<button class="stop">${i('parar')}Parar</button>`, wide = matchMedia('(min-width: 900px)').matches;
const steps = (a, b) => `<div class="adjust"><div class="stepper"><button class="round" aria-label="Bajar velocidad">${i('menos')}</button><p><b>${a}</b>km/h</p><button class="round" aria-label="Subir velocidad">${i('mas')}</button></div><div class="stepper"><button class="round" aria-label="Bajar cuesta">${i('menos')}</button><p><b>${b} %</b>cuesta</p><button class="round" aria-label="Subir cuesta">${i('mas')}</button></div></div>`;
const more = `<div class="adjust__more"><button class="link">${i('saltar')}Siguiente tramo</button><button class="link">Terminar</button></div>`;
const dock = (a, b) => wide ? `${steps(a, b)}<button class="btn btn--walk">${i('pausa')}Pausa</button>${more}${STOP}` : `<div class="dock__row"><button class="btn btn--walk">${i('ajustar')}Ajustar</button><button class="btn btn--walk">${i('pausa')}Pausa</button></div>${STOP}`;
const ground = (z, next, el, steps) => `<section class="ground" data-zone="${z}"><div class="ground__row"><div><h2>${ZONES[z][0]}</h2><p class="talk">${ZONES[z][1]}</p></div><p class="steps"><b>${num(steps)}</b>pasos</p></div><p class="next">${next}</p>${trail(el)}</section>`;
const MOMENTS = { easy: [{ kmh: '3,5', inc: 2, left: '1:48' }, 'Después, 4,0 km/h y 10 %', 11.2, 2312], mid: [{ kmh: '4,8', inc: 5, left: '3:20' }, 'Después, 4,8 km/h y 3 %', 21.7, 4630], hard: [{ kmh: '4,0', inc: 10, left: '2:16' }, 'Después, 3,5 km/h y 2 %', 7.7, 2043] };
S.entreno = () => { const z = Q.get('z') || 'hard', [o, next, el, steps] = MOMENTS[z]; return walk(o, ground(z, next, el, steps), dock(o.kmh, o.inc)); };
S.aviso = () => walk({ kmh: '3,5', inc: 2, left: '0:04' }, `<section class="ground soon" data-zone="hard" role="status"><h2>Cambia en 4 segundos</h2><p class="to"><b>${i('sube')}4,0 <small>km/h</small></b><b>${i('sube')}10 %</b></p><div class="count"><i style="width:40%"></i></div></section>`, dock('3,5', 2));
S.ajustar = () => wide ? S.entreno() : walk({ kmh: '4,0', inc: 10, left: '2:16', small: true }, '', `${steps('4,0', 10)}${more}<button class="btn btn--walk">Listo</button>${STOP}`);
S['sin-conexion'] = () => walk({ kmh: '4,0', inc: 10, left: '2:05', cut: true }, `<section class="ground cut" role="alert" style="--rise:0px"><h2>Conexión perdida</h2><p>La cinta puede seguir en marcha. Párala con su mando o con sus botones.</p><p class="next">Reconectando, intento 2 de 20</p></section>`, `<button class="stop stop--far">${i('sinbt')}<span>Parar<small>Ahora no llega a la cinta. Usa el mando.</small></span></button>`, 'stale');

// Perfil de altitud. El color es el esfuerzo que pide cada cuesta andando a 4 km/h: hasta 2 %, de 3 a 8 % y más de 8 %.
const SLOPES = '<p class="legend"><span data-zone="easy">hasta 2 %</span><span data-zone="mid">3 a 8 %</span><span data-zone="hard">más de 8 %</span></p>';
const [rid, { v: route }] = Object.entries(D.routes)[0], own = asGroup(rid, route), all = stages(route);
function ridge(r, from = 0, to = r.km) {
  const n = r.alt.length - 1, low = Math.min(...r.alt), top = Math.max(...r.alt), y = m => 96 - (m - low) / (top - low) * 86, at = k => k / r.km * n, alt = a => { const j = Math.min(n - 1, Math.floor(a)); return r.alt[j] + (r.alt[j + 1] - r.alt[j]) * (a - j); };
  let pos = 0; return r.k.map(([k, g]) => { const a = at(pos), b = at(pos += k), p = [[a, alt(a)], ...r.alt.map((m, j) => [j, m]).filter(x => x[0] > a && x[0] < b), [Math.min(n, b), alt(Math.min(n, b))]], on = pos > from + .01 && pos - k < to - .01; const inc = Math.min(14, Math.max(0, g));
    return `<path${on ? ` data-zone="${zoneOf(4, inc)}"` : ''} d="M${a / n * 400} 100${p.map(([x, m]) => `L${x / n * 400} ${y(m)}`).join('')}L${b / n * 400} 100Z"/>`; }).join('');
}
const silhouette = (r, l = '', from, to) => `<svg class="ridge ${l}" viewBox="0 0 400 100" preserveAspectRatio="none" role="img" aria-label="Perfil de altitud">${ridge(r, from, to)}</svg>`;
function asRoute(list) { const k = list.flatMap(x => x.k), long = k.reduce((a, x) => a + x[0], 0); let h = 0, pos = 0; const pts = [[0, 0], ...k.map(([d, g]) => [pos += d, h += d * g * 10])]; return { km: long, up: h, k, alt: Array.from({ length: 160 }, (_, j) => { const x = long * j / 159, n = Math.max(1, pts.findIndex(p => p[0] >= x - 1e-9)), [a, b] = [pts[n - 1], pts[n] || pts.at(-1)]; return a[1] + (b[1] - a[1]) * (x - a[0]) / ((b[0] - a[0]) || 1); }) }; }
const card = (name, r, n, done) => `<button class="route"><span class="meta"><span><h2>${name}</h2><span class="soft">${dec(r.km, 1)} km, ${num(r.up)} m de subida, ${n} etapas</span></span></span>${silhouette(r, 'full-svg')}<span class="done" role="img" aria-label="${done} de ${n} etapas hechas">${Array.from({ length: n }, (_, j) => `<i${j < done ? ' class="on"' : ''}></i>`).join('')}</span></button>`;
S.rutas = () => page('rutas', 'Rutas', `<div class="two" style="row-gap:48px"><section>${card(route.n, route, all.length, 2)}</section>${ROUTES.filter(g => g[1][0].k).map(([n, l], j) => `<section>${card(['O Cebreiro', 'Alpe d’Huez', 'Lagos de Covadonga'][j], asRoute(l), l.length, [1, 0, 0][j])}</section>`).join('')}</div>`, `<button class="btn">${i('mas')}Añadir GPX</button>`);
S.ruta = () => { const s = all[1], w = buildRoute(own[1][1].id, 1, 0, [own]), lat = route.xy.map(p => p[0]), lon = route.xy.map(p => p[1]), c = Math.cos(lat[0] * Math.PI / 180), box = [(Math.max(...lon) - Math.min(...lon)) * c, Math.max(...lat) - Math.min(...lat)], m = 180 / Math.max(box[1], box[0] / 1.9), pt = p => `${200 + ((p[1] - (Math.max(...lon) + Math.min(...lon)) / 2) * c * m)},${105 - (p[0] - (Math.max(...lat) + Math.min(...lat)) / 2) * m}`, n = route.xy.length - 1, a = Math.round(s.from / route.km * n), b = Math.round(s.to / route.km * n), line = (x, y) => route.xy.slice(x, y + 1).map(pt).join(' ');
  return page('rutas', `<a class="link">${i('atras')}Rutas</a>`, `<div class="two"><section class="stack"><div class="gap-s"><h1 class="title--l">${route.n}</h1><p class="soft">${dec(route.km, 1)} km y ${num(route.up)} m de subida, de ${num(Math.min(...route.alt))} a ${num(Math.max(...route.alt))} m de altitud</p></div>
  <svg class="map full" viewBox="0 0 400 210" role="img" aria-label="Recorrido, con la etapa 2 resaltada"><polyline class="all" points="${line(0, n)}"/><polyline class="halo" points="${line(a, b)}"/><polyline class="now" points="${line(a, b)}"/></svg>
  <div class="gap-s">${silhouette(route, 'ridge--l', s.from, s.to)}${SLOPES}</div><div class="stages">${all.map((x, j) => `<button aria-pressed="${j === 1}"><b>${j + 1}</b>${dec(x.to - x.from, 1)} km</button>`).join('')}</div></section>
  <section class="stack"><h2>Etapa 2, del km ${dec(s.from, 1)} al ${dec(s.to, 1)}</h2>${factsOf(w.t)}
  <div class="gap-s"><div class="seg">${pressed(['Paseo', 'Firme', 'Fuerte'], 1)}</div><p class="small soft">Dices frases completas, pero no podrías cantar.</p></div>
  <div class="stepper"><span style="flex:1;font:var(--t-strong)">Esfuerzo</span><button class="round round--s" aria-label="Menos">${i('menos')}</button><b style="font-size:1.25rem">Normal</b><button class="round round--s" aria-label="Más">${i('mas')}</button></div>
  <button class="btn btn--main">Empezar etapa 2</button></section></div>`); };
S.trabajar = () => { const w = buildDesk(0, 45, 2, 1); return page('trabajar', 'Trabajar', `<div class="two"><section class="stack"><div class="seg">${pressed(['Programar', 'Revisar', 'Llamadas'], 0)}</div><div class="profile full" role="img" aria-label="Perfil de la sesión">${bars(w.t)}</div>${legend(byZone(w.t))}${factsOf(w.t)}<button class="btn btn--main">Empezar</button></section>
  <section class="stack"><div class="gap-s"><h2>Cuánto sube</h2><div class="seg">${pressed(['Llano', '6 %', '10 %', '14 %'], 2)}</div></div><div class="gap-s"><h2>Cuántos minutos</h2><div class="seg">${pressed(['20', '30', '45', '60'], 2)}</div></div><div class="rows"><div><span class="grow"><b>Pitido antes de cada cambio</b><br><span class="small soft">Sin voz, por si estás en una llamada. El aviso en pantalla sale siempre.</span></span><span class="switch"></span></div></div></section></div>`); };

const rowOf = x => `<button><span class="profile profile--s" aria-hidden="true">${bars(legsOf(x))}</span><span class="grow"><b>${x.n}</b><br><span class="small soft">${dayName(new Date(x.d), { weekday: 'short', day: 'numeric', month: 'short' })}, ${dec(x.km, 1)} km, ${x.up} m</span></span><b>${Math.round(x.s / 60)} min</b></button>`;
S.datos = () => { const w = week(), before = sum(week(1), x => x.all), now = sum(w, x => x.all), z = w.reduce((o, x) => { for (const k in o) o[k] += x.z[k]; return o; }, { easy: 0, mid: 0, hard: 0 }), up = Object.values(D.days).reduce((a, x) => a + x.up, 0);
  return page('datos', 'Datos', `<div class="two"><section class="stack"><div class="seg">${pressed(['Minutos', 'Km', 'Subida', 'Pasos'], 0)}</div><div class="gap-s"><p class="big">${hours(now)}</p><p class="soft">Esta semana. La pasada, ${hours(before)}.</p></div><div>${columns(w, x => dayName(x.d, { weekday: 'narrow' }), 3)}</div><p class="legend">${Object.keys(ZONES).filter(k => z[k] >= 1).map(k => `<span data-zone="${k}">${ZONES[k][0]}, ${Math.round(z[k])} min</span>`).join('')}<span>Sin sesión, ${Math.round(sum(w, x => x.rest))} min</span></p>
  ${facts([['km', dec(sum(w, x => x.day?.km), 1)], ['m de subida', num(sum(w, x => x.day?.up))], ['pasos', num(sum(w, x => x.day?.steps))], ['kcal', num(sum(w, x => x.day?.k))]])}</section>
  <section class="stack"><div class="gap-s"><h2>Tu subida</h2><p>${summit(up)}</p></div><div><h2>Sesiones</h2><div class="rows">${D.log.slice(-5).reverse().map(rowOf).join('')}</div><button class="link">Ver las ${D.log.length}</button></div></section></div>`, `<button class="btn">Exportar</button>`); };
S.sesion = () => { const x = D.log.at(-1), t = legsOf(x); return page('datos', `<a class="link">${i('atras')}Datos</a>`, `<div class="two"><section class="stack"><div class="gap-s"><h1 class="title--l">${x.n}</h1><p class="soft">${dayName(new Date(x.a), { weekday: 'long', day: 'numeric', month: 'long' })}, a las 18:32. Desde el iPhone.</p></div><div class="profile full" role="img" aria-label="Ritmo real">${bars(t)}</div>${legend(byZone(t))}${facts([['duración', clock(x.s)], ['km', dec(x.km, 2)], ['km/h de media', dec(x.km / x.s * 3600, 1)], ['m de subida', num(x.up)], ['pasos', num(x.steps)], ['kcal', num(x.k)]])}<p>Te pareció <b>fácil</b>. Datos medidos por la cinta.</p></section>
  <section><h2>Ritmo y cuesta</h2><div class="rows">${t.slice(0, 8).map((q, j) => `<div data-zone="${zoneOf(q[1], q[2])}"><span class="soft" style="width:56px">${clock(x.p[j][0])}</span><span class="grow">${dec(q[1], 1)} km/h y ${q[2]} %</span><span class="legend"><span>${ZONES[zoneOf(q[1], q[2])][0]}</span></span></div>`).join('')}</div></section></div>`); };
S.ajustes = () => page('ajustes', 'Ajustes', `<div class="two"><div><section><h2>Tu cuenta</h2><div class="rows"><div><span class="grow"><b>yo@ejemplo.es</b><br><span class="small soft">Guardado en la base de datos hace 2 min. iPhone y Mac.</span></span><button class="link">Salir</button></div></div></section>
  <section><h2>Tú</h2><div class="rows"><div><span class="grow"><b>Peso</b><br><span class="small soft">Para estimar las calorías</span></span><span class="field"><input value="74" inputmode="decimal" aria-label="Peso en kilos" style="width:88px;margin:0;text-align:end"></span>kg</div></div></section>
  <section><h2>Avisos antes de un cambio</h2><div class="rows"><div><span class="grow"><b>En pantalla</b><br><span class="small soft">Siempre, 10 segundos antes</span></span>${i('hecho')}</div><div><span class="grow"><b>Voz al entrenar</b></span><span class="switch on"></span></div><div><span class="grow"><b>Pitido al trabajar</b></span><span class="switch"></span></div></div></section></div>
  <div><section><h2>Cinta</h2><div class="rows"><div><span class="grow"><b>URTM051</b><br><span class="small soft">1 a 6 km/h, 0 a 14 %. Firmware V90.08.15</span></span></div><button><span class="grow">Ficha y últimas órdenes</span>${i('ir')}</button><button><span class="grow">Seguridad</span>${i('ir')}</button></div></section>
  <section><h2>Entrenos y datos</h2><div class="rows"><button><span class="grow">Pegar un entreno o una copia</span>${i('ir')}</button><button><span class="grow">Copiar mis datos</span>${i('ir')}</button><button><span class="grow">Instalar CyberPad</span>${i('ir')}</button></div></section></div></div>`, `<button class="btn">${i('bt')}Conectar</button>`);

const p = Q.get('p') || 'hoy';
document.body.innerHTML = (S[p] || S.hoy)();
