import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import { EstadoVacio, BloqueCargando } from '../components/Estados';
import { useSesion } from '../lib/useSesion';
import { useTemporada, listarTemporadas, refrescarTemporada } from '../lib/temporada';
import { cargarTemporada, asegurarParametros, hoyISO } from '../lib/bonificaciones/datos';
import { liquidar } from '../lib/bonificaciones/calculo';
import InicioBon from '../components/bonificaciones/InicioBon';
import ResumenBon from '../components/bonificaciones/ResumenBon';
import DiarioBon from '../components/bonificaciones/DiarioBon';
import ParejasBon from '../components/bonificaciones/ParejasBon';
import AsistenciaBon from '../components/bonificaciones/AsistenciaBon';
import CalidadBon from '../components/bonificaciones/CalidadBon';
import ExtrasBon from '../components/bonificaciones/ExtrasBon';
import DiaBon from '../components/bonificaciones/DiaBon';
import PersonasBon from '../components/bonificaciones/PersonasBon';
import LiquidacionBon from '../components/bonificaciones/LiquidacionBon';
import ParametrosBon from '../components/bonificaciones/ParametrosBon';
import CortesBon from '../components/bonificaciones/CortesBon';
import { fFecha } from '../components/bonificaciones/util';
import '../styles/bonificaciones.css';
import GuiaVideo from '../components/GuiaVideo';

const TABS = [['inicio', 'Inicio', 'fa-house'], ['diario', 'Diario (todo)', 'fa-table-list'], ['resumen', 'Resumen', 'fa-chart-column'], ['dia', 'Día a día', 'fa-calendar-days'], ['parejas', 'Parejas', 'fa-people-arrows'],
  ['asistencia', 'Asistencia', 'fa-user-check'], ['calidad', 'Calidad', 'fa-clipboard-check'], ['extras', 'Horas extras', 'fa-stopwatch'], ['personas', 'Personas', 'fa-users'],
  ['liquidacion', 'Liquidación', 'fa-calculator'], ['parametros', 'Parámetros', 'fa-sliders'], ['cortes', 'Cortes de pago', 'fa-flag-checkered']];

/**
 * BONIFICACIONES DE TEMPORADA — reemplaza el Excel de bonificaciones (San Valentín, Día de la Madre…).
 * Solo existe mientras hay una temporada activa (se activa en Configuración) y solo la ven Administrador e Ingeniero.
 * Toma de la app lo que ya hay (rendimientos, parejas, líneas, clasificación, meta del día) y pide solo lo que falta.
 */
