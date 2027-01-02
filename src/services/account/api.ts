// Llamadas a Supabase. La clave «publishable» es pública: protegen las reglas de cada tabla (docs/adr/0002).
import { isObj, isText } from '../../domain/saved.ts';

const DB = { url: 'https://sazqxdzgppcmirkrqpjw.supabase.co', key: 'sb_publishable_WhTuvsG9OsVDswvzT5n86Q_P3c7KsG0' };
export interface Answer { status: number; o: Record<string, unknown> | null; all: readonly unknown[] }   // all: si la respuesta es una lista
// hard: no se arregla solo, hay que avisar.
export class Failure extends Error { readonly hard: boolean; constructor(text: string, hard = false) { super(text); this.hard = hard; } }

export async function ask(path: string, body: unknown, token?: string, method: 'GET' | 'POST' | 'DELETE' = 'POST'): Promise<Answer> {
  const stop = new AbortController(), t = setTimeout(() => { stop.abort(); }, 20000);
  try {
    const r = await fetch(DB.url + path, { method, cache: 'no-store', signal: stop.signal, headers: { apikey: DB.key, 'Content-Type': 'application/json', ...token && { Authorization: `Bearer ${token}` } }, ...body !== undefined && { body: JSON.stringify(body) } }), text = await r.text();
    let o: unknown = null; try { o = JSON.parse(text); } catch { /* respuesta vacía */ }
    return { status: r.status, o: isObj(o) ? o : null, all: Array.isArray(o) ? o : [] };
  } catch { throw new Failure('Sin conexión con la base de datos. Se intentará otra vez más tarde.'); }
  finally { clearTimeout(t); }
}

export function refused({ status, o }: Answer) {
  if (status === 404) return new Failure('Falta preparar la base de datos: hay que ejecutar en ella el archivo de supabase/migrations.', true);
  if (status === 429 || status >= 500 || status < 400) return new Failure(`La base de datos no responde (${status}). Si llevas tiempo sin usarla puede estar en pausa: se reactiva en supabase.com.`);
  return new Failure(`La base de datos no acepta los datos (${status}${isText(o?.message) ? `, ${o.message}` : ''}).`, true);
}
