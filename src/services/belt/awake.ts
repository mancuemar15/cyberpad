// Pantalla encendida mientras se camina.
declare global { interface Bluetooth { setScreenDimEnabled?: (on: boolean) => void } }   // propio de Bluefy
let lock: WakeLockSentinel | undefined;
export async function awake() {
  try { navigator.bluetooth?.setScreenDimEnabled?.(true); } catch { /* otra versión de Bluefy */ }
  try { lock = await navigator.wakeLock?.request('screen'); } catch { /* el sistema lo niega, por ejemplo con poca batería */ }
}
export const rest = () => { lock?.release().catch(() => null); };