export default function Bonificaciones() {
  const { sesion } = useSesion();
  const { temporada: activa } = useTemporada();
  const [temporadas, setTemporadas] = useState(null);
  const [elegida, setElegida] = useState(null);                 // id de la temporada que se mira (por defecto la activa)
  const [D, setD] = useState(undefined);
  const [error, setError] = useState('');
  const [avance, setAvance] = useState('');
  const [tab, setTab] = useState('inicio');
  const [fechaDia, setFechaDia] = useState(null);
  const pedido = useRef(0);

  useEffect(() => { refrescarTemporada(); listarTemporadas().then(setTemporadas).catch(e => setError(e.message)); }, []);
  const t = useMemo(() => (temporadas || []).find(x => x.id === (elegida ?? activa?.id)) || (elegida == null && activa ? activa : null), [temporadas, elegida, activa]);

  const cargar = useCallback(async (silencioso = false) => {
    if (!t) return;
    const n = ++pedido.current;
    if (!silencioso) { setD(undefined); setAvance('Leyendo la temporada…'); }
    try {
      if (t.activa !== false) await asegurarParametros(t.id).catch(() => {});
      const datos = await cargarTemporada(t, { alAvanzar: m => { if (n === pedido.current && !silencioso) setAvance(m); } });
      if (n !== pedido.current) return;
      setD(datos); setError('');
      const ayer = new Date(Date.now() - 864e5); const ay = `${ayer.getFullYear()}-${String(ayer.getMonth() + 1).padStart(2, '0')}-${String(ayer.getDate()).padStart(2, '0')}`;
      setFechaDia(f => f && f >= t.inicio && f <= t.fin ? f : (ay < t.inicio ? t.inicio : ay > t.fin ? t.fin : ay));          // por defecto AYER: los archivos de un día se suben al día siguiente
    } catch (e) { if (n === pedido.current) { setError(e.message || 'No se pudo leer Bonificaciones.'); setD(null); } }
  }, [t]);
  useEffect(() => { cargar(); }, [cargar]);
  useEffect(() => {                                         // en el celular, cada fila de las tablas anchas se ve como tarjeta con la etiqueta de cada dato
    const raiz = document.querySelector('.bon-pagina'); if (!raiz || typeof MutationObserver === 'undefined') return undefined;
    let raf = 0;
    const etiquetar = () => { raf = 0; raiz.querySelectorAll('table.bon-movil').forEach(t => { const et = [...t.querySelectorAll('thead th')].map(th => th.textContent.trim()); t.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td, i) => { if (td.dataset.l !== et[i]) td.dataset.l = et[i] || ''; })); }); };
    const mo = new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(etiquetar); });
    mo.observe(raiz, { childList: true, subtree: true }); etiquetar();
    return () => { mo.disconnect(); if (raf) cancelAnimationFrame(raf); };
  }, []);

  const hasta = t ? (hoyISO() < t.fin ? hoyISO() : t.fin) : null;
  const L = useMemo(() => (D && t ? liquidar({ params: D.params, temporada: t, hasta, personas: D.personas, diaPersona: D.diaPersona, dia: D.dia, diaLinea: D.diaLinea, app: D.app }) : null), [D, t, hasta]);

  /** Cambia los datos en pantalla al instante (lo que se guarda en la base lo hace cada pestaña). */
  const actualizar = useCallback(fn => setD(prev => (prev ? fn(prev) : prev)), []);
  const soloLectura = !t || t.activa === false;
  const ctx = { D, L, t, hasta, sesion, actualizar, recargar: () => cargar(true), soloLectura, fechaDia, setFechaDia, irA: (k, f) => { if (f) setFechaDia(f); setTab(k); window.scrollTo({ top: 0, behavior: 'smooth' }); } };

  return (
    <>
      <PageHeader title="Bonificaciones" subtitle={t ? `${t.nombre} · ${fFecha(t.inicio)} → ${fFecha(t.fin)}` : 'Bonificaciones de temporada'} />
      <div className="page bon-pagina">
        {temporadas === null && !error && <BloqueCargando alto={200} etiqueta="Buscando la temporada…" />}
        {error && <div className="alert err"><i className="fa-solid fa-circle-exclamation"></i> {error}</div>}
        {temporadas !== null && !t && !error && (
          <EstadoVacio icono="fa-gift" titulo="No hay una temporada activa" texto={sesion?.rol === 'administrador' ? 'Actívala en Configuración → Temporada de bonificaciones. Al activarla aparece este módulo y la app entra en modo rendimiento.' : 'El Administrador la activa en Configuración cuando empieza la temporada.'}>
            {sesion?.rol === 'administrador' && <Link className="btn btn-primary" to="/configuracion#temporada"><i className="fa-solid fa-gear"></i> Ir a Configuración</Link>}
          </EstadoVacio>
        )}
        {t && (
          <>
            <div className="bon-cabecera">
              <div className="bon-temporada">
                <span className={`bon-punto ${t.activa ? 'on' : ''}`}></span>
                <div><strong>{t.nombre}</strong><small>{t.activa ? 'Temporada activa · modo rendimiento encendido' : 'Temporada cerrada · solo consulta'} · {fFecha(t.inicio)} → {fFecha(t.fin)}</small></div>
              </div>
              <GuiaVideo modulo="bonificaciones" temporadaId={t.id} auto={t.activa !== false} />
              {(temporadas || []).length > 1 && (
                <label className="bon-selector">Ver temporada
                  <select value={t.id} onChange={e => setElegida(Number(e.target.value))}>
                    {temporadas.map(x => <option key={x.id} value={x.id}>{x.nombre}{x.activa ? ' (activa)' : ''}</option>)}
                  </select>
                </label>
              )}
            </div>
            <div className="fuente-toggle bon-tabs" role="tablist">
              {TABS.map(([k, n, i]) => <button key={k} className={tab === k ? 'activo' : ''} onClick={() => setTab(k)} role="tab" aria-selected={tab === k}><i className={`fa-solid ${i}`}></i> <span>{n}</span></button>)}
            </div>
            {D === undefined && <BloqueCargando alto={240} etiqueta={avance || 'Cargando…'} />}
            {D && L && (
              <>
                {tab === 'inicio' && <InicioBon {...ctx} />}
                {tab === 'diario' && <DiarioBon {...ctx} />}
                {tab === 'resumen' && <ResumenBon {...ctx} />}
                {tab === 'dia' && <DiaBon {...ctx} />}
                {tab === 'parejas' && <ParejasBon {...ctx} />}
                {tab === 'asistencia' && <AsistenciaBon {...ctx} />}
                {tab === 'calidad' && <CalidadBon {...ctx} />}
                {tab === 'extras' && <ExtrasBon {...ctx} />}
                {tab === 'personas' && <PersonasBon {...ctx} />}
                {tab === 'liquidacion' && <LiquidacionBon {...ctx} />}
                {tab === 'parametros' && <ParametrosBon {...ctx} />}
                {tab === 'cortes' && <CortesBon {...ctx} />}
              </>
            )}
          </>
        )}
      </div>
    </>
  );
}
