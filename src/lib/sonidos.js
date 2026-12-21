/** v1.62.0 · Sonidos cortos de los Dojos (Web Audio, sin archivos). Se apagan con localStorage tm_dojos_sonido = '0'. */
let ctx = null;
export const sonidoActivo = () => { try { return localStorage.getItem('tm_dojos_sonido') !== '0'; } catch { return true; } };
export const cambiarSonido = v => { try { localStorage.setItem('tm_dojos_sonido', v ? '1' : '0'); } catch { /* nada */ } };
function tono(f, ini, dur, tipo = 'sine', vol = 0.12) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo; o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
  const t = ctx.currentTime + ini; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o.stop(t + dur + 0.02);
}
export function sonar(que) {
  if (!sonidoActivo()) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    if (que === 'bien') { tono(660, 0, 0.12); tono(990, 0.09, 0.18); }
    else if (que === 'mal') { tono(220, 0, 0.22, 'triangle', 0.1); tono(185, 0.12, 0.25, 'triangle', 0.08); }
    else if (que === 'fin') { [523, 659, 784, 1047].forEach((f, i) => tono(f, i * 0.11, 0.25)); }
    else if (que === 'sello') { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tono(f, i * 0.1, 0.3, 'triangle', 0.1)); }
  } catch { /* sin audio */ }
}
