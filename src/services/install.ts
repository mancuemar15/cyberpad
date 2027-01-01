// Instalar como aplicación y abrir sin internet.
import { createStore } from 'zustand/vanilla';

interface Offer extends Event { prompt: () => void; userChoice: Promise<{ outcome: string }> }
declare global { interface WindowEventMap { beforeinstallprompt: Offer } interface Navigator { standalone?: boolean } }
const IPHONE = 'Pulsa Compartir y Añadir a pantalla de inicio. Así instalada sirve para ver tu plan y tus sesiones, pero en el iPhone la cinta solo se conecta desde Bluefy.';
export const installs = createStore<{ text: string; offer: Offer | null }>(() => ({ text: '', offer: null }));

export async function install() {
  const { offer } = installs.getState(); if (!offer) return;
  offer.prompt(); const { outcome } = await offer.userChoice; installs.setState(outcome === 'accepted' ? { offer: null, text: '' } : { offer: null });
}
export function init() {
  if (import.meta.env.PROD) navigator.serviceWorker?.register('sw.js').catch(() => null);   // para abrir sin internet. Bluefy no lo tiene y no pasa nada
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) return;
  if (/iPhone|iPad/.test(navigator.userAgent) && !navigator.bluetooth) installs.setState({ text: IPHONE });
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); installs.setState({ offer: e, text: 'Se abre en su propia ventana, con su icono, y también sin internet.' }); });
  addEventListener('appinstalled', () => { installs.setState({ offer: null, text: '' }); });
}
