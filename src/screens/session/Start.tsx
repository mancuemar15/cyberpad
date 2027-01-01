// Empezar una sesión, con o sin chaleco lastrado. Lo comparten Hoy, Rutas y Trabajar; el selector de kilos, también la fuerza en casa.
import type { Offer, VestAdvice } from '../../domain/coach.ts';
import { VEST } from '../../domain/coach.ts';
import { easeSlope, wear } from '../../services/workout/session.ts';
import { Button, Fold, Segmented, Stack, Text } from '../../ui/index.ts';
import { useVest } from '../hooks.ts';

const KILOS = VEST.map(id => ({ id, label: id ? String(id) : 'Sin' })), ASK = '¿Ajustar la cuesta al chaleco?';
export const VestPicker = ({ value, onChange }: { value: number; onChange: (kg: number) => void }) => <Segmented label="Chaleco, en kg" options={KILOS} value={value} onChange={onChange} />;
export const VestNote = ({ children }: { children: string }) => <Text soft small id="chaleco">{children}</Text>;

// Qué se sabe del chaleco en una sesión del plan. tip: si conviene. offer: la pregunta de la cuesta, y eased, lo que vale ahora. told: cuánto costará.
export interface VestPlan { tip: VestAdvice; offer: Offer | null; eased: boolean; told: string }
// El chaleco va plegado: no se lleva siempre. Sin plan, la cuesta la eliges tú o es la del camino, y solo cuenta.
export function Start({ label = 'Empezar', plan, onPress }: { label?: string; plan?: VestPlan | null; onPress: () => void }) {
  const vest = useVest(), offer = plan?.offer;
  return <Stack gap="s">
    <Button kind="main" id="empezar" onPress={onPress}>{label}</Button>
    <Fold title={vest ? `Chaleco: ${vest} kg` : plan ? `¿Chaleco? ${plan.tip.kg ? `Sí, ${plan.tip.kg} kg` : 'No hace falta'}` : 'Chaleco'} id="chaleco-al-caminar">
      <VestPicker value={vest} onChange={wear} />
      <Stack gap="s">
        {offer && <><Text><b>{ASK}</b></Text><Segmented label={ASK} options={[{ id: 'yes', label: `Sí, al ${offer.to}\u00a0%` }, { id: 'no', label: `No, al ${offer.from}\u00a0%` }]} value={plan.eased ? 'yes' : 'no'} onChange={x => { easeSlope(x === 'yes'); }} /></>}
        <VestNote>{plan?.told ?? 'En kg. Cuenta en el esfuerzo y las calorías.'}</VestNote>
      </Stack>
    </Fold>
  </Stack>;
}
