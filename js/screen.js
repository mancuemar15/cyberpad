// Pestañas, listas del plan y de rutas, y vista previa.
import { $, clamp, dec, num, row } from './base.js';
import { cp, fit } from './control.js';
import { dayKey, dayKeys, dayOf } from './days.js';
import { drawDay, status, still } from './header.js';
import { build, buildDesk, buildRoute, climb, DESK, EFFORT, effort, goal, GRADES, kcalPlan, km, level, met, MINUTES, PACES, ROUTES, SESSIONS, shapeOf, SHAPES, summit, total, tough, WEEKS } from './plan.js';
import { drawOwn, ownRoutes } from './routes.js';
import { drawLog } from './sessions.js';
import { S } from './state.js';
import { keep, me } from './store.js';
import { begin } from './workout.js';

export function refresh() { if (S.run) drawDay(); else drawPage(); if (document.activeElement !== $('kg')) $('kg').value = me.kg || ''; }
export let work;
export const auto = () => (S.run ? S.run.work.desk : S.page === 'desk') ? me.autod : me.auto;   // al trabajar y al entrenar se elige por separado

// Dibuja la pestaña actual. Cada una tiene una sola acción principal: Empezar.
export function drawPage() {
  const desk = S.page === 'desk', route = S.page === 'route', plan = S.page === 'train' && !S.custom, hide = (id, x) => { $(id).hidden = x; };
  work = S.run ? S.run.work : S.custom && S.page === 'train' ? S.custom : desk ? buildDesk(me.d, me.min, me.h, shapeOf(me.mix)) : route ? buildRoute(me.r, me.pace, me.off, ownRoutes(), me.eff) : build(S.view, me.off, me.seed);
  hide('list', !!S.run || !route || S.routeOpen); hide('more', !!S.run || S.page !== 'more'); hide('session', !S.run && (S.page === 'more' || route && !S.routeOpen));
  document.body.classList.toggle('run', !!S.run && !S.run.over); document.body.classList.toggle('desk', desk); hide('tabs', !!S.run); fit(); hide('now', !S.run || !!S.run.over); hide('idle', !!S.run); hide('doing', !S.run || !!S.run.over); hide('rate', !S.run?.over); hide('fix', !S.run || !!S.run.over);
  hide('autobox', !(S.linked && cp) || !!S.run?.over); $('auto').textContent = `Cambios automáticos: ${auto() ? 'sí' : 'no'}`;
  $('autop').textContent = auto() ? desk || S.run?.work.desk ? `La cinta sube y baja la cuesta sola.${me.bip ? '' : ' Si quieres un aviso antes, activa el pitido en Ajustes.'}` : 'La cinta cambia sola de velocidad y cuesta en cada tramo.' : 'Los cambios los haces tú, aquí abajo o con el mando.';
  if (S.run) $('doing').append($('autobox')); else $('tgo').after($('autobox'));
  $('pnote').textContent = S.linked && cp ? 'Pausa detiene también la cinta.' : 'Pausa solo detiene el cronómetro. La cinta se para con el mando.';
  hide('pick', !!S.run); hide('pace', !route || !work.real); hide('effbox', !route || !work.real || !!S.run); hide('kind', !desk); hide('deskbox', !desk); hide('planbox', !plan); hide('week', desk || route); hide('peakline', desk || route);
  document.querySelectorAll('#tabs button').forEach(b => { b.classList.toggle('on', b.dataset.m === S.page); b.setAttribute('aria-current', b.dataset.m === S.page ? 'page' : 'false'); });
  status();

  const today = me.log.some(x => x.ok && !x.desk && new Date(x.d).toDateString() === new Date().toDateString()), hard = me.log.filter(x => x.hard).pop();
  $('back').textContent = route ? '‹ Todas las rutas' : '‹ Volver a la sesión de hoy'; hide('back', !!S.run || !(route || S.page === 'train' && (S.custom || S.view !== me.i)));
  $('kick').textContent = S.run ? '' : S.custom && S.page === 'train' ? 'Entreno a medida' : desk ? 'Trabajar caminando' : route ? 'Ruta' : `${S.view !== me.i ? 'Plan' : today ? 'Siguiente sesión' : 'Hoy te toca'}: semana ${Math.floor(S.view / 5) % 4 + 1}, sesión ${S.view % 5 + 1} de 5`;
  $('tname').textContent = work.n;
  $('tmeta').textContent = S.run ? '' : `${dec(total(work.t), 0)} min${desk ? ` a ${dec(work.t[1][1], 1)} km/h${work.about}` : `, ${level(work.t).toLowerCase()}`}${me.kg ? `, unas ${dec(kcalPlan(work.t, me.kg), 0)} kcal` : ''}`;
  $('warn').textContent = desk ? '' : tough(work.t) >= 65 && hard && Date.now() - hard.d < 40 * 36e5 ? 'Tu última sesión dura fue hace menos de dos días. Hoy te conviene más una suave.' : plan && S.view === me.i && today ? 'Hoy ya has entrenado. Esta puede esperar a mañana.' : '';
  chips('pace', PACES.map(x => x[0]), me.pace, j => { me.pace = j; });
  $('effn').textContent = me.eff ? `${me.eff > 0 ? '+' : '−'}${dec(Math.abs(me.eff) / 2, 1)} MET` : 'Normal'; $('effdn').disabled = me.eff <= EFFORT[0]; $('effup').disabled = me.eff >= EFFORT[1]; $('efft').textContent = PACES[me.pace][3];
  chips('kind', DESK.map(x => x.s), me.d, j => { me.d = j; });
  chips('grade', GRADES.map(x => x.top ? `${x.n}, ${x.top} %` : x.n), me.h, j => { me.h = j; });
  chips('mins', MINUTES.map(x => `${x} min`), MINUTES.indexOf(me.min), j => { me.min = MINUTES[j]; });
  $('desksum').textContent = `Cuesta y duración: ${GRADES[me.h].n.toLowerCase()}, ${me.min} min`;

  $('bars').replaceChildren(...bars(work.t, work.real || work.grade)); hide('remix', !desk || !!S.run || !work.grade);
  $('why').textContent = work.why; drawOwn(route && !S.run ? me.r : '');
  $('nums').textContent = `${dec(km(work.t), 1)} km y ${dec(climb(work.t), 0)} m de subida.`;
  hide('reroute', !plan || S.view % 5 !== 4);
  terrain(); if (S.run) hide('mark', false); else { stopPlay(); peek(0); hide('mark', !$('inside').open); }
  $('legs').replaceChildren(...work.t.map(x => row('li', `${dec(x[0], x[0] % 1 ? 1 : 0)} min a ${goal(x)}`, effort(x)[0])));

  const mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7);
  const days = dayKeys().map(k => [k, dayOf(k)]).filter(x => x[1].s >= 30), wk = days.filter(x => x[0] >= dayKey(mon)), add = k => wk.reduce((a, x) => a + (x[1][k] || 0), 0);
  $('week').textContent = wk.length ? `Esta semana: ${add('steps') ? `${num(add('steps'))} pasos, ` : ''}${dec(add('s') / 60, 0)} min, ${dec(add('km'), 1)} km, ${dec(add('up'), 0)}\u00a0m de subida${add('k') ? ` y unas ${num(add('k'))}\u00a0kcal` : ''}.` : me.kg ? '' : 'Pon tu peso en Ajustes para ver las calorías.';
  $('peakline').textContent = summit(days.reduce((a, x) => a + (x[1].up || 0), 0));
  hide('histbox', !plan || !days.length); hide('logbox', !plan || !me.log.length); drawLog();
  $('hist').replaceChildren(...days.slice(0, 30).map(([k, o]) => row('li', new Date(`${k}T12:00`).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }), `${o.steps ? `${num(o.steps)} pasos, ` : ''}${dec(o.km, 1)} km, ${dec(o.s / 60, 0)} min${o.k ? `, ${num(o.k)} kcal` : ''}`)));

  const item = (name, sub, t, slope, on, go) => { const b = document.createElement('button'), a = document.createElement('span'), k = document.createElement('span'); a.append(name, Object.assign(document.createElement('small'), { textContent: sub })); k.className = 'spark'; k.append(...bars(t, slope)); b.append(a, k); b.classList.toggle('on', on); b.onclick = () => { go(); drawPage(); scrollTo(0, 0); }; return b; };
  const title = text => Object.assign(document.createElement('h3'), { textContent: text }), info = t => `${dec(total(t), 0)} min, ${level(t).toLowerCase()}`;
  $('plan').replaceChildren(...WEEKS.flatMap((name, w) => [title(name), ...SESSIONS.map((s, d) => { const i = w * 5 + d, t = build(i, me.off, me.seed).t; return item(s.n, i < me.i ? 'Hecha' : info(t), t, false, i === S.view && !S.custom, () => { S.custom = null; S.view = i; $('planbox').open = false; }); })]));
  const mine = ownRoutes();
  $('routes').replaceChildren(...[...mine, ...ROUTES].flatMap(([name, all]) => [title(name), ...all.map(x => { const o = buildRoute(x.id, me.pace, me.off, mine, me.eff), short = x.s || x.n.replace(/^.*?: /, ''); return item(short[0].toUpperCase() + short.slice(1), `${me.log.some(l => l.id === x.id && l.ok) ? 'Hecha. ' : ''}${info(o.t)}`, o.t, o.real, false, () => { me.r = x.id; S.routeOpen = true; keep(); }); })]));
  $('snd').textContent = `Voz al entrenar: ${me.snd ? 'sí' : 'no'}`; $('bip').textContent = `Pitido al trabajar: ${me.bip ? 'sí' : 'no'}`;
}
export const bars = (t, slope) => t.map(x => { const i = document.createElement('i'); i.style.cssText = `flex:${x[0]} 0 0;height:${clamp(slope ? x[2] / (slope === true ? 14 : slope) * 100 : (met(x[1], x[2]) - 1.2) / 7.3 * 100, [slope ? 2 : 6, 100])}%`; return i; });

