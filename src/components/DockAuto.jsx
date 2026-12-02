import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Dock de escenas para TODOS los módulos (la barra principal no se mueve).
 * Lee las secciones de la pantalla (hijos directos de `.page` con un título h2) y las vuelve «escenas»: tocar un icono disuelve
 * la pantalla hacia esa escena. «Ver todo» es la pantalla larga de siempre y es donde se empieza: nada se oculta si no se elige.
 * Las alertas y avisos de la pantalla siempre se ven. El Dashboard usa su propio dock (DockEscenas).
 */
const SIEMPRE = '.alert, [role="alert"], [role="status"], .dock-escenas, .hoja-btn';

/* Pantallas cuyos títulos no están a la vista de un vistazo: se definen sus escenas por el tipo de bloque. */
const A_MANO = {
  personas: [
    { etiqueta: 'Cargar activos', icono: 'fa-file-arrow-up', sel: '.step-panel' },
    { etiqueta: 'Resumen de personas', icono: 'fa-gauge-high', sel: '.cards, .pm' },
    { etiqueta: 'Listado de personas', icono: 'fa-users', sel: '.filters, .alert-inline, .table-panel' }
  ],
  rendimientos: [
    { etiqueta: 'Importar archivos', icono: 'fa-file-arrow-up', sel: '.two-col-panels' },
    { etiqueta: 'Resumen', icono: 'fa-gauge-high', sel: '.cards' },
    { etiqueta: 'Histórico', icono: 'fa-clock-rotate-left', sel: '.table-panel' },
    { etiqueta: 'Turno actual', icono: 'fa-bolt', sel: ':scope > div:not([class])' }
  ],
  clasificacion: [
    { etiqueta: 'Subir reporte', icono: 'fa-file-arrow-up', sel: '.step-panel' },
    { etiqueta: 'Hora a hora', icono: 'fa-boxes-stacked', sel: ':scope > section.panel' }
  ],
  usuarios: [
    { etiqueta: 'Crear cuenta', icono: 'fa-user-plus', sel: ':scope > section.panel' },
    { etiqueta: 'Cuentas existentes', icono: 'fa-users-gear', sel: '.table-panel' }
  ]
};
const minimoEscenas = ruta => (A_MANO[ruta] ? 2 : 3);

function escanear(page, ruta) {
  const manual = A_MANO[ruta];
  if (manual) {
    const lista = manual.map((m, i) => ({ id: 'ae' + i, etiqueta: m.etiqueta, icono: m.icono, els: [] }));
    for (const el of page.children) {
      if (el.matches(SIEMPRE)) continue;
      const i = manual.findIndex(m => { try { return el.matches(m.sel.replace(/^:scope > /, '')) && (!m.sel.startsWith(':scope') || el.parentElement === page); } catch { return false; } });
      if (i >= 0) lista[i].els.push(el);
    }
    return lista.filter(l => l.els.length);
  }
  const lista = []; let actual = null;
  for (const el of page.children) {
    if (el.matches(SIEMPRE) || el.classList.contains('hoja-btn')) continue;
    const h = el.querySelector(':scope > h2, :scope > .panel-header h2, :scope > header h2, :scope > h3, :scope > .panel-header h3');
    if (h && (el.tagName === 'SECTION' || el.classList.contains('panel')) && h.textContent.trim()) {
      const ico = h.querySelector('i');
      const m = ico && /\bfa-(?!solid|regular|brands)[a-z0-9-]+/.exec(ico.className);
      actual = { id: 'ae' + lista.length, etiqueta: h.textContent.replace(/\s+/g, ' ').trim().slice(0, 34), icono: m ? m[0] : 'fa-circle', els: [] };
      lista.push(actual);
    }
    if (actual) actual.els.push(el);
  }
  return lista;
}

export default function DockAuto({ clave }) {
  const ruta = (clave.split('/')[1] || '');
  const [items, setItems] = useState([]);
  const [activa, setActiva] = useState('todo')   // siempre se entra viendo TODO: recordar la escena dejaba tarjetas y plano ocultos al volver a la pantalla;
  const act = useRef(activa); act.current = activa;
  const firma = useRef('');

  const aplicar = useCallback(() => {
    const page = document.querySelector('.main > .page'); if (!page) { if (firma.current) { firma.current = ''; setItems([]); } return; }
    const lista = escanear(page, ruta);
    const f = lista.map(s => s.etiqueta + s.icono).join('|');
    if (f !== firma.current) { firma.current = f; setItems(lista.map(({ id, etiqueta, icono }) => ({ id, etiqueta, icono }))); }
    const valida = act.current === 'todo' || lista.some(s => s.id === act.current);
    const en = valida ? act.current : 'todo';
    page.querySelectorAll('[data-esc-oculta]').forEach(e => { e.removeAttribute('data-esc-oculta'); });
    lista.forEach(s => s.els.forEach(el => { el.dataset.escena = s.id; if (lista.length >= minimoEscenas(ruta) && en !== 'todo' && s.id !== en) el.setAttribute('data-esc-oculta', ''); }));
    page.classList.toggle('con-escenas', lista.length >= minimoEscenas(ruta) && en !== 'todo');
    if (!valida) setActiva('todo');
  }, [ruta]);

  useEffect(() => {
    aplicar();
    const main = document.querySelector('.main'); if (!main) return undefined;
    let raf = 0;
    const mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; aplicar(); }); });
    mo.observe(main, { childList: true, subtree: true });
    return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, [aplicar]);
  useEffect(() => { aplicar(); const t = setTimeout(() => window.dispatchEvent(new Event('resize')), 60); return () => clearTimeout(t); }, [activa, aplicar]);
  useEffect(() => () => { const p = document.querySelector('.main > .page'); if (p) { p.classList.remove('con-escenas', 'esc-anima', 'esc-sale'); p.querySelectorAll('[data-esc-oculta]').forEach(e => e.removeAttribute('data-esc-oculta')); } }, []);

  const ir = id => {
    if (id === activa) return;
    const page = document.querySelector('.main > .page');
    const cambiar = () => {
      if (page) { page.classList.remove('esc-sale', 'esc-anima'); void page.offsetWidth; page.classList.add('esc-anima'); }
      setActiva(id);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    // 3D: la pantalla actual gira hacia atrás y, cuando termina, entra la nueva (sin animación si se pidió reducir el movimiento)
    const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-escenas-reducidas');
    if (page && !quieto) { page.classList.remove('esc-anima'); page.classList.add('esc-sale'); setTimeout(cambiar, 250); } else cambiar();
  };

  if (items.length < minimoEscenas(ruta)) return null;
  const nombre = activa === 'todo' ? 'Ver todo' : items.find(s => s.id === activa)?.etiqueta;
  return (
    <nav className="dock-escenas" aria-label="Escenas de esta pantalla">
      <span className="dock-etiqueta" key={activa} role="status">{nombre}</span>
      <div className="dock-fila">
        <button type="button" className={`dock-b${activa === 'todo' ? ' on' : ''}`} onClick={() => ir('todo')} aria-label="Ver todo" aria-pressed={activa === 'todo'} title="Ver todo"><i className="fa-solid fa-layer-group" aria-hidden="true"></i></button>
        {items.map(s => <button key={s.id} type="button" className={`dock-b${activa === s.id ? ' on' : ''}`} onClick={() => ir(s.id)} aria-label={s.etiqueta} aria-pressed={activa === s.id} title={s.etiqueta}><i className={`fa-solid ${s.icono}`} aria-hidden="true"></i></button>)}
      </div>
    </nav>
  );
}
