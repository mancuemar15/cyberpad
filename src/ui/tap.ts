// Solo cuenta el toque corto y quieto. Apoyar el dedo un rato o moverlo no pulsa nada al levantarlo: docs/adr/0016.
// Vale para todo lo que se pulsa, sin que cada componente tenga que saberlo. El ratón, el teclado y el lector de pantalla no cambian.
export const TAP = { hold: 500, slip: 16 } as const;       // ms apoyado y px de movimiento a partir de los que ya no es un toque
export const MISSED = 'tapmissed';                         // evento que recibe lo que se estaba tocando si el toque no cuenta
const AFTER = 400;                                         // ms que puede tardar en llegar el clic después de levantar el dedo

// Los campos de texto y lo que se arrastra (data-drag) se las arreglan solos.
const isFree = (e: Element) => !!e.closest('input:not([type=checkbox], [type=radio]), textarea, [data-drag]');

export function guardTaps() {
  let now: { id: number; kind: string; x: number; y: number; at: number; target: Element; timer: ReturnType<typeof setTimeout> } | null = null, missed = false;
  const miss = () => {
    if (!now) return;
    const { id, kind, target, timer } = now; clearTimeout(timer); now = null; missed = true;
    target.dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: id, pointerType: kind, isPrimary: true }));   // el botón se suelta a la vista
    target.dispatchEvent(new CustomEvent(MISSED, { bubbles: true }));
  };
  const drop = () => { if (now) clearTimeout(now.timer); now = null; };
  const on = { capture: true } as const;                   // antes que nadie
  addEventListener('pointerdown', e => {
    drop(); missed = false; if (e.pointerType === 'mouse' || !(e.target instanceof Element) || isFree(e.target)) return;
    now = { id: e.pointerId, kind: e.pointerType, x: e.clientX, y: e.clientY, at: e.timeStamp, target: e.target, timer: setTimeout(miss, TAP.hold) };
  }, on);
  addEventListener('pointermove', e => { if (now?.id === e.pointerId && Math.hypot(e.clientX - now.x, e.clientY - now.y) > TAP.slip) miss(); }, on);
  addEventListener('pointerup', e => {
    if (now?.id === e.pointerId && e.timeStamp - now.at > TAP.hold) miss();   // por si el reloj de la página iba con retraso
    drop(); if (missed) setTimeout(() => { missed = false; }, AFTER);
  }, on);
  addEventListener('pointercancel', e => { if (e.isTrusted) drop(); }, on);
  addEventListener('click', e => { if (missed) { e.preventDefault(); e.stopImmediatePropagation(); } }, on);
}
