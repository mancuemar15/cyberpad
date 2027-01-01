// Sesión en marcha: cronómetro, tramos, avisos y resultado.
import { sync } from './account.js';
import { $, clamp, clock, dec, num } from './base.js';
import { awake, wanted } from './bluetooth.js';
import { cp, halt, moving, want } from './control.js';
import { addDay, dayKey, EMPTY, mark } from './days.js';
import { effort, goal, kcalMin, SESSIONS, total, tough } from './plan.js';
import { auto, drawPage, work } from './screen.js';
import { S } from './state.js';
import { keep, me, savedAt } from './store.js';

function beep() { try { const o = S.audio.createOscillator(), g = S.audio.createGain(); o.frequency.value = 880; g.gain.value = .2; o.connect(g).connect(S.audio.destination); o.start(); o.stop(S.audio.currentTime + .18); } catch {} }
function speak(text) {
  if (S.run?.work.desk) { if (me.bip) beep(); return; }      // trabajando nunca habla: puedes estar en una llamada
  if (!me.snd) return;
  beep();
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'es-ES'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {}
}

export function begin(el = 0) {
  try { S.audio ??= new (window.AudioContext || window.webkitAudioContext)(); S.audio.resume(); } catch {}
  S.run = { work, start: Date.now(), p: [], real: false, el, sec: 0, km: 0, up: 0, kcal: 0, steps: 0, counts: false, loose: null, last: Date.now(), seg: -1, warned: -1, custom: !!S.custom, i: S.view, paused: false };
  $('all').hidden = true; awake(); drawPage(); tick(); keep(); scrollTo(0, 0);
}

export function tick() {
  if (!S.run || S.run.over) return;
  const now = Date.now(), belt0 = wanted && S.live.kmh === 0;
  if (!belt0) S.run.still = 0; else S.run.still ||= now;
  const waiting = belt0 && (S.run.el < 1 || now - S.run.still > 3000);   // la cinta está parada: el cronómetro espera
  const t = S.run.work.t, dt = S.run.paused || waiting ? 0 : Math.min((now - S.run.last) / 1000, total(S.run.work.t) * 60 - S.run.el); let i = 0, start = 0;
  S.run.el += dt; S.run.sec += dt; S.run.last = now; S.run.idle = waiting;
  while (i < t.length && S.run.el >= start + t[i][0] * 60) start += t[i++][0] * 60;
  { // se cuenta con lo que marca la cinta; sin conexión, con lo que toca en el tramo
    const real = wanted && S.live.kmh > 0 && now - S.lastPacket < 6000, y = t[Math.min(i, t.length - 1)], k = real ? S.live.kmh : y[1], c = real ? S.live.inc ?? y[2] : y[2];
    const d = { s: dt, km: k * dt / 3600, up: k * dt / 3.6 * Math.sin(Math.atan(c / 100)), k: me.kg ? kcalMin(k, c, me.kg) * dt / 60 : 0 };
    S.run.km += d.km; S.run.up += d.up; S.run.kcal += d.k; S.run.real ||= real;
    const q = [S.run.p.length ? Math.round(S.run.sec) : 0, Math.round(k * 10) / 10, Math.round(c)], z = S.run.p.at(-1);   // cambios de ritmo, con 5 s de margen
    if (dt && S.run.p.length < 1000 && (!z || (q[1] !== z[1] || q[2] !== z[2]) && q[0] - z[0] >= 5)) S.run.p.push(q);
    if (!wanted && dt) { addDay(d); S.run.loose = { ...EMPTY, ...S.run.loose }; for (const f in d) S.run.loose[f] += d[f]; }   // sin cinta conectada, el día se apunta con lo previsto
    if (now - savedAt > 4000) keep();
  }
  if (i >= t.length) return finishRun();
  // Cambios automáticos: una orden por tramo, con la banda ya en marcha. Si luego cambias algo a mano, se respeta.
  if (belt0) { S.run.done = -1; S.run.since = 0; } else if (S.live.kmh > 0) S.run.since ||= now;
  if (auto() && !S.run.paused && moving() && now - S.run.since > 2500 && S.run.done !== i) { S.run.done = i; S.run.at = now; want(t[i][1], t[i][2]); }
  const x = t[i], left = Math.ceil(start + x[0] * 60 - S.run.el), nx = t[i + 1];
  if (i !== S.run.seg) {
    S.run.seg = i; speak(`Ahora, ${goal(x)}`);
    [...$('bars').children].forEach((b, j) => { b.className = j < i ? 'done' : j === i ? 'now' : ''; });
    $('gk').textContent = dec(x[1], 1); $('gi').textContent = x[2]; $('cue').textContent = `${effort(x)[0]}. ${effort(x)[1]}`;
  }
  if (left <= 10 && nx && S.run.warned !== i && !S.run.paused) { S.run.warned = i; speak(`En diez segundos, ${goal(nx)}`); }
  $('mark').style.left = `${S.run.el / 60 / total(t) * 100}%`;
  $('left').textContent = clock(left);
  $('next').textContent = nx ? `y luego ${goal(nx)}` : 'y terminas';
  $('bs').textContent = S.run.counts ? num(S.run.steps) : '–'; $('bk').textContent = dec(S.run.km, 2); $('bu').textContent = dec(S.run.up, 0); $('bc').textContent = dec(S.run.kcal, 0); $('bkc').hidden = !me.kg;
  $('real').textContent = wanted && S.live.kmh !== undefined ? `La cinta marca ${dec(S.live.kmh, 1)} km/h${S.live.inc === undefined ? '' : ` y ${dec(S.live.inc, 0)} %`}.` : '';
  $('hold').textContent = S.run.paused ? 'Seguir' : 'Pausa';
  const off = [];
  if (wanted && S.live.kmh > 0 && now - S.lastPacket < 6000) {
    if (Math.abs(S.live.kmh - x[1]) > .25) off.push(`${S.live.kmh < x[1] ? 'sube' : 'baja'} a ${dec(x[1], 1)} km/h`);
    if (S.live.inc !== undefined && Math.abs(S.live.inc - x[2]) > .6) off.push(`${S.live.inc < x[2] ? 'sube' : 'baja'} la cuesta al ${x[2]} %`);
  }
  $('fix').textContent = S.run.paused ? 'En pausa.' : waiting ? (cp ? 'Arranca la cinta y sigo contando.' : 'Arranca la cinta con el mando y sigo contando.') : !off.length ? '' : auto() && cp ? (now - S.run.at < 25000 ? `Ajustando a ${goal(x)}…` : 'Has cambiado el ritmo. Lo respeto hasta el próximo tramo.') : `${cp ? 'Cambia' : 'Con el mando'}: ${off.join(' y ')}.`;
}
const half = () => S.run.sec >= total(S.run.work.t) * 30;                         // con menos de la mitad, el plan no avanza
const swaps = () => S.run.work.route && half() && [1, 3, 4].includes(me.i % 5);   // una ruta o un reto vale por la sesión dura o larga que tocaba
const restDay = () => S.run.work.desk && S.run.sec >= 30 * 60 && me.i % 5 === 2;   // 30 min trabajando valen por la sesión suave
function finishRun() {
  const planned = total(S.run.work.t) * 60; S.run.over = true; showSum(planned);
  if (S.run.el >= planned) speak('Entreno terminado. Buen trabajo.');
  keep(); scrollTo(0, 0);
}

