// Instalar como aplicación y abrir sin internet.
import { $ } from './base.js';

export function init() {
  navigator.serviceWorker?.register('sw.js').catch(() => {});   // para abrir sin internet. Bluefy no lo tiene y no pasa nada
  {
    const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    const show = (text, button) => { $('appbox').hidden = installed || !text; $('apptext').textContent = text; $('install').hidden = !button; };
    if (/iPhone|iPad/.test(navigator.userAgent) && !navigator.bluetooth) show('Pulsa Compartir y Añadir a pantalla de inicio. Así instalada sirve para ver tu plan y tus sesiones, pero en el iPhone la cinta solo se conecta desde Bluefy.');
    let offer = null;
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; show('Se abre en su propia ventana, con su icono, y también sin internet.', true); });
    addEventListener('appinstalled', () => { offer = null; show(''); });
    $('install').onclick = async () => { if (!offer) return; offer.prompt(); const { outcome } = await offer.userChoice; offer = null; if (outcome === 'accepted') show(''); else $('install').hidden = true; };
  }
}