// ---------- Vista previa ----------
const upto = (t, m) => { const o = []; for (const x of t) { if (m <= 0) break; o.push([Math.min(x[0], m), x[1], x[2]]); m -= x[0]; } return o; };
const at = (t, m) => { for (const x of t) { if (m < x[0]) return x; m -= x[0]; } return t[t.length - 1]; };
function terrain() {                                       // subida acumulada, con el tiempo en horizontal
  const T = total(work.t), H = Math.max(climb(work.t), 40); let m = 0, d = 'M0 100';
  for (const x of [[0, 0, 0], ...work.t]) { m += x[0]; d += `L${m / T * 100} ${98 - climb(upto(work.t, m)) / H * 94}`; }
  $('hp').setAttribute('d', `${d}L100 100Z`);
}

function peek(m) {
  const T = total(work.t), x = at(work.t, m), done = upto(work.t, m);
  $('mark').style.left = `${m / T * 100}%`; $('scrub').max = T; $('scrub').value = m;
  $('mt').setAttribute('transform', `rotate(${-Math.atan(x[2] / 100) * 180 / Math.PI} 10 33)`);
  $('pvt').textContent = goal(x);
  $('pvs').textContent = `Minuto ${Math.floor(m)} de ${dec(T, 0)}. ${effort(x)[0]}. Llevas ${dec(climb(done), 0)}\u00a0m de subida${me.kg ? ` y ${dec(kcalPlan(done, me.kg), 0)}\u00a0kcal` : ''}.`;
}
let film = 0;
function stopPlay() { cancelAnimationFrame(film); film = 0; $('play').textContent = 'Previsualizar'; }
function playAll() {                                       // el entreno entero en 20 segundos
  const T = total(work.t); let m = Number($('scrub').value) >= T ? 0 : Number($('scrub').value), last = 0, belt = 0;
  $('play').textContent = 'Parar vista previa';
  const frame = now => {
    if (last) { const dt = Math.min(.1, (now - last) / 1000); m += dt * T / 20; if (!still.matches) $('mb').setAttribute('stroke-dashoffset', belt = (belt + at(work.t, m)[1] * 12 * dt) % 15); }
    last = now; peek(Math.min(m, T));
    if (m >= T) stopPlay(); else film = requestAnimationFrame(frame);
  };
  film = requestAnimationFrame(frame);
}

