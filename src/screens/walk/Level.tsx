// Subir o bajar de nivel lo que queda de sesión. La app calcula la cuesta de cada tramo.
import { LEVELS, levelOf, sayLevel } from '../../domain/level.ts';
import { where } from '../../domain/moment.ts';
import { setLevel } from '../../services/workout/session.ts';
import type { Run } from '../../services/workout/state.ts';
import { Stepper, Text } from '../../ui/index.ts';
import { useLoad } from '../hooks.ts';

// Trabajando no se ofrece, y en una sesión toda suave no hay nada que subir.
export const hasLevels = (run: Run) => !run.work.desk && levelOf(run.plan ?? run.work.t) !== null;
export function Level({ run }: { run: Run }) {
  const load = useLoad(run.vest), plan = run.plan ?? run.work.t, { index } = where(plan, run.el), planned = levelOf(plan, load) ?? 0, now = run.level ?? planned, left = plan.slice(index), some = levelOf(left, load) !== null;
  return <><Stepper words label="nivel" value={LEVELS[now] ?? ''} unit={now === planned ? 'previsto' : `previsto, ${(LEVELS[planned] ?? '').toLowerCase()}`} onStep={by => { setLevel(now + by); }} canDown={some && now > 0} canUp={some && now < LEVELS.length - 1} /><Text small id="nivel">{sayLevel(left, run.work.t.slice(index), load)}</Text></>;
}
