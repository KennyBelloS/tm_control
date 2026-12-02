import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Dock de escenas dentro de un módulo (la barra principal no cambia de lugar).
 * Cada sección de la pantalla pasa a ser una «escena»: al tocar un icono del dock la pantalla se disuelve hacia esa escena.
 * El primer botón («Ver todo») devuelve la pantalla larga de siempre, con su índice lateral: nada se quita, solo se presenta distinto.
 * secciones = [{ id, etiqueta, icono }] — cada id es el de un título (h3) dentro del contenedor `.page`.
 */

export default function DockEscenas({ secciones, clave = 'dashboard' }) {
  const ids = secciones.map(s => s.id);
  const [activa, setActiva] = useState('todo')   // siempre se entra viendo TODO el Dashboard; las escenas solo cambian mientras estás en la pantalla;
  const lista = ids.join('|');
  const act = useRef(activa); act.current = activa;

  // Etiqueta con data-escena a cada elemento del contenedor según el título que lo precede (idempotente; React puede recrear nodos).
  const etiquetar = useCallback(() => {
    const page = document.querySelector('.page'); if (!page) return;
    let actual = null;
    for (const el of page.children) {
      if (el.id && ids.includes(el.id)) actual = el.id;
      if (actual) { if (el.dataset.escena !== actual) el.dataset.escena = actual; } else if (el.dataset.escena) delete el.dataset.escena;
      const ocultar = !!actual && act.current !== 'todo' && actual !== act.current;   // escena que no está activa
      if (ocultar) { if (!el.hasAttribute('data-esc-oculta')) el.setAttribute('data-esc-oculta', ''); } else if (el.hasAttribute('data-esc-oculta')) el.removeAttribute('data-esc-oculta');
    }
  }, [lista]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    etiquetar();
    const page = document.querySelector('.page'); if (!page) return undefined;
    let raf = 0;
    const mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; etiquetar(); }); });
    mo.observe(page, { childList: true });  // si React agrega o quita bloques, se reaplica
    return () => mo.disconnect();
  }, [etiquetar]);

  useEffect(() => {
    const page = document.querySelector('.page'); if (!page) return undefined;
    etiquetar();
    if (activa === 'todo') delete page.dataset.escenaActiva; else page.dataset.escenaActiva = activa;
    page.classList.toggle('con-escenas', activa !== 'todo');
    // Los gráficos que estaban ocultos miden su ancho al aparecer
    const t = setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
    return () => { clearTimeout(t); };
  }, [activa, etiquetar]);
  useEffect(() => () => { const p = document.querySelector('.page'); if (p) { delete p.dataset.escenaActiva; p.classList.remove('con-escenas'); p.querySelectorAll('[data-esc-oculta]').forEach(e => e.removeAttribute('data-esc-oculta')); } }, []);

  function ir(id) {
    if (id === activa) return;
    const page = document.querySelector('.page');
    const cambiar = () => {
      // La escena nueva entra girando en 3D (se reinicia la animación)
      if (page) { page.classList.remove('esc-sale', 'esc-anima'); void page.offsetWidth; page.classList.add('esc-anima'); }
      setActiva(id);
      const t = document.getElementById(id === 'todo' ? ids[0] : id);
      if (t) window.scrollTo({ top: Math.max(0, t.getBoundingClientRect().top + window.scrollY - (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--alto-topbar'), 10) || 0) - 70), behavior: 'auto' });
    };
    const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-escenas-reducidas');
    if (page && !quieto) { page.classList.remove('esc-anima'); page.classList.add('esc-sale'); setTimeout(cambiar, 250); } else cambiar();
  }

  const nombre = activa === 'todo' ? 'Ver todo' : secciones.find(s => s.id === activa)?.etiqueta;
  return <>
    {/* El índice lateral se quitó de aquí: era una segunda barra encima del contenido con los mismos iconos que el dock. */}
    <nav className="dock-escenas" aria-label="Escenas de esta pantalla">
      <span className="dock-etiqueta" key={activa} role="status">{nombre}</span>
      <div className="dock-fila">
        <button type="button" className={`dock-b${activa === 'todo' ? ' on' : ''}`} onClick={() => ir('todo')} aria-label="Ver todo" aria-pressed={activa === 'todo'} title="Ver todo"><i className="fa-solid fa-layer-group" aria-hidden="true"></i></button>
        {secciones.map(s => <button key={s.id} type="button" className={`dock-b${activa === s.id ? ' on' : ''}`} onClick={() => ir(s.id)} aria-label={s.etiqueta} aria-pressed={activa === s.id} title={s.etiqueta}><i className={`fa-solid ${s.icono}`} aria-hidden="true"></i></button>)}
      </div>
    </nav>
  </>;
}
