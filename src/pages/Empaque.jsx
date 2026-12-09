import { useCallback, useEffect, useMemo, useState } from 'react';
import PageHeader from '../components/PageHeader';
import { BloqueCargando } from '../components/Estados';
import { useSesion } from '../lib/useSesion';
import { listarPersonasModulo, getConfig } from '../lib/db';
import { cargarDia, leerMetas, guardarMeta, resumenDia, hoyISO, textoError, TIPOS, META_DE, METAS_DEFECTO } from '../lib/empaque/datos';
import { avisar } from '../lib/avisos';
import HoyEmp from '../components/empaque/HoyEmp';
import RegistroEmp from '../components/empaque/RegistroEmp';
import MuertosEmp from '../components/empaque/MuertosEmp';
import CalidadEmp from '../components/empaque/CalidadEmp';
import SubirExcelEmp from '../components/empaque/SubirExcelEmp';
import RegistrarEmp from '../components/empaque/RegistrarEmp';
import '../styles/empaque.css';

const TABS = [['hoy', 'Hoy', 'fa-chart-simple'], ['registrar', 'Registrar rendimiento', 'fa-circle-plus'], ['excel', 'Subir Excel', 'fa-file-arrow-up'], ['registro', 'Por hora', 'fa-clock'], ['muertos', 'Tiempos muertos', 'fa-hourglass-half'], ['calidad', 'Calidad', 'fa-clipboard-check'], ['metas', 'Metas', 'fa-bullseye']];

/**
 * EMPAQUE — rendimiento, calidad y visualización del empaque (fules por hora, encapuchados por hora, UPC/LBON pegados por hora).
 * Se guarda en la base de Bonificaciones (tablas emp_*). Lo ven Administrador, Ingeniero, Supervisora de empaque y Formador de empaque.
 */
