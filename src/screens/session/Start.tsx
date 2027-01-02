// Empezar una sesión y, debajo, lo que se puede ajustar antes: más tiempo y chaleco lastrado. Lo comparten Hoy, Rutas y Trabajar; el selector de
// kilos, también la fuerza en casa.
import type { ReactNode } from 'react';
import type { MoreAdvice, Offer, VestAdvice } from '../../domain/coach.ts';
import { sayFit, VEST } from '../../domain/coach.ts';
import { MORE, SHORT, SHORTEST } from '../../domain/plan.ts';
import { easeSlope, lengthen, wear } from '../../services/workout/session.ts';
import { Button, Fold, Segmented, Stack, Text } from '../../ui/index.ts';
import { useMore, useVest } from '../hooks.ts';

const KILOS = VEST.map(id => ({ id, label: id ? String(id) : 'Sin' })), ASK = '¿Ajustar la cuesta al chaleco?';
export const VestPicker = ({ value, onChange }: { value: number; onChange: (kg: number) => void }) => <Segmented label="Chaleco, en kg" options={KILOS} value={value} onChange={onChange} />;
export const Note = ({ id = 'chaleco', children }: { id?: string; children: string }) => <Text soft small id={id}>{children}</Text>;
const Ask = ({ title, children }: { title: string; children: ReactNode }) => <Stack gap="s"><Text><b>{title}</b></Text>{children}</Stack>;

// Lo que se sabe de una sesión del plan para ajustarla. time: si conviene alargarla, los minutos previstos y cómo son los de más.
// vest: si conviene el chaleco; offer, la pregunta de la cuesta; eased, lo que vale ahora; told, cuánto costará.
export interface Fit { time: { tip: MoreAdvice; base: number; told: string }; vest: { tip: VestAdvice; offer: Offer | null; eased: boolean; told: string } }
function Adjust({ time, vest }: Fit) {
  const kg = useVest(), more = useMore(), { offer } = vest, long = more < 0 ? SHORTEST : time.base + more;
  return <Fold title={sayFit(time.tip, vest.tip, long, more, kg)} id="ajustar-sesion">
    <Ask title={more ? `Duración: ${long} min` : `¿Más tiempo? ${time.tip.min ? `Sí, ${time.tip.min} min` : 'No hace falta'}`}><Segmented label="Minutos" options={[{ id: SHORT, label: String(SHORTEST) }, ...MORE.map(id => ({ id, label: String(time.base + id) }))]} value={more} onChange={lengthen} /><Note id="mas-tiempo">{time.told}</Note></Ask>
    <Ask title={kg ? `Chaleco: ${kg} kg` : `¿Chaleco? ${vest.tip.kg ? `Sí, ${vest.tip.kg} kg` : 'No hace falta'}`}><VestPicker value={kg} onChange={wear} />{!offer && <Note>{vest.told}</Note>}</Ask>
    {offer && <Ask title={ASK}><Segmented label={ASK} options={[{ id: 'yes', label: `Sí, al ${offer.to}\u00a0%` }, { id: 'no', label: `No, al ${offer.from}\u00a0%` }]} value={vest.eased ? 'yes' : 'no'} onChange={x => { easeSlope(x === 'yes'); }} /><Note>{vest.told}</Note></Ask>}
  </Fold>;
}
// Fuera del plan, la cuesta y el tiempo los eliges tú o son los del camino, y el chaleco solo cuenta.
function JustVest() {
  const kg = useVest();
  return <Fold title={kg ? `Chaleco de ${kg} kg` : 'Chaleco'} id="ajustar-sesion"><Stack gap="s"><VestPicker value={kg} onChange={wear} /><Note>En kg. Cuenta en el esfuerzo y las calorías.</Note></Stack></Fold>;
}
// Lo ajustable va plegado: casi siempre se hace lo previsto.
export function Start({ label = 'Empezar', fit, onPress }: { label?: string; fit?: Fit | null; onPress: () => void }) {
  return <Stack gap="s"><Button kind="main" id="empezar" onPress={onPress}>{label}</Button>{fit ? <Adjust {...fit} /> : <JustVest />}</Stack>;
}
