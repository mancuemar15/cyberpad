// Apunta al día y a la sesión lo que marcan los contadores de la cinta.
import type { Live } from '../../domain/ftms.ts';
import { count } from '../../domain/days.ts';
import { addDay, keep, patch, sinceSaved } from '../storage/save.ts';
import { me } from '../storage/state.ts';
import { runs } from '../workout/state.ts';

let hold = 0, counted = false;
// Al conectar se espera a saber hasta dónde contó el otro aparato, como mucho 6 segundos.
export function waitFor(other: Promise<unknown> | null) {
  counted = false; if (!other) return;
  hold = Date.now() + 6000; void other.finally(() => { hold = 0; });
}
export const isCounting = () => counted;

export function ledger(live: Live) {
  if (Date.now() < hold) return;
  counted = true;
  const { belt: before, kg } = me(), { run } = runs.getState(), { mark, day } = count(before, live, Date.now(), kg, run?.vest);
  if (run && !run.over) {
    if (run.loose) addDay(run.loose, -1);                  // lo que se apuntó como previsto lo sustituye lo que cuenta la cinta
    runs.setState({ run: { ...run, loose: null, steps: run.steps + day.steps, counts: run.counts || mark.n > 0 } });
  }
  addDay(day); patch({ belt: mark });
  if (sinceSaved() > 4000) keep();
}
