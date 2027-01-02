// Entrar sin contraseña, con una clave de acceso. La guarda el teléfono y se abre con la cara; en otro aparato, el navegador enseña un QR para leerlo
// con él. Aquí solo se pregunta a Supabase y se traduce entre su texto y los bytes del navegador. Por qué así: docs/adr/0018.
import { isObj, isText } from '../../domain/saved.ts';
import type { Answer } from './api.ts';
import { ask, Failure, refused } from './api.ts';

export interface Key { id: string; name: string; made: Date }
export const canUseKeys = () => typeof PublicKeyCredential !== 'undefined';

const PATH = '/auth/v1/passkeys';
const bytes = (x: unknown) => Uint8Array.from(atob(String(x).replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0));
const base64 = (x: ArrayBuffer) => btoa(Array.from(new Uint8Array(x), n => String.fromCharCode(n)).join('')).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
const named = (list: unknown) => (Array.isArray(list) ? list : []).filter(isObj).map((x): PublicKeyCredentialDescriptor => ({ type: 'public-key', id: bytes(x.id) }));
// En el ordenador, que salga el QR sin pasar por un menú. Es una preferencia: el navegador que no la conoce la ignora.
const hints = () => navigator.maxTouchPoints > 1 ? {} : { hints: ['hybrid'] };

// Lo que puede responder Supabase o el navegador, dicho para quien lo lee.
const SAID: Record<string, string> = {
  passkey_disabled: 'Falta activar las claves de acceso en Supabase.',
  webauthn_challenge_expired: 'Ha pasado demasiado tiempo. Prueba otra vez.',
  webauthn_credential_not_found: 'Esa clave de acceso ya no vale. Entra con tu contraseña.',
  NotAllowedError: 'No se ha leído ninguna clave de acceso. Prueba otra vez o entra con tu contraseña.',
  InvalidStateError: 'Ya tienes una clave de acceso en este aparato.',
};
async function call(path: string, body: unknown, token?: string, method?: 'GET' | 'DELETE'): Promise<Answer> {
  const r = await ask(PATH + path, body, token, method), known = isText(r.o?.error_code) ? SAID[r.o.error_code] : undefined;
  if (known) throw new Failure(known); if (r.status !== 200 && r.status !== 204) throw refused(r); return r;
}
// Pide un reto, lo firma el aparato y se devuelve firmado. La clave privada nunca sale del teléfono.
async function signed(step: string, sign: (o: Record<string, unknown>) => Promise<Credential | null>, pack: (x: PublicKeyCredential) => Record<string, string>, token?: string) {
  const { o } = await call(`/${step}/options`, {}, token), options = isObj(o?.options) ? o.options : {}; let x: Credential | null;
  try { x = await sign(options); } catch (e) { throw new Failure(SAID[e instanceof Error ? e.name : ''] ?? SAID.NotAllowedError ?? ''); }
  const key = x as PublicKeyCredential; return call(`/${step}/verify`, { challenge_id: o?.challenge_id, credential: { id: key.id, rawId: key.id, type: 'public-key', clientExtensionResults: {}, response: { clientDataJSON: base64(key.response.clientDataJSON), ...pack(key) } } }, token);
}

export const readKey = () => signed('authentication', o => navigator.credentials.get({ publicKey: { ...o, ...hints(), challenge: bytes(o.challenge), allowCredentials: named(o.allowCredentials) } }), x => {
  const r = x.response as AuthenticatorAssertionResponse; return { authenticatorData: base64(r.authenticatorData), signature: base64(r.signature), ...r.userHandle && { userHandle: base64(r.userHandle) } };
});
export const makeKey = (token: string) => signed('registration', o => navigator.credentials.create({ publicKey: { ...o as unknown as PublicKeyCredentialCreationOptions, ...hints(), challenge: bytes(o.challenge), user: { ...o.user as PublicKeyCredentialUserEntity, id: bytes((o.user as Record<string, unknown>).id) }, excludeCredentials: named(o.excludeCredentials) } }),
  x => ({ attestationObject: base64((x.response as AuthenticatorAttestationResponse).attestationObject) }), token);

export async function listKeys(token: string): Promise<Key[]> {
  const { all } = await call('', undefined, token, 'GET'); return all.filter(isObj).map(x => ({ id: String(x.id), name: isText(x.friendly_name) && x.friendly_name ? x.friendly_name : 'Clave de acceso', made: new Date(String(x.created_at)) }));
}
export const dropKey = (id: string, token: string) => call(`/${id}`, undefined, token, 'DELETE');
