// Empezar una sesión, con o sin chaleco lastrado. Lo comparten Hoy, Rutas y Trabajar; el selector de kilos, también la fuerza en casa.
import type { VestAdvice } from '../../domain/coach.ts';
import { VEST } from '../../domain/coach.ts';
import { wear } from '../../services/workout/session.ts';
import { Button, Fold, Segmented, Stack, Text } from '../../ui/index.ts';
import { useVest } from '../hooks.ts';

const KILOS = VEST.map(id => ({ id, label: id ? String(id) : 'Sin' }));
// Los kilos y, debajo, una línea que los explica.
export function VestPicker({ value, onChange, children }: { value: number; onChange: (kg: number) => void; children: string }) {
  return <Stack gap="s"><Segmented label="Chaleco, en kg" options={KILOS} value={value} onChange={onChange} /><Text soft small id="chaleco">{children}</Text></Stack>;
}

// El chaleco va plegado: no se lleva siempre. tip: si hoy conviene. told: qué cambia al ponérselo.
export function Start({ label = 'Empezar', tip, told = 'En kg. Cuenta en el esfuerzo y las calorías.', onPress }: { label?: string; tip?: VestAdvice | null; told?: string; onPress: () => void }) {
  const vest = useVest();
  return <Stack gap="s">
    <Button kind="main" id="empezar" onPress={onPress}>{label}</Button>
    <Fold title={vest ? `Chaleco: ${vest} kg` : tip ? `¿Chaleco? ${tip.kg ? `Sí, ${tip.kg} kg` : 'No hace falta'}` : 'Chaleco'} id="chaleco-al-caminar"><VestPicker value={vest} onChange={wear}>{told}</VestPicker></Fold>
  </Stack>;
}
