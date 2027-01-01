import { useState } from 'react';
import { useStore } from 'zustand';
import { accounts } from '../../services/account/state.ts';
import { enter, leave, sync } from '../../services/account/sync.ts';
import { storage } from '../../services/storage/state.ts';
import { Button, Field, Inline, Result, Row, Rows, Section, Stack } from '../../ui/index.ts';
import { useMe } from '../hooks.ts';

const ago = (ms: number) => { const m = Math.floor(ms / 6e4); return m < 1 ? 'hace un momento' : m < 60 ? `hace ${m} min` : ''; };
function Enter({ busy }: { busy: boolean }) {
  const [email, setEmail] = useState(''), [password, setPassword] = useState('');
  return <form data-testid="entrar" onSubmit={e => { e.preventDefault(); void enter(email.trim(), password).then(() => { if (accounts.getState().account) setPassword(''); }); }}><Stack>
    <Field id="correo" label="Correo" type="email" complete="username" value={email} onChange={setEmail} required />
    <Field id="clave" label="Contraseña" type="password" complete="current-password" value={password} onChange={setPassword} required />
    <Button kind="main" submit busy={busy} id="entrar-ya">Entrar</Button>
  </Stack></form>;
}

export function AccountBox() {
  const { account, doing, message, syncedAt, now } = useStore(accounts), left = useStore(storage, s => s.pending.log.size), { names, dev } = useMe(me => ({ names: me.names, dev: me.dev }));
  const when = ago(now - syncedAt) || `a las ${new Date(syncedAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
  const state = left ? `${left === 1 ? 'Queda 1 sesión' : `Quedan ${left} sesiones`} por subir.` : syncedAt ? `Guardado en la base de datos ${when}.` : '', devices = Object.entries(names).map(([id, n]) => id === dev ? `${n} (este)` : n).join(', ');
  return <Section title="Tu cuenta" {...!account && { hint: 'Entra para guardar todo en tu base de datos y tenerlo en cualquier aparato.' }}>
    {account ? <><Rows><Row id="cuenta" title={account.email} hint={<>{state} <span data-testid="aparatos">Aparatos: {devices}.</span></>} /></Rows><Inline><Button id="guardar-ya" busy={doing === 'saving'} onPress={() => void sync()}>Guardar ahora</Button><Button kind="quiet" id="salir" onPress={() => void leave()}>Salir</Button></Inline></> : <Enter busy={doing !== null} />}
    <Result id="nube">{message}</Result>
  </Section>;
}