function chips(id, names, on, pick) { $(id).replaceChildren(...names.map((n, j) => { const b = document.createElement('button'); b.textContent = n; b.classList.toggle('on', j === on); b.onclick = () => { pick(j); keep(); drawPage(); }; return b; })); }

export function init() {
  $('tgo').onclick = () => begin();
  $('scrub').oninput = () => { if (film) stopPlay(); peek(Number($('scrub').value)); };
  $('play').onclick = () => { if (film) stopPlay(); else playAll(); };
  for (const [id, x] of [['effdn', -1], ['effup', 1]]) $(id).onclick = () => { me.eff = clamp(me.eff + x, EFFORT); keep(); drawPage(); };
  $('remix').onclick = () => { me.mix = (me.mix + 1) % SHAPES.length; keep(); drawPage(); };
  $('reroute').onclick = () => { me.seed = Math.floor(Math.random() * 1e6); keep(); drawPage(); };
  $('back').onclick = () => { if (S.page === 'route') S.routeOpen = false; else { S.custom = null; S.view = me.i; } drawPage(); };
  $('inside').ontoggle = () => { $('mark').hidden = !S.run && !$('inside').open; if (!$('inside').open) stopPlay(); };
  $('snd').onclick = () => { me.snd = !me.snd; keep(); drawPage(); };
  $('bip').onclick = () => { me.bip = !me.bip; keep(); drawPage(); };
  document.querySelectorAll('#tabs button').forEach(b => { b.onclick = () => { S.page = b.dataset.m; S.routeOpen = false; S.custom = null; S.view = me.i; drawPage(); scrollTo(0, 0); }; });
  if (me.kg) $('kg').value = me.kg;
  $('kg').onchange = () => { const x = Number($('kg').value); me.kg = x >= 35 && x <= 250 ? x : 0; keep(); drawPage(); };
}
