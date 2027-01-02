import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import { date } from '../../domain/format.ts';
import { accounts } from '../../services/account/state.ts';
import type { Key } from '../../services/account/passkey.ts';
import { canUseKeys } from '../../services/account/passkey.ts';
import { createKey, enter, enterWithKey, leave, loadKeys, removeKey, sync } from '../../services/account/sync.ts';
import { storage } from '../../services/storage/state.ts';
import { Button, Field, Inline, Result, Row, Rows, Section, Stack, Text } from '../../ui/index.ts';
import { useFlash, useMe } from '../hooks.ts';

const ago = (ms: number) => { const m = Math.floor(ms / 6e4); return m < 1 ? 'hace un momento' : m < 60 ? `hace ${m} min` : ''; };
function Enter({ busy }: { busy: boolean }) {
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  return <form data-testid="entrar" onSubmit={e => { e.preventDefault(); void enter(email.trim(), password).then(() => { if (accounts.getState().account) setPassword(''); }); }}><Stack>
    <Field id="correo" label="Correo" type="email" complete="username" value={email} onChange={setEmail} required />
    <Field id="clave" label="Contraseña" type="password" complete="current-password" value={password} onChange={setPassword} required />
    <Button kind="main" submit busy={busy} id="entrar-ya">Entrar</Button>
    {canUseKeys() && <Stack gap="s"><Inline><Button id="entrar-sin-clave" busy={busy} onPress={() => void enterWithKey()}>Entrar sin contraseña</Button></Inline><Text soft small>En el iPhone, con Face ID. En otro aparato sale un QR: léelo con el iPhone.</Text></Stack>}
  </Stack></form>;
}

// La clave de acceso que permite entrar sin contraseña. Quitarla pide dos toques.
function OneKey({ of: { id, name, made }, busy }: { of: Key; busy: boolean }) {
  const [sure, ask] = useFlash();
  return <Row title={name} hint={`Creada el ${date(made, { day: 'numeric', month: 'long' })}`}><Button kind="quiet" id="quitar-clave" busy={busy} onPress={() => { if (!sure) { ask('sí'); return; } void removeKey(id); }}>{sure ? 'Toca otra vez' : 'Quitar'}</Button></Row>;
}
function Keys({ busy }: { busy: boolean }) {
  const keys = useStore(accounts, s => s.keys);
  useEffect(() => { void loadKeys(); }, []);
  if (!keys) return null;
  return <Section title="Entrar sin contraseña">{keys.length ? <Rows id="claves">{keys.map(x => <OneKey key={x.id} of={x} busy={busy} />)}</Rows>
    : canUseKeys() && <Stack gap="s"><Text soft small>Crea una clave de acceso en tu iPhone. Entrarás con Face ID y, en otro aparato, leyendo un QR.</Text><Inline><Button id="crear-clave" busy={busy} onPress={() => void createKey()}>Crear clave de acceso</Button></Inline></Stack>}</Section>;
}

export function AccountBox() {
  const { account, doing, message, syncedAt, now } = useStore(accounts), left = useStore(storage, s => s.pending.log.size), { names, dev } = useMe(me => ({ names: me.names, dev: me.dev }));
  const when = ago(now - syncedAt) || `a las ${new Date(syncedAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
  const state = left ? `${left === 1 ? 'Queda 1 sesión' : `Quedan ${left} sesiones`} por subir.` : syncedAt ? `Guardado en la base de datos ${when}.` : '', devices = Object.entries(names).map(([id, n]) => id === dev ? `${n} (este)` : n).join(', ');
  return <Section title="Tu cuenta" {...!account && { hint: 'Entra para guardar todo en tu base de datos y tenerlo en cualquier aparato.' }}>
    {account ? <Stack><Stack gap="s"><Rows><Row id="cuenta" title={account.email} hint={<>{state} <span data-testid="aparatos">Aparatos: {devices}.</span></>} /></Rows><Inline><Button id="guardar-ya" busy={doing === 'saving'} onPress={() => void sync()}>Guardar ahora</Button><Button kind="quiet" id="salir" onPress={() => void leave()}>Salir</Button></Inline></Stack><Keys busy={doing !== null} /></Stack> : <Enter busy={doing !== null} />}
    <Result id="nube">{message}</Result>
  </Section>;
}
