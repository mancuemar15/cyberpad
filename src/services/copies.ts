// Sacar los datos: copia completa, hoja de cálculo y pegar lo copiado.
import { table } from '../domain/csv.ts';
import { dayKey } from '../domain/format.ts';
import { isObj, pack } from '../domain/saved.ts';
import type { Workout } from '../domain/workout.ts';
import { parse } from '../domain/workout.ts';
import { join } from './account/sync.ts';
import { me, storage } from './storage/state.ts';

// true si se ha copiado. Si no, hay que enseñar el texto para copiarlo a mano.
export async function copy(text: string) { try { await navigator.clipboard.writeText(text); return true; } catch { return false; } }
export const backup = () => pack(me()), damaged = () => storage.getState().broken ?? '';

// Un código pegado puede ser un entreno o una copia de los datos.
export function paste(text: string): { workout?: Workout; message: string } {
  let o: unknown = null; try { o = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { /* lo explica parse() */ }
  if (isObj(o) && o.cyberpad === 1) {
    if (!isObj(o.by) && !isObj(o.days)) return { message: 'A esa copia le faltan datos. Cópiala entera, de la primera { a la última }.' };
    join(o); return { message: 'Copia recuperada y sumada a lo que ya tenías.' };
  }
  try { return { workout: parse(text), message: '' }; } catch (e) { return { message: e instanceof Error ? e.message : '' }; }
}

// Los navegadores de iPhone con Bluetooth no siempre dejan descargar: compartir o copiar.
export async function exportSessions(): Promise<string> {
  const text = table(me().log), name = `cyberpad-sesiones-${dayKey()}.csv`;
  if (/iPhone|iPad/.test(navigator.userAgent)) {
    const file = new File([text], name, { type: 'text/csv' });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return ''; } catch (e) { if (e instanceof Error && e.name === 'AbortError') return ''; } }
    return await copy(text.slice(1)) ? 'Copiadas: pégalas en Notas o en un correo.' : 'Este navegador no deja descargarlas. Pruébalo en el ordenador.';
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/csv' })), download: name }); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); }, 1e4);
  return '';
}
