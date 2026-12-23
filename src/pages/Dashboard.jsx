import { useEffect, useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { useSesion } from '../lib/useSesion';
import { puedeEditar } from '../lib/roles';
import PageHeader from '../components/PageHeader';
import { getConfig, getHistorico, getActual, getMetaDia, getTendenciaHistorico, getUltimaFechaHistorico, getDescansosDiariosRango } from '../lib/db';
import { agregarTurnoActualPorPersona } from '../lib/calculos';
import { supabaseConfigurado } from '../lib/supabaseClient';
const TendenciaTallosChart = lazy(() => import('../components/charts/TendenciaTallosChart'));
const EstadoDonutChart = lazy(() => import('../components/charts/EstadoDonutChart'));
import DashboardCarrusel from '../components/DashboardCarrusel';
import ModoPresentacion from '../components/ModoPresentacion';
import { entrarPantallaCompleta, salirPantallaCompleta } from '../lib/pantallaCompleta';
import ClasificacionLineasDashboard from '../components/ClasificacionLineasDashboard';
import FormadoresLineasPanel from '../components/FormadoresLineasPanel';
import AvanceEsperado from '../components/AvanceEsperado';
import { useRealtimeRefresco } from '../lib/useRealtimeRefresco';
import { fechaLocalISO } from '../lib/clasificacionCalculos';
import DockEscenas from '../components/DockEscenas';
import PresentacionSegura from '../components/presentacion/PresentacionSegura';
import { debeRetomarPresentacion, marcarPresentacion } from '../lib/presentacionEstado';
import Diferido from '../components/Diferido';
import SaludoDia from '../components/SaludoDia';
import { TarjetasEsqueleto } from '../components/Estados';
import NumeroAnimado from '../components/NumeroAnimado';
import CaraTurno from '../identidad/CaraTurno';
import ResumenVivo from '../identidad/criaturas/ResumenVivo';
import ProduccionAcumulada from '../components/ProduccionAcumulada';
import { textoHora } from '../lib/horario';
function hoyISO() {
  return fechaLocalISO();
}
function emojiCumplimiento(pct) {
  if (pct >= 100) return { icono: null, texto: '¡Meta alcanzada!' };
  if (pct >= 60) return { icono: null, texto: 'Vamos bien, sigue así' };
  if (pct >= 30) return { icono: null, texto: 'A mitad de camino' };
  return { icono: null, texto: 'Falta bastante para la meta' };
}
function colorProgreso(pct) {
  if (pct >= 100) return '#22C55E';
  if (pct >= 60) return '#84CC16';
  if (pct >= 30) return '#F59E0B';
  return '#EF4444';
}

export default function Dashboard() {
  const { sesion } = useSesion();                // quien solo visualiza (Supervisor, Formador) no ve el botón de subir
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);
  const [tendencia, setTendencia] = useState({
    categorias: [],
    valores: []
  });
  const [metaHoy, setMetaHoy] = useState(0);
  const [metaTablaLista, setMetaTablaLista] = useState(true);
  const [personasParaDona, setPersonasParaDona] = useState([]);
  const [carruselHoy, setCarruselHoy] = useState([]);
  const [carruselAyer, setCarruselAyer] = useState([]);
  const [horasTurno, setHorasTurno] = useState([]);
  const [fechaHistoricoMostrado, setFechaHistoricoMostrado] = useState(null);
  const [presentando, setPresentando] = useState(() => debeRetomarPresentacion());          // si la página se recargó con la presentación abierta (una actualización), se retoma sola

  const [tickTiempoReal, setTickTiempoReal] = useState(0);
  useRealtimeRefresco(['rendimiento_historico', 'rendimiento_actual', 'metas_diarias', 'configuracion'], () => setTickTiempoReal(t => t + 1));
  const hoy = hoyISO();
  useEffect(() => {
    let activo = true;
    async function cargarDashboard() {
      setCargando(true);
      try {
        const cfg = await getConfig();
        const {
          meta,
          tablaLista
        } = await getMetaDia(hoy);
        // El Turno Actual se REINICIA cada día: solo cuenta lo cargado con la fecha de hoy.
        const turnoActual = (await getActual({})).filter(r => r.fecha === hoy);
        const descansosPorFechaHoy = await getDescansosDiariosRango([hoy], 'actual');
        // Muestra el último día registrado en el Histórico, no "ayer" fijo —
        // si el domingo no se trabaja, el pendiente por revisar sigue siendo el sábado.
        const ultimaFecha = await getUltimaFechaHistorico();
        if (activo) setFechaHistoricoMostrado(ultimaFecha);
        const historicoAyer = ultimaFecha ? await getHistorico({
          fecha: ultimaFecha
        }) : [];
        getTendenciaHistorico().then(r => {
          if (activo) setTendencia(r);
        }).catch(() => {});
        const totalTallosActual = turnoActual.reduce((s, r) => s + (r.total_tallos || 0), 0);
        const personasActual = new Set(turnoActual.map(r => r.colaborador_id)).size;
        const cumplimientoActual = meta > 0 ? Math.round(totalTallosActual / meta * 100) : 0;
        const promedioPersonaActual = personasActual > 0 ? Math.round(totalTallosActual / personasActual) : 0;
        const rendimientoPromedioActual = turnoActual.length > 0 ? Math.round(turnoActual.reduce((s, r) => s + (r.rendimiento || 0), 0) / turnoActual.length) : 0;
        const totalTallosAyer = historicoAyer.reduce((s, r) => s + (r.total_tallos || 0), 0);
        const personasAyer = historicoAyer.length;
        const conRendAyer = historicoAyer.filter(r => r.rendimiento > 0);
        const rendimientoPromedioAyer = conRendAyer.length > 0 ? Math.round(conRendAyer.reduce((s, r) => s + r.rendimiento, 0) / conRendAyer.length) : 0;
        if (!activo) return;
        setMetaHoy(Number(meta) || 0);
        setMetaTablaLista(tablaLista);
        setPersonasParaDona(agregarTurnoActualPorPersona(turnoActual, cfg.descansosActivosActual ? cfg.descansosActual : [], descansosPorFechaHoy).map(p => ({
          colaborador_id: p.colaborador_id,
          colaborador: p.colaborador,
          promedioRend: p.rendimiento
        })));
        setCarruselHoy(agregarTurnoActualPorPersona(turnoActual, cfg.descansosActivosActual ? cfg.descansosActual : [], descansosPorFechaHoy).sort((a, b) => b.rendimiento - a.rendimiento));
        setCarruselAyer([...historicoAyer].sort((a, b) => (b.rendimiento || 0) - (a.rendimiento || 0)));
        const porHora = new Map();
        for (const r of turnoActual) { const h = String(r.hora_fin || '').slice(0, 5) || 'Sin hora'; const o = porHora.get(h) || { hora: h, tallos: 0, ids: new Set(), sr: 0, n: 0 }; o.tallos += r.total_tallos || 0; o.ids.add(r.colaborador_id); o.sr += r.rendimiento || r.rend_tallos || 0; o.n += 1; porHora.set(h, o); }
        setHorasTurno([...porHora.values()].sort((a, b) => (a.hora < b.hora ? 1 : -1)).map(o => ({ hora: o.hora, tallos: o.tallos, mesas: o.ids.size, rend: o.n ? Math.round(o.sr / o.n) : 0 })));
        setStats({
          cfg,
          actual: {
            totalTallos: totalTallosActual,
            personas: personasActual,
            cumplimiento: cumplimientoActual,
            promedioPersona: promedioPersonaActual,
            rendimientoPromedio: rendimientoPromedioActual,
            bloques: turnoActual.length,
            horaTurno: turnoActual.reduce((m, r) => { const x = String(r.hora_fin || '').slice(0, 5); return x > m ? x : m; }, '') || null
          },
          ayer: {
            totalTallos: totalTallosAyer,
            personas: personasAyer,
            rendimientoPromedio: rendimientoPromedioAyer
          }
        });
      } catch (e) {
        if (activo) setError(e.message);
      } finally {
        if (activo) setCargando(false);
      }
    }
    cargarDashboard();
    return () => {
      activo = false;
    };
  }, [hoy, tickTiempoReal]);
  return <>
      <PageHeader title="Dashboard Ejecutivo" subtitle="Resumen general de producción, en tiempo real desde el Turno Actual.">
        <button className="btn-secondary" data-agua=".topbar" data-agua-fuerza="0.25" onClick={() => { entrarPantallaCompleta(); marcarPresentacion(true); setPresentando(true); }}>
          <i className="fa-solid fa-expand"></i> Presentar
        </button>
        {puedeEditar(sesion) && <Link to="/rendimientos" className="btn-primary" data-agua=".topbar" data-agua-fuerza="0.3">
          <i className="fa-solid fa-upload"></i> Subir Reporte Boncheo
        </Link>}
      </PageHeader>

      <div className="page">
        {!supabaseConfigurado && <div className="alert warn">
            <i className="fa-solid fa-triangle-exclamation"></i>
            Supabase no está configurado. Copia <code>.env.example</code> a <code>.env</code> con las credenciales de tu proyecto "tm-control" y reinicia la app. Ver MANUAL.md.
          </div>}
        {error && <div className="alert err"><i className="fa-solid fa-circle-exclamation"></i> {error}</div>}
        {cargando && <TarjetasEsqueleto />}

        {stats && <>
            <DockEscenas secciones={[
              { id: 'sec-turno', etiqueta: 'Turno actual', icono: 'fa-bolt' },
              { id: 'sec-historico', etiqueta: 'Último histórico', icono: 'fa-calendar-days' },
              { id: 'sec-clasificacion', etiqueta: 'Clasificación y formadores', icono: 'fa-boxes-stacked' },
              { id: 'sec-graficas', etiqueta: 'Visualizaciones', icono: 'fa-chart-simple' }
            ]} />
            <SaludoDia tallos={stats.actual.totalTallos} cumplimiento={stats.actual.cumplimiento} meta={metaHoy} bloques={stats.actual.bloques} />
            {!metaTablaLista && <div className="alert warn">
                <i className="fa-solid fa-triangle-exclamation"></i>
                Falta crear la tabla "metas_diarias" en Supabase — corre <code>supabase/migracion_metas_diarias.sql</code>. Mientras tanto se usa el valor por defecto de Configuración.
              </div>}

            <h3 id="sec-turno" className="dashboard-section-title"><i className="fa-solid fa-bolt"></i> Turno Actual (en vivo, {stats.actual.bloques} bloques cargados)</h3>
            <section className="cards">
              <div className="card"><div className="icon"><i className="fa-solid fa-users"></i></div>
                <div><span>Mesas Activas</span><h2><NumeroAnimado valor={stats.actual.personas} /></h2><small>{hoy}</small></div></div>
              <div className="card"><div className="icon"><i className="fa-solid fa-seedling"></i></div>
                <div><span>Total Tallos</span><h2><NumeroAnimado valor={stats.actual.totalTallos} /></h2><small title="Hora de los datos: hasta dónde llega la última carga del turno">{stats.actual.horaTurno ? <><i className="fa-solid fa-clock"></i> {textoHora(stats.actual.horaTurno)}</> : 'Sin cargas hoy'}</small></div></div>
              <div className="card acento-oro"><div className="icon"><i className="fa-solid fa-gauge-high"></i></div>
                <div><span>Rendimiento Promedio</span><h2><NumeroAnimado valor={stats.actual.rendimientoPromedio} /></h2><small>tallos/hora real</small>
                  <div className="tc-medidor" style={{ '--p': Math.min(100, Math.round((Number(stats.actual.rendimientoPromedio) || 0) / Math.max(1, Number(stats.cfg.metaHora) || 1) * 100)) }}><i></i><b style={{ left: '100%' }}></b></div>
                  <small className="tc-nota">Meta por hora: {stats.cfg.metaHora} · {Math.round((Number(stats.actual.rendimientoPromedio) || 0) / Math.max(1, Number(stats.cfg.metaHora) || 1) * 100)}% de la meta</small></div></div>
              <div className="card acento-azul"><div className="icon"><i className="fa-solid fa-chart-line"></i></div>
                <div><span>Cumplimiento</span><h2><NumeroAnimado valor={stats.actual.cumplimiento} formato={n => `${n}%`} /></h2><small>Meta de hoy: {metaHoy.toLocaleString()}</small></div></div>
            </section>

            <section className="performance-summary pv">
              <header className="pv-cab">
                <span className="pv-vivo"><i></i> En vivo</span>
                <h2>Producción del Turno Actual</h2>
                <span className="pv-bloques">{stats.actual.bloques} bloques cargados</span>
              </header>
              <div className="pv-cuerpo">
                <div className="pv-estado" title={emojiCumplimiento(stats.actual.cumplimiento).texto}>
                  <div className="pv-anillo">
                    <svg viewBox="0 0 120 120" aria-hidden="true">
                      <circle className="pv-pista" cx="60" cy="60" r="54" />
                      <circle className="pv-arco" cx="60" cy="60" r="54" pathLength="100" strokeDasharray={`${Math.min(Number(stats.actual.cumplimiento) || 0, 100)} 100`} style={{ stroke: colorProgreso(stats.actual.cumplimiento) }} />
                      {[0, 25, 50, 75].map(g => <line key={g} className="pv-marca" x1="60" y1="2" x2="60" y2="8" transform={`rotate(${g * 3.6} 60 60)`} />)}
                    </svg>
                    <b className="pv-pct-centro" style={{ color: colorProgreso(stats.actual.cumplimiento) }}>{stats.actual.cumplimiento}<small>%</small></b>
                  </div>
                  <span className="pv-texto">{emojiCumplimiento(stats.actual.cumplimiento).texto}</span>
                </div>
                <div className="pv-centro">
                  <div className="summary-stat-principal">
                    <span className="summary-stat-numero">{stats.actual.totalTallos.toLocaleString()}</span>
                    <span className="summary-stat-de">de</span>
                    <span className="summary-stat-meta">{metaHoy.toLocaleString()}</span>
                    <span className="summary-stat-unidad">tallos</span>
                  </div>
                  <div className="pv-barra" style={{ '--p': Math.min(Number(stats.actual.cumplimiento) || 0, 100) }}>
                  <div className="pv-carril" aria-hidden="true">
                    <div className="pv-relleno" style={{ width: `${Math.min(Number(stats.actual.cumplimiento) || 0, 100)}%`, background: colorProgreso(stats.actual.cumplimiento) }}></div>
                    {[25, 50, 75].map(g => <i key={g} className="pv-hito" style={{ left: `${g}%` }}><em>{g}</em></i>)}
                  </div>
                  <div className="pv-cara" aria-hidden="true"><CaraTurno pct={stats.actual.cumplimiento} size={60} /></div>
                  </div>
                  <p className="progress-faltan pv-faltan">
                    {stats.actual.cumplimiento >= 100
                      ? `¡Meta superada por ${(stats.actual.totalTallos - metaHoy).toLocaleString()} tallos!`
                      : `Faltan ${Math.max(0, metaHoy - stats.actual.totalTallos).toLocaleString()} tallos para la meta`}
                  </p>
                  <p className="summary-nota">
                    <i className="fa-solid fa-circle-info"></i> La meta de hoy se define en <Link to="/configuracion">Configuración</Link>.
                  </p>
                </div>
              <ResumenVivo items={[
                { k: 'meta', icono: 'fa-bullseye', etiqueta: 'Meta de hoy', valor: metaHoy.toLocaleString(), corto: metaHoy.toLocaleString(), nota: 'tallos esperados en el día' },
                { k: 'persona', icono: 'fa-user-group', etiqueta: 'Tallos / persona', valor: stats.actual.promedioPersona.toLocaleString(), corto: stats.actual.promedioPersona.toLocaleString(), nota: 'promedio del turno hasta ahora' },
                { k: 'faltan', icono: 'fa-flag-checkered', etiqueta: stats.actual.cumplimiento >= 100 ? 'Superado por' : 'Faltan para la meta', valor: Math.abs(metaHoy - stats.actual.totalTallos).toLocaleString(), corto: Math.abs(metaHoy - stats.actual.totalTallos).toLocaleString(), nota: stats.actual.cumplimiento >= 100 ? 'tallos por encima de la meta' : 'tallos por producir hoy' },
                { k: 'hora', icono: 'fa-stopwatch', etiqueta: 'Meta / hora', valor: String(stats.cfg.metaHora), corto: String(stats.cfg.metaHora), nota: 'tallos por hora esperados' }
              ]} />
              </div>
            </section>


            <ProduccionAcumulada horas={horasTurno} metaHoy={metaHoy} />

            {stats.actual.bloques === 0 && <div className="alert warn">
                <i className="fa-solid fa-triangle-exclamation"></i>
                Todavía no se ha cargado el Turno Actual de hoy ({hoy.split('-').reverse().join('/')}). Esta sección <strong>se reinicia cada día</strong>. Ve a <Link to="/rendimientos" style={{
            fontWeight: 700,
            textDecoration: 'underline'
          }}>Rendimientos</Link> y sube el Reporte Consolidado Boncheo (opción "Turno actual").
              </div>}

            <h3 id="sec-historico" className="dashboard-section-title"><i className="fa-solid fa-calendar-days"></i> Último Histórico registrado {fechaHistoricoMostrado ? `(${fechaHistoricoMostrado})` : ''}</h3>
            <section className="cards">
              <div className="card"><div className="icon"><i className="fa-solid fa-users"></i></div>
                <div><span>Mesas Activas</span><h2><NumeroAnimado valor={stats.actual.personas} /></h2><small>{hoy}</small></div></div>
              <div className="card"><div className="icon"><i className="fa-solid fa-seedling"></i></div>
                <div><span>Total Tallos</span><h2><NumeroAnimado valor={stats.actual.totalTallos} /></h2><small title="Hora de los datos: hasta dónde llega la última carga del turno">{stats.actual.horaTurno ? <><i className="fa-solid fa-clock"></i> {textoHora(stats.actual.horaTurno)}</> : 'Sin cargas hoy'}</small></div></div>
              <div className="card acento-oro"><div className="icon"><i className="fa-solid fa-gauge-high"></i></div>
                <div><span>Rendimiento Promedio</span><h2><NumeroAnimado valor={stats.actual.rendimientoPromedio} /></h2><small>tallos/hora real</small></div></div>
              <div className="card acento-azul"><div className="icon"><i className="fa-solid fa-chart-line"></i></div>
                <div><span>Cumplimiento</span><h2><NumeroAnimado valor={stats.actual.cumplimiento} formato={n => `${n}%`} /></h2><small>Meta de hoy: {metaHoy.toLocaleString()}</small></div></div>
            </section>

            {stats.ayer.personas === 0 && <div className="alert warn">
                <i className="fa-solid fa-triangle-exclamation"></i>
                Todavía no hay ningún día guardado en el Histórico. Sube un Excel en <Link to="/rendimientos" style={{
            fontWeight: 700,
            textDecoration: 'underline'
          }}>Rendimientos</Link> (opción "Histórico").
              </div>}

            <Diferido orden={1} alto={520}><DashboardCarrusel personasHoy={carruselHoy} personasAyer={carruselAyer} metaHora={stats.cfg.metaHora} fechaHistorico={fechaHistoricoMostrado} /></Diferido>

            <h3 id="sec-clasificacion" className="dashboard-section-title"><i className="fa-solid fa-boxes-stacked"></i> Clasificación y formadores</h3>
            <Diferido orden={2} alto={220}><AvanceEsperado metaHora={stats.cfg.metaHora} hoy={hoy} /></Diferido>
            <Diferido orden={3} alto={300}><ClasificacionLineasDashboard /></Diferido>
            <Diferido orden={4} alto={300}><FormadoresLineasPanel metaHora={stats.cfg.metaHora} /></Diferido>

            <h3 id="sec-graficas" className="dashboard-section-title"><i className="fa-solid fa-chart-simple"></i> Visualizaciones</h3>
            <Diferido orden={5} alto={380}>
            <div className="dashboard-charts-grid">
              <section className="panel">
                <div className="panel-header">
                  <div>
                    <h2><i className="fa-solid fa-chart-area" style={{
                    color: 'var(--primary)',
                    marginRight: 8
                  }}></i>Tendencia de Producción</h2>
                    <p>Total de tallos por día, del mes en curso.</p>
                  </div>
                </div>
                <Suspense fallback={<p style={{
              color: 'var(--gray)',
              fontSize: 12.5
            }}>Cargando gráfica...</p>}>
                  <TendenciaTallosChart categorias={tendencia.categorias} valores={tendencia.valores} />
                </Suspense>
              </section>

              <section className="panel">
                <div className="panel-header">
                  <div>
                    <h2><i className="fa-solid fa-chart-pie" style={{
                    color: 'var(--primary)',
                    marginRight: 8
                  }}></i>Estado del Turno Actual</h2>
                    <p>Distribución del personal por nivel de desempeño, ahora mismo.</p>
                  </div>
                </div>
                <Suspense fallback={<p style={{
              color: 'var(--gray)',
              fontSize: 12.5
            }}>Cargando gráfica...</p>}>
                  <EstadoDonutChart lista={personasParaDona} metaHora={stats.cfg.metaHora} />
                </Suspense>
              </section>
            </div>
            </Diferido>
          </>}
      </div>
      {presentando && stats && (
        <PresentacionSegura><ModoPresentacion
          ranking={carruselHoy}
          metaHora={stats.cfg.metaHora}
          totalTallos={stats.actual.totalTallos}
          metaHoy={metaHoy}
          cumplimiento={stats.actual.cumplimiento}
          horaTurno={stats.actual.horaTurno}
          onCerrar={() => { marcarPresentacion(false); salirPantallaCompleta(); setPresentando(false); }}
        /></PresentacionSegura>
      )}
    </>;
}
