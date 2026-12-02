/* Marcas propias de la app (reemplazan emojis): medallas del podio, corona, ánimo del día, franja horaria y trofeo.
   Son SVG de trazo fino con un acento dorado; heredan el color del texto (currentColor). Solo visuales. */
const base = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, focusable: 'false' };

const TONOS = [
  { aro: '#C9932B', cinta: '#A91D3A', fondo: '#FBF1D9' },   // oro
  { aro: '#8A9690', cinta: '#4E5E56', fondo: '#EEF1EF' },   // plata
  { aro: '#A8672A', cinta: '#7A4A1E', fondo: '#F6E6D3' },   // bronce
];
/** Medalla del 1.º, 2.º o 3.º puesto: cinta de dos colas y sello con el número en tipografía de libro. */
export function Medalla({ n = 1, size = 28 }) {
  const t = TONOS[Math.max(0, Math.min(2, n - 1))];
  return <svg viewBox="0 0 32 32" width={size} height={size} className={`marca-medalla m${n}`} role="img" aria-label={`Puesto ${n}`}>
    <path d="M10 2.5 L16 13 L13.2 14.4 L7 4.6 Z" fill={t.cinta} opacity=".92" />
    <path d="M22 2.5 L16 13 L18.8 14.4 L25 4.6 Z" fill={t.cinta} />
    <circle cx="16" cy="20" r="9.6" fill={t.fondo} stroke={t.aro} strokeWidth="1.6" />
    <circle cx="16" cy="20" r="7" fill="none" stroke={t.aro} strokeWidth=".7" strokeDasharray="1.2 1.6" />
    <text x="16" y="24.3" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={t.aro} style={{ fontFamily: 'var(--f-display)' }}>{n}</text>
  </svg>;
}
/** Corona del que lidera: tres puntas y una base, en dorado. */
export function Corona({ size = 18 }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} className="marca-corona" {...base} stroke="#9C6E1C" strokeWidth="1.5" aria-hidden="true">
    <path d="M3.5 17.5 L2.8 7.2 L8 11.6 L12 5 L16 11.6 L21.2 7.2 L20.5 17.5 Z" fill="#E7C469" fillOpacity=".55" />
    <path d="M3.8 20.5 H20.2" />
    <circle cx="12" cy="5" r="1" fill="#A91D3A" stroke="none" /><circle cx="2.8" cy="7.2" r=".9" fill="#A91D3A" stroke="none" /><circle cx="21.2" cy="7.2" r=".9" fill="#A91D3A" stroke="none" />
  </svg>;
}
export function Trofeo({ size = 44 }) {
  return <svg viewBox="0 0 48 48" width={size} height={size} className="marca-trofeo" {...base} stroke="#E8D49A" strokeWidth="1.8" aria-hidden="true">
    <path d="M15 7 H33 V19 C33 25.6 28.8 29 24 29 C19.2 29 15 25.6 15 19 Z" fill="#C9932B" fillOpacity=".28" />
    <path d="M15 11 H8.5 C8.5 17.5 11 20.5 15.6 21.2 M33 11 H39.5 C39.5 17.5 37 20.5 32.4 21.2" />
    <path d="M24 29 V35 M17 41.5 H31 M19.5 35 H28.5 L30 41.5 H18 Z" />
    <path d="M24 11.5 L25.3 15 L29 15.3 L26.2 17.6 L27.1 21.2 L24 19.2 L20.9 21.2 L21.8 17.6 L19 15.3 L22.7 15 Z" fill="#E8D49A" stroke="none" />
  </svg>;
}
/** Ánimo del avance (4 niveles): un brote que crece. Sustituye a las caritas. */
export function Brote({ pct = 0, size = 26 }) {
  const n = pct >= 100 ? 3 : pct >= 60 ? 2 : pct >= 30 ? 1 : 0;
  return <svg viewBox="0 0 32 32" width={size} height={size} className={`marca-brote n${n}`} {...base} strokeWidth="1.7" role="img" aria-label="Avance de la meta">
    <path d="M4 27.5 H28" stroke="#6B4E1E" />
    <path d="M16 27.5 V16" stroke="#166534" />
    {n >= 0 && <path d="M16 20 C12.5 20 10.5 18 10.2 15.2 C13.4 15 15.6 16.6 16 20 Z" fill="#2F9E4F" fillOpacity=".55" stroke="#166534" />}
    {n >= 1 && <path d="M16 17.5 C19.5 17.5 21.5 15.5 21.8 12.6 C18.6 12.4 16.4 14 16 17.5 Z" fill="#2F9E4F" fillOpacity=".55" stroke="#166534" />}
    {n >= 2 && <path d="M16 15 C16 11.5 14.4 9 11.6 8 C10.8 10.6 12.4 13.6 16 15 Z" fill="#2F9E4F" fillOpacity=".55" stroke="#166534" />}
    {n >= 3 && <g stroke="#A91D3A"><circle cx="16" cy="9.5" r="3.4" fill="#C9355A" fillOpacity=".5" /><path d="M16 6.1 V4 M12.6 9.5 H10.5 M19.4 9.5 H21.5" stroke="#C9932B" /></g>}
  </svg>;
}
/** Franja del día para el saludo: sol, sol entre nubes, luna. */
export function Franja({ h = 9, size = 40 }) {
  if (h < 12) return <svg viewBox="0 0 48 48" width={size} height={size} className="marca-franja" {...base} stroke="#E8D49A" strokeWidth="1.8"><circle cx="24" cy="26" r="8" fill="#C9932B" fillOpacity=".4" /><path d="M24 10 V14 M10.5 18 L13.6 20.6 M37.5 18 L34.4 20.6 M6 32 H11 M37 32 H42" /><path d="M5 40 H43" stroke="#9FD9B4" /></svg>;
  if (h < 19) return <svg viewBox="0 0 48 48" width={size} height={size} className="marca-franja" {...base} stroke="#E8D49A" strokeWidth="1.8"><circle cx="19" cy="19" r="7" fill="#C9932B" fillOpacity=".4" /><path d="M19 6 V9 M7 19 H10 M10.5 10.5 L12.6 12.6 M27.5 10.5 L25.4 12.6" /><path d="M17 38 C12 38 10 34 12.5 31 C13.5 27 19.5 26.5 22 29.5 C24.5 26 31 27 31.5 31.5 C35.5 31.5 37.5 36 34 38 Z" fill="#fff" fillOpacity=".16" stroke="#fff" strokeOpacity=".75" /></svg>;
  return <svg viewBox="0 0 48 48" width={size} height={size} className="marca-franja" {...base} stroke="#E8D49A" strokeWidth="1.8"><path d="M32 8 C22 9 15.5 17 16.6 27 C17.6 36 26 41.5 35 39 C28.6 36.4 25.8 29.5 28 22.5 C29.3 18 32 14 36 12 C35 10 33.6 8.8 32 8 Z" fill="#C9932B" fillOpacity=".4" /><path d="M38 20 L38.8 22.3 L41 23 L38.8 23.8 L38 26 L37.2 23.8 L35 23 L37.2 22.3 Z" fill="#E8D49A" stroke="none" /><path d="M10 14 L10.6 15.7 L12.3 16.3 L10.6 16.9 L10 18.6 L9.4 16.9 L7.7 16.3 L9.4 15.7 Z" fill="#E8D49A" stroke="none" /></svg>;
}
/** Sello de festividad: una roseta de tres pétalos (reemplaza el emoji de la fiesta). */
export function Sello({ size = 40 }) {
  return <svg viewBox="0 0 48 48" width={size} height={size} className="marca-franja" {...base} stroke="#E8D49A" strokeWidth="1.8"><circle cx="24" cy="24" r="14" fill="#C9932B" fillOpacity=".25" /><circle cx="24" cy="24" r="9.5" strokeDasharray="1.5 2.6" /><path d="M24 15 L26.3 21.4 L33 21.8 L27.8 26 L29.6 32.6 L24 28.8 L18.4 32.6 L20.2 26 L15 21.8 L21.7 21.4 Z" fill="#E8D49A" stroke="none" /></svg>;
}
export const medallaDe = (i, size) => <Medalla n={i + 1} size={size} />;
