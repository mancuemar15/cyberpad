// Identificadores de Bluetooth. Siempre como texto completo: algunos navegadores (Bluefy en iPhone) no aceptan números.
export const U = (x: string) => `0000${x}-0000-1000-8000-00805f9b34fb`;
export const FTMS = U('1826'), INFO = U('180a');
export const SERVICES: Record<string, string> = { [FTMS]: '1826 FTMS', [INFO]: '180a información', [U('fff0')]: 'fff0 propio de Urevo', [U('fee0')]: 'fee0 propio de Urevo' };
export const FILTERS: BluetoothLEScanFilter[] = [{ services: [FTMS] }, { namePrefix: 'URTM' }, { namePrefix: 'UREVO' }, { namePrefix: 'CyberPad' }];
export const wait = (ms: number) => new Promise<void>(r => { setTimeout(r, ms); });
