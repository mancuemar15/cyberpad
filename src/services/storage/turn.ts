// Una sola pestaña a la vez: dos se pisarían los datos y la cinta. La segunda espera y, al cerrarse la primera, se carga con lo último.
import { runs } from '../workout/state.ts';
import { KEY, lastRaw } from './save.ts';
import { storage } from './state.ts';

const HERE = 'cyberpad.aqui';                              // se ha pulsado «Usarla aquí»
export const claim = (onLost: () => void) => new Promise<void>(ok => {
  let late = 0;
  const go = () => { clearTimeout(late); storage.setState({ mine: true }); ok(); }, shut = (turn: 'busy' | 'taken') => { runs.setState({ run: null }); storage.setState({ turn }); };
  if (!navigator.locks) { go(); return; }
  let force = false; try { force = !!sessionStorage.getItem(HERE); sessionStorage.removeItem(HERE); } catch { /* sin almacén de sesión */ }
  late = window.setTimeout(() => { if (force) go(); else shut('busy'); }, 1500);
  const lost = () => {                                     // sin permiso para usar el turno, se sigue sin él; si lo ha pedido otra pestaña, se cede
    if (!storage.getState().mine) { go(); return; }
    storage.setState({ mine: false }); onLost(); shut('taken');
  };
  navigator.locks.request('cyberpad', force ? { steal: true } : {}, () => {
    if (!storage.getState().mine) { if (storage.getState().turn !== 'free' || localStorage.getItem(KEY) !== lastRaw()) location.reload(); else go(); }
    return new Promise(() => {});                          // el turno se suelta al cerrar la página
  }).catch(lost);
});
export function useHere() { try { sessionStorage.setItem(HERE, '1'); } catch { /* se recarga igual */ } location.reload(); }
