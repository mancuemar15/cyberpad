// Pegar un entreno o una copia, y copiar los datos.
import { merge, pack, soon } from './account.js';
import { $ } from './base.js';
import { markAll } from './days.js';
import { parse } from './plan.js';
import { drawPage, refresh } from './screen.js';
import { S } from './state.js';
import { BROKEN, clean, isObj, keep, me } from './store.js';

export function init() {
  $('load').onclick = () => {
    const text = $('code').value; let o = null;
    try { o = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch {}
    if (o?.cyberpad === 1) {
      if (!isObj(o.by) && !isObj(o.days)) { $('codemsg').textContent = 'A esa copia le faltan datos. Cópiala entera, de la primera { a la última }.'; return; }
      merge(clean(o, me.dev)); markAll();
      keep(); refresh(); soon(0); $('code').value = ''; $('codemsg').textContent = 'Copia recuperada y sumada a lo que ya tenías.'; return;
    }
    try { S.custom = parse(text); $('code').value = ''; $('codemsg').textContent = ''; S.page = 'train'; drawPage(); scrollTo(0, 0); }
    catch (e) { $('codemsg').textContent = e.message; }
  };
  $('backup').onclick = async () => {
    const text = pack();
    try { await navigator.clipboard.writeText(text); $('backup').textContent = 'Copiados: pégalos en Notas'; }
    catch { $('code').value = text; $('code').select(); $('backup').textContent = 'Cópialos del cuadro de arriba'; }
    setTimeout(() => { $('backup').textContent = 'Copiar mis datos'; }, 4000);
  };
  try { const x = localStorage.getItem(BROKEN); $('broken').hidden = !x; $('broken').onclick = async () => { try { await navigator.clipboard.writeText(x); $('broken').textContent = 'Copiados'; } catch { $('code').value = x; $('code').select(); } }; } catch {}
}