export default function Empaque() {
  const { sesion } = useSesion();
  const rol = sesion?.rol;
  const puedeEscribir = ['administrador', 'ingeniero', 'super_empaque', 'formador_empaque'].includes(rol);
  const puedeAjustar = ['administrador', 'ingeniero', 'super_empaque'].includes(rol);
  const [fecha, setFecha] = useState(hoyISO());
  const [tab, setTab] = useState('hoy');
  const [personas, setPersonas] = useState([]);
  const [cfg, setCfg] = useState(null);
  const [metas, setMetas] = useState(METAS_DEFECTO);
  const [D, setD] = useState(null);
  const [error, setError] = useState('');

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setD(null);
    try {
      const [dia, ps, c, m] = await Promise.all([cargarDia(fecha), listarPersonasModulo(), getConfig().catch(() => null), leerMetas().catch(() => METAS_DEFECTO)]);
      setD(dia); setPersonas(ps); setCfg(c); setMetas(m); setError('');
    } catch (e) { setError(textoError(e)); setD(prev => prev || { fecha, diaPersona: [], horas: [], muertos: [], calidad: [], reporte: [], roles: new Map() }); }
  }, [fecha]);
  useEffect(() => { cargar(); }, [cargar]);
  useEffect(() => { const f = () => document.visibilityState === 'visible' && cargar(true); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, [cargar]);

  useEffect(() => {                                         // en el celular cada fila de las tablas se ve como tarjeta con la etiqueta de cada dato
    const raiz = document.querySelector('.emp-pagina'); if (!raiz || typeof MutationObserver === 'undefined') return undefined;
    let raf = 0;
    const etiquetar = () => { raf = 0; raiz.querySelectorAll('table.emp-movil').forEach(t => { const et = [...t.querySelectorAll('thead th')].map(th => th.textContent.trim()); t.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => { if (td.dataset.l !== et[i]) td.dataset.l = et[i] || ''; })); }); };
    const mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(etiquetar); });
    mo.observe(raiz, { childList: true, subtree: true }); etiquetar();
    return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, []);

  const filas = useMemo(() => (D ? resumenDia(D, personas, metas, cfg) : []), [D, personas, metas, cfg]);
  useEffect(() => { if (fecha !== hoyISO()) return undefined; const t = setInterval(() => { if (document.visibilityState === 'visible') cargar(true); }, document.documentElement.dataset.gama === 'baja' ? 120000 : 60000); return () => clearInterval(t); }, [fecha, cargar]);   // hoy se refresca solo
  const mover = n => { const d = new Date(`${fecha}T12:00:00`); d.setDate(d.getDate() + n); const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; if (iso <= hoyISO()) setFecha(iso); };
  const descargar = async () => { try { const { exportarDia } = await import('../lib/empaque/exportar'); exportarDia(fecha, filas, D, metas); avisar('Excel del día descargado'); } catch (e) { avisar(e.message || 'No se pudo descargar.', 'error'); } };
  const ctx = { personas, D, filas, metas, fecha, recargar: cargar, puedeEscribir, puedeEscribirCalidad: puedeAjustar, irA: setTab, irAFecha: setFecha, cfg };

  return (
    <>
      <PageHeader title="Empaque" subtitle="Rendimiento, calidad y visualización del empaque">
        <div className="emp-fecha"><button className="btn-secondary" aria-label="Día anterior" onClick={() => mover(-1)}><i className="fa-solid fa-chevron-left"></i></button>
          <input type="date" aria-label="Día" value={fecha} max={hoyISO()} onChange={e => e.target.value && setFecha(e.target.value)} />
          <button className="btn-secondary" aria-label="Día siguiente" disabled={fecha >= hoyISO()} onClick={() => mover(1)}><i className="fa-solid fa-chevron-right"></i></button>
          {fecha !== hoyISO() && <button className="btn-secondary" onClick={() => setFecha(hoyISO())}>Hoy</button>}
          <button className="btn-secondary" onClick={descargar} disabled={!D || !filas.length} title="Descargar el día en Excel"><i className="fa-solid fa-file-excel"></i> <span className="emp-solo-pc">Excel</span></button></div>
      </PageHeader>
      <div className="emp-pagina">
        {error && <p className="bon-error" role="alert">{error}</p>}
        <div className="fuente-toggle emp-tabs" role="tablist">
          {TABS.map(([k, n, i]) => <button key={k} className={tab === k ? 'activo' : ''} onClick={() => setTab(k)} role="tab" aria-selected={tab === k}><i className={`fa-solid ${i}`}></i> <span>{n}</span></button>)}
        </div>
        {!D ? <BloqueCargando alto={240} etiqueta="Leyendo Empaque…" /> : <>
          {tab === 'hoy' && <HoyEmp ctx={ctx} />}
          {tab === 'registrar' && <RegistrarEmp ctx={ctx} />}
          {tab === 'excel' && <SubirExcelEmp ctx={ctx} />}
          {tab === 'registro' && <RegistroEmp ctx={ctx} />}
          {tab === 'muertos' && <MuertosEmp ctx={ctx} />}
          {tab === 'calidad' && <CalidadEmp ctx={ctx} />}
          {tab === 'metas' && <MetasEmp metas={metas} puedeAjustar={puedeAjustar} alGuardar={cargar} />}
        </>}
      </div>
    </>
  );
}

function MetasEmp({ metas, puedeAjustar, alGuardar }) {
  const [v, setV] = useState(() => Object.fromEntries(Object.keys(METAS_DEFECTO).map(k => [k, String(metas[k])])));
  const guardar = async (clave) => {
    try { await guardarMeta(clave, String(v[clave]).replace(',', '.')); avisar('Meta guardada'); alGuardar(true); } catch (e) { avisar(textoError(e), 'error'); }
  };
  return (
    <div className="card emp-form emp-metas">
      <h3><i className="fa-solid fa-bullseye"></i> Metas por hora y por persona</h3>
      {TIPOS.map(([t, n, u]) => <div key={t} className="emp-fila emp-meta-fila">
        <label>{n} ({u} por hora)<input value={v[META_DE[t]]} disabled={!puedeAjustar} inputMode="decimal" onChange={e => setV({ ...v, [META_DE[t]]: e.target.value })} /></label>
        {puedeAjustar && <button className="btn-primary" disabled={!(Number(String(v[META_DE[t]]).replace(',', '.')) > 0) || Number(String(v[META_DE[t]]).replace(',', '.')) === metas[META_DE[t]]} onClick={() => guardar(META_DE[t])}>Guardar</button>}
      </div>)}
      {!puedeAjustar && <small className="emp-sub">Solo Administrador, Ingeniero y Supervisora de empaque cambian las metas.</small>}
    </div>
  );
}
