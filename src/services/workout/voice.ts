// Voz y pitido.
let audio: AudioContext | undefined;
// El navegador solo deja sonar si se prepara con un toque del usuario.
export function prepare() { try { audio ??= new AudioContext(); void audio.resume(); } catch { /* sin sonido */ } }
export function beep() {
  if (!audio) return;
  try { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = 880; g.gain.value = .2; o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + .18); } catch { /* sin sonido */ }
}
export function speak(text: string) {
  beep();
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'es-ES'; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* sin voz */ }
}