export function showSum(planned = total(S.run.work.t) * 60) {
  $('sum').textContent = `${S.run.sec >= planned * .9 ? 'Sesión completa' : 'Sesión acortada'}: ${clock(Math.round(S.run.sec))} caminando, ${S.run.counts ? `${num(S.run.steps)} pasos, ` : ''}${dec(S.run.km, 2)} km, ${dec(S.run.up, 0)} m de subida${me.kg ? ` y unas ${dec(S.run.kcal, 0)} kcal` : ''}.${restDay() ? ' Cuenta como tu Paseo activo del plan.' : swaps() ? ` Cuenta como tu sesión de ${SESSIONS[me.i % 5].n} del plan.` : !S.run.work.desk && !half() ? ' Es menos de la mitad, así que esta sesión sigue pendiente.' : ''}${S.live.kmh > 0 && S.linked ? ' La cinta sigue en marcha: para cuando quieras.' : ''}`;
  const desk = !!S.run.work.desk; $('ask').hidden = $('rpe').hidden = desk; $('saved').hidden = !desk;
  drawPage(); $('kick').textContent = 'Terminado'; $('mark').hidden = true;
}

export function init() {
  setInterval(tick, 500);
  $('hold').onclick = () => {
    S.run.paused = !S.run.paused; tick();
    if (S.run.paused && cp && S.live.kmh !== 0) halt(2);         // pausar detiene también la banda; para seguir hay que arrancarla
  };
  $('auto').onclick = () => { const k = work.desk ? 'autod' : 'auto'; me[k] = !me[k]; if (S.run) S.run.done = -1; keep(); drawPage(); tick(); };
  $('skip').onclick = () => { let a = 0; for (const x of S.run.work.t) { a += x[0] * 60; if (a > S.run.el) break; } S.run.el = a; tick(); };
  $('end').onclick = finishRun;
  document.querySelectorAll('[data-r]').forEach(b => { b.onclick = () => {
    const r = b.dataset.r;
    if (r !== 'x') {
      if (half() && !S.run.work.real) me.off = clamp(me.off + Number(r), [-3, 2]);
      me.log = [...me.log, { d: Date.now(), a: S.run.start, n: S.run.work.n, s: Math.round(S.run.sec), km: Math.round(S.run.km * 1000) / 1000, up: Math.round(S.run.up), steps: Math.round(S.run.steps), k: Math.round(S.run.kcal), r: Number(r), id: S.run.work.id, desk: !!S.run.work.desk, ok: half(), hard: !S.run.work.desk && half() && tough(S.run.work.t) >= 65, m: !!S.run.real, by: me.dev, p: S.run.p }];
      mark('log', me.log.at(-1).d); if (S.run.loose) mark('days', `${me.dev}/${dayKey()}`);
      if (restDay()) me.i++;
      else if (swaps() || half() && !S.run.custom && !S.run.work.desk && !S.run.work.route && S.run.i === me.i) { me.i++; if (me.i >= 20) { me.i = 0; me.seed++; me.off = clamp(me.off + 1, [-3, 2]); } }
    } else if (S.run.loose) addDay(S.run.loose, -1);
    S.run = null; keep(); S.custom = null; S.routeOpen = false; S.view = me.i; S.page = 'train'; drawPage(); scrollTo(0, 0);
    sync();
  }; });
}
