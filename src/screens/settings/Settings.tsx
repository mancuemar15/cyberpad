import { useState } from 'react';
import { useStore } from 'zustand';
import { dec } from '../../domain/format.ts';
import { isKg } from '../../domain/saved.ts';
import { toggleDemo } from '../../services/belt/demo.ts';
import { backup, copy, damaged, paste } from '../../services/copies.ts';
import { install, installs } from '../../services/install.ts';
import { go } from '../../services/nav/state.ts';
import { change } from '../../services/storage/save.ts';
import { storage } from '../../services/storage/state.ts';
import { Button, Code, Field, Fold, Icon, Inline, Page, Result, Row, Rows, Section, Sides, Stack, Switch, Text } from '../../ui/index.ts';
import { ConnectButton, useStatus } from '../belt/belt.tsx';
import { useBelt, useFlash, useMe } from '../hooks.ts';
import { AccountBox } from './Account.tsx';

function Weight() {
  const kg = useMe(me => me.kg), [draft, write] = useState<string | null>(null);
  const done = () => { const x = Number(draft?.replace(',', '.')); if (draft !== null && (isKg(x) || !draft.trim())) change({ kg: draft.trim() ? x : 0 }); write(null); };
  return <Row title="Peso" hint="Para estimar las calorías"><Field id="peso" label="Peso en kilos" hideLabel numeric value={draft ?? (kg ? dec(kg, kg % 1 ? 1 : 0) : '')} onChange={write} onDone={done} />kg</Row>;
}

function Paste() {
  const [text, write] = useState(''), [told, tell] = useState(''), broken = useStore(storage, s => !!s.broken), [copied, flash] = useFlash();
  const load = () => { const { workout, message } = paste(text); tell(message); if (workout) go('train', { custom: workout }); else if (message.includes('recuperada')) write(''); };
  const out = async (x: string) => { if (await copy(x)) flash('Copiados: pégalos en Notas'); else { write(x); tell('Cópialos del cuadro.'); } };
  return <Section title="Entrenos y datos">
    <Fold title="Pegar un entreno o una copia" id="pegar"><Text soft>Pídele a Claude un entreno para esta web y pega aquí el código. También sirve para recuperar una copia: se suma a lo que ya tengas.</Text><Field id="codigo" label="Código del entreno o copia de tus datos" hideLabel code value={text} onChange={write} /><Inline><Button id="cargar" onPress={load}>Cargar</Button></Inline><Result id="cargado">{told}</Result></Fold>
    <Inline><Button id="copiar" onPress={() => void out(backup())}>{copied || 'Copiar mis datos'}</Button>{broken && <Button kind="quiet" id="danados" onPress={() => void out(damaged())}>Copiar los datos dañados</Button>}</Inline>
  </Section>;
}

function Belt() {
  const { card, demo } = useBelt(s => ({ card: s.card, demo: s.demo })), [copied, flash] = useFlash(2000), text = Object.entries(card).map(([k, x]) => `${k}: ${x}`).join('\n');
  const edge = navigator.userAgent.includes('Edg/'), forgets = navigator.bluetooth && !('getDevices' in navigator.bluetooth) && !/iPhone|iPad|Android/.test(navigator.userAgent);
  return <Section title="Cinta">
    <div><Fold title="Ficha y últimas órdenes" id="ficha"><Text soft>Se rellena al conectar. No incluye el número de serie.</Text><Code>{text || 'Aún sin datos.'}</Code>
      {forgets && <Text soft small>{edge ? 'Edge' : 'Chrome'} olvida la cinta al recargar la página. Para que se reconecte sola, abre {edge ? 'edge' : 'chrome'}://flags/#enable-web-bluetooth-new-permissions-backend, elige Enabled y reinicia el navegador.</Text>}
      <Inline>{text && <Button onPress={() => void copy(text).then(ok => { flash(ok ? 'Copiada' : 'Selecciónala y cópiala'); })}>{copied || 'Copiar ficha'}</Button>}<Button onPress={() => { toggleDemo(); scrollTo(0, 0); }}>{demo ? 'Salir de la demo' : 'Ver demo'}</Button></Inline></Fold>
    <Fold title="Seguridad"><Text>Esta web mueve la cinta. Ten siempre el mando a mano: si se corta el Bluetooth, la banda sigue en marcha y desde aquí no se puede parar.</Text><Text>Antes de cada prueba nueva, hazla sin nadie encima. No arranques la cinta con niños o mascotas cerca.</Text><Text>Baja el ritmo o para si te mareas, te duele el pecho o te falta el aire más de lo normal, y consúltalo con un médico.</Text></Fold></div>
  </Section>;
}

function Install() {
  const { text, offer } = useStore(installs); if (!text) return null;
  return <Section title="Instalar" hint={text} id="instalar">{offer && <Inline><Button id="instalar-ya" onPress={() => void install()}>Instalar CyberPad</Button></Inline>}</Section>;
}

export function Settings() {
  const { snd, bip } = useMe(me => ({ snd: me.snd, bip: me.bip })), status = useStatus();
  return <Page title="Ajustes" status={status} action={<ConnectButton />}>
    <Sides main={<Stack gap="l">
      <AccountBox />
      <Section title="Tú"><Rows><Weight /></Rows></Section>
      <Section title="Avisos antes de un cambio"><Rows><Row title="En pantalla" hint="Siempre, 10 segundos antes"><Icon name="done" /></Row><Switch id="voz" label="Voz al entrenar" on={snd} onChange={x => { change({ snd: x }); }} /><Switch id="pitido" label="Pitido al trabajar" on={bip} onChange={x => { change({ bip: x }); }} /></Rows></Section>
    </Stack>} side={<Stack gap="l">
      <Belt /><Paste /><Install />
      <Text soft small><a href="https://github.com/mancuemar15/cyberpad">Para qué sirve y cómo está hecha</a></Text>
    </Stack>} />
  </Page>;
}
