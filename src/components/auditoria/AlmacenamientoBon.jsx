import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSesion } from '../../lib/useSesion';
import { almacenamientoBon } from '../../lib/bonificaciones/baseBon';
import { estimarEspacioBon, nombreBon } from '../../lib/espacioBon';
import { VistaEspacio } from './EstimacionEspacio';

const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const COLORES = ['var(--primary)', 'var(--gold)', '#2b6f9e', '#c0392b', '#6b7f73', '#8e5bb0', '#b9c4bd'];
const mb = b => (b / 1048576).toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Auditoría → espacio que usa la SEGUNDA base (la de Bonificaciones) y qué tabla ocupa cuánto. Solo Administrador e Ingeniero. */
export default function AlmacenamientoBon({ limiteMB }) {
  const { sesion } = useSesion();
  const [d, setD] = useState(null), [error, setError] = useState(''), [cargando, setCargando] = useState(true);
  const visible = ['administrador', 'ingeniero'].includes(sesion?.rol);
  const cargar = useCallback(async () => {
    setCargando(true); setError('');
    const r = await almacenamientoBon();
    if (r.error) { setError(r.error.message); setD(null); } else setD(r.data);
    setCargando(false);
  }, []);
  useEffect(() => { if (visible) cargar(); }, [visible, cargar]);
  const ir = useNavigate();
  const est = useMemo(() => (d ? estimarEspacioBon(d, { hoy: hoyISO(), limiteMB: limiteMB || 500 }) : null), [d, limiteMB]);
  if (!visible) return null;
  const usado = Number(d?.usado_mb) || 0, limite = limiteMB || 500, pct = Math.min(100, Math.round((usado / limite) * 1000) / 10);
  const tablas = (d?.tablas || []).map(t => ({ ...t, bytes: Number(t.bytes) || 0, filas: Number(t.filas) || 0 }));
  const totalTablas = tablas.reduce((s, t) => s + t.bytes, 0);
  return (
    <>
    <section className="panel">
      <div className="panel-header">
        <div>
          <h2><i className="fa-solid fa-database" style={{ color: 'var(--gold)', marginRight: 8 }}></i>Almacenamiento de Bonificaciones</h2>
          <p>Espacio real usado en la <b>otra</b> base de datos (la de Bonificaciones), contra el límite de su plan.</p>
        </div>
        <button className="btn-secondary" onClick={cargar} disabled={cargando}><i className={`fa-solid ${cargando ? 'fa-spinner fa-spin' : 'fa-rotate'}`}></i> Actualizar</button>
      </div>
      {cargando && !d && <p style={{ color: 'var(--gray)' }}>Calculando...</p>}
      {error && <div className="alert warn"><i className="fa-solid fa-circle-info"></i> {error}</div>}
      {d && <>
        <div className="almacenamiento-barra-track"><div className={`almacenamiento-barra-fill ${pct >= 90 ? 'critico' : pct >= 70 ? 'advertencia' : ''}`} style={{ width: `${pct}%` }}></div></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, color: 'var(--gray)' }}>
          <span><strong style={{ color: 'var(--text)' }}>{usado.toLocaleString('es-CO')} MB</strong> usados</span>
          <span>{pct.toLocaleString('es-CO')}% de {limite.toLocaleString('es-CO')} MB</span>
        </div>
        {pct >= 90 && <div className="alert err"><i className="fa-solid fa-triangle-exclamation"></i> La base de Bonificaciones va en {pct}%: te acercas al límite.</div>}
        {tablas.length > 0 && <>
          <div style={{ display: 'flex', height: 12, borderRadius: 8, overflow: 'hidden', margin: '14px 0 8px', background: 'var(--border)' }} aria-hidden="true">
            {tablas.filter(t => t.bytes > 0).map((t, i) => <span key={t.tabla} title={`${nombreBon(t.tabla)}: ${mb(t.bytes)} MB`} style={{ width: `${(t.bytes / (limite * 1048576)) * 100}%`, background: COLORES[i % COLORES.length] }}></span>)}
          </div>
          <div className="table-scroll"><table>
            <thead><tr><th>Tabla</th><th>Filas (aprox.)</th><th>Espacio</th><th>% de lo que ocupan las tablas</th></tr></thead>
            <tbody>{tablas.map((t, i) => <tr key={t.tabla}>
              <td><i className="fa-solid fa-square" style={{ color: COLORES[i % COLORES.length], marginRight: 8, fontSize: 11 }}></i>{nombreBon(t.tabla)}</td>
              <td>{t.filas.toLocaleString('es-CO')}</td><td>{mb(t.bytes)} MB</td><td>{totalTablas ? Math.round((t.bytes / totalTablas) * 100) : 0} %</td>
            </tr>)}</tbody>
          </table></div>
        </>}
        <p style={{ fontSize: 11, color: 'var(--gray)' }}>El número grande incluye lo que Supabase guarda de sistema en cualquier base (unos 7–10 MB aunque esté vacía). El límite es el mismo de la base principal (500 MB en el plan gratuito).</p>
      </>}
    </section>
    {est && (est.sinRitmo
      ? <section className="panel esp"><div className="panel-header"><div><h2><i className="fa-solid fa-hourglass-half" style={{ color: 'var(--primary)', marginRight: 8 }}></i>¿Cuándo se llena la base de Bonificaciones?</h2>
          <p>Para calcularlo con el ritmo real de datos nuevos falta correr la versión nueva de <b>supabase/bonificaciones_almacenamiento.sql</b> en la base de <b>BONIFICACIONES</b> (no en la principal).</p></div></div></section>
      : <VistaEspacio p={est.proyeccion} consejos={est.consejos} ir={ir} titulo="¿Cuándo se llena la base de Bonificaciones?" aria="Estimación de espacio de Bonificaciones"
          nota="Se calcula con el ritmo real de datos nuevos de los últimos 60 días en la base de Bonificaciones (temporadas, formación, empaque e indirectos)." />)}
    </>
  );
}