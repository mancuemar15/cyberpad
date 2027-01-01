// Panel del simulador: provoca lo que con la cinta de verdad es difícil o peligroso.
import { sample } from './datos.js';

const q = new URLSearchParams(location.search), KEY = 'cyberpad.plan';
if (q.has('datos') && !localStorage.getItem('sim.datos')) { localStorage.setItem('sim.datos', '1'); localStorage.setItem(KEY, JSON.stringify(sample())); location.reload(); }
Object.assign(window.belt, { auto: true });

if (q.get('panel') !== '0') {
  const b = window.belt, box = document.createElement('details'), out = document.createElement('pre'), add = (text, f) => { const e = document.createElement('button'); e.textContent = text; e.onclick = () => { f(); show(); }; box.append(e); };
  box.style.cssText = 'position:fixed;z-index:99;top:8px;right:8px;max-width:300px;padding:8px;border-radius:8px;background:#222;color:#fff;font:13px/1.5 monospace';
  box.append(Object.assign(document.createElement('summary'), { textContent: 'Simulador' }));
  const show = () => { out.textContent = `${b.kmh} km/h, ${b.inc} %${b.deaf ? '\nno obedece' : ''}${b.auto ? '' : '\nsin datos'}${b.far ? '\nfuera de alcance' : ''}\n${b.orders.slice(-5).map(x => x.hex).join('\n')}`; };
  add('Mando: 3 km/h', () => { b.goal = 3; }); add('Mando: parar', () => { b.goal = 0; }); add('Cortar Bluetooth', () => { b.cut(); }); add('Alejar o acercar', () => { b.far = !b.far; if (b.far) b.cut(); });
  add('Obedecer o no', () => { b.deaf = !b.deaf; }); add('Congelar datos', () => { b.auto = !b.auto; }); add('Borrar todo', () => { localStorage.clear(); location.reload(); });
  for (const e of box.querySelectorAll('button')) e.style.cssText = 'display:block;width:100%;min-height:44px;margin-top:4px;background:#444;color:#fff;border:0;border-radius:6px;font:inherit';
  box.append(out); document.body.append(box); setInterval(show, 500);
}
