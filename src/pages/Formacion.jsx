import GuiaVideo from '../components/GuiaVideo';
import { contienePalabras } from '../lib/personasUtil';
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams, Navigate } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import { EstadoVacio, BloqueCargando } from '../components/Estados';
import { useSesion } from '../lib/useSesion';
import { useTemporada } from '../lib/temporada';
import { puedeEditar } from '../lib/roles';
import { listarPersonasModulo } from '../lib/db';
import { listarFormadoras, listarLineas } from '../lib/lineas';
import { mesaVisible } from '../lib/mesa';
import { listarFormaciones, cargarAnalisis, analizarFormacion, datosIngreso, cargarCalidad, grupoDe, SEMAFORO, hoyISO, fLarga } from '../lib/formacion';
import ResumenForm from '../components/formacion/ResumenForm';
import AsignarForm from '../components/formacion/AsignarForm';
import DetalleForm from '../components/formacion/DetalleForm';
import PlanHoy from '../components/formacion/PlanForm';
const RutaForm = lazy(() => import('../components/formacion/RutaForm'));
const MaterialForm = lazy(() => import('../components/formacion/MaterialForm'));
const GuiaLectura = lazy(() => import('../components/formacion/academia/GuiaLectura'));
const EscuelaForm = lazy(() => import('../components/formacion/academia/EscuelaForm'));
const RecetasRamos = lazy(() => import('./Ramos').then(m => ({ default: m.RecetasRamos })));
import '../styles/formacion.css';

const ControlFormador = lazy(() => import('../components/formacion/ControlFormador'));
const CalidadForm = lazy(() => import('../components/formacion/CalidadForm'));
const CurvaAprendizaje = lazy(() => import('../components/colaborador/CurvaAprendizaje'));
const FichaCurvaEsperada = lazy(() => import('../components/FichaCurvaEsperada'));   // v1.70.2
const TABS = [['resumen', 'Seguimiento', 'fa-gauge'], ['matriz', 'Control por formador', 'fa-table'], ['plan', 'Plan de hoy', 'fa-list-check'], ['asignar', 'Personas en formación', 'fa-user-plus'], ['curva', 'Curva de aprendizaje', 'fa-chart-line'], ['aprende', 'Dojos', 'fa-graduation-cap'], ['guia', 'Guía de lectura', 'fa-book-open'], ['ramos', 'Recetas de ramos', 'fa-seedling'], ['ruta', 'Ruta de formación', 'fa-route'], ['material', 'Material', 'fa-image']];
const SIN_FILTROS = ['curva', 'aprende', 'guia', 'ramos', 'ruta', 'material'];
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const restar = (iso, d) => { const x = new Date(`${iso}T12:00:00Z`); x.setUTCDate(x.getUTCDate() - d); return x.toISOString().slice(0, 10); };

/**
 * FORMACIÓN (solo con temporada activa). Personas asignadas a formación por sus primeros días (10 por defecto) con su formadora y línea:
 * cómo les va CADA DÍA contra lo esperado de la Curva de aprendizaje, quién va en riesgo, quién ya llegó al estándar y qué decidir.
 * Filtros: formadora, línea, persona, proceso y estado. La Curva de aprendizaje (antes en el TIC) vive aquí.
 */
export default function Formacion() {
  const { sesion } = useSesion();
  const { temporada } = useTemporada();
  const editar = puedeEditar(sesion);
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(t => t[0] === params.get('vista')) ? params.get('vista') : 'resumen';
  const irA = (v, extra = {}) => { const n = { ...Object.fromEntries(params) }; if (v === 'resumen') delete n.vista; else n.vista = v; Object.assign(n, extra); setParams(n, { replace: true }); };

  const [personas, setPersonas] = useState([]);
  const [formadoras, setFormadoras] = useState([]);
  const [lineas, setLineas] = useState([]);
  const [lista, setLista] = useState(null);           // { filas, sinTabla }
  const [base, setBase] = useState(null);
  const [avance, setAvance] = useState('');
  const [error, setError] = useState('');
  const [filtro, setFiltro] = useState({ formadora: '', grupo: '', linea: '', persona: '', proceso: '', estado: 'curso' });
  const [detalle, setDetalle] = useState(null);       // id de formación abierta en el panel
  const [calidad, setCalidad] = useState(null);       // v1.66.0 · { porPersona, sinPermiso, sinBase } (la de Bonificaciones; se lee, no se copia)

  const recargar = useCallback(async () => {
    setError('');
    try {
      const [ps, fs, ls, fm] = await Promise.all([listarPersonasModulo(), listarFormadoras().catch(() => []), listarLineas().catch(() => []), listarFormaciones()]);
      setPersonas(ps); setFormadoras(fs); setLineas(ls); setLista(fm);
      // se analizan las abiertas y las cerradas de los últimos 120 días (para comparar formadoras y ver resultados)
      const desde = restar(hoyISO(), 120);
      const analizar = fm.filas.filter(f => f.fecha_inicio && (f.estado === 'formacion' || String(f.fecha_inicio) >= desde));   // v1.66: la etapa de flor nacional (sin fecha de formación) no se analiza
      setAvance('Leyendo el rendimiento…');
      setBase({ ...(await cargarAnalisis(analizar, ps, setAvance)), ids: new Set(analizar.map(f => f.id)) });
    } catch (e) { setError(e.message || 'No se pudo leer la formación.'); } finally { setAvance(''); }
  }, []);
  useEffect(() => { if (temporada) recargar(); }, [temporada, recargar]);
  // v1.66.0 · Calidad: se lee después de lo demás (no frena la pantalla); si falla, el resto sigue igual
  const recargarCalidad = useCallback(async () => {
    if (!temporada || !lista) return;
    try { setCalidad(await cargarCalidad(temporada, lista.filas.filter(f => f.estado === 'formacion' || f.estado === 'nacional' || (base?.ids.has(f.id))).map(f => f.persona_id), base?.parejas)); }
    catch { setCalidad({ porPersona: new Map(), sinPermiso: false, sinBase: true }); }
  }, [temporada, lista, base]);
  useEffect(() => { if (base) recargarCalidad(); }, [base, recargarCalidad]);

  const porId = useMemo(() => new Map(personas.map(p => [Number(p.id), p])), [personas]);
  const nombreFormadora = useMemo(() => new Map(formadoras.map(f => [Number(f.id), f.nombre])), [formadoras]);
  const nombreLinea = useMemo(() => new Map(lineas.map(l => [Number(l.id), l.nombre])), [lineas]);

  const todos = useMemo(() => {
    if (!lista || !base) return [];
    return lista.filas.filter(f => base.ids.has(f.id)).map(f => {
      const a = analizarFormacion(f, base), p = porId.get(Number(f.persona_id));
      return { ...a, persona: p || { id: f.persona_id, nombre: `Código ${f.persona_id}` }, formadora: nombreFormadora.get(Number(f.formadora_id)) || 'Sin formador', linea: nombreLinea.get(Number(f.linea_id)) || 'Sin línea' };
    });
  }, [lista, base, porId, nombreFormadora, nombreLinea]);

  // v1.66.0 · Etapa de flor nacional: ya ingresaron, todavía no cuentan en Formación (solo información)
  const nacional = useMemo(() => {
    if (!lista) return [];
    const hoy = hoyISO();
    return lista.filas.filter(f => f.estado === 'nacional').map(f => ({ f, ...datosIngreso(f, hoy), persona: porId.get(Number(f.persona_id)) || { id: f.persona_id, nombre: `Código ${f.persona_id}` },
      formadora: nombreFormadora.get(Number(f.formadora_id)) || 'Sin formador', linea: nombreLinea.get(Number(f.linea_id)) || 'Sin línea' }))
      .sort((a, b) => String(a.ingreso).localeCompare(String(b.ingreso)) || a.persona.nombre.localeCompare(b.persona.nombre));
  }, [lista, porId, nombreFormadora, nombreLinea]);

  // v1.67.0 · GRUPOS: las personas que se pusieron en formación el mismo día (por formador, si hay uno elegido)
  const grupos = useMemo(() => {
    const m = new Map();
    for (const a of todos) {
      if (filtro.formadora && String(a.f.formadora_id || '') !== filtro.formadora) continue;
      if (filtro.estado === 'curso' ? a.f.estado !== 'formacion' : filtro.estado === 'cerradas' ? a.f.estado === 'formacion' : false) continue;
      const k = grupoDe(a.f); m.set(k, (m.get(k) || 0) + 1);
    }
    for (const x of filtro.estado === 'cerradas' ? [] : nacional) { if (filtro.formadora && String(x.f.formadora_id || '') !== filtro.formadora) continue; const k = grupoDe(x.f); m.set(k, (m.get(k) || 0) + 1); }
    return [...m].sort((x, y) => y[0].localeCompare(x[0]));
  }, [todos, nacional, filtro.formadora, filtro.estado]);

  const nacionalVisibles = useMemo(() => {
    if (filtro.estado === 'cerradas') return [];
    const q = norm(filtro.persona.trim());
    return nacional.filter(x => (!filtro.formadora || String(x.f.formadora_id || '') === filtro.formadora) && (!filtro.grupo || grupoDe(x.f) === filtro.grupo)
      && (!filtro.linea || String(x.f.linea_id || '') === filtro.linea) && (!filtro.proceso || x.f.proceso === filtro.proceso) && (!q || norm(x.persona.nombre).includes(q)));
  }, [nacional, filtro]);

  const visibles = useMemo(() => {
    // Persona: por nombre (sin importar tildes), código de empleado, ID o mesa («m5», «mesa 5» o «5»)
    const q = norm(filtro.persona.trim());
    const qMesa = (q.match(/^(?:m|mesa)\s*(\d+)$/) || [])[1];
    const coincide = p => !q || contienePalabras(p.nombre, q) || String(p.codigo_empleado || '').includes(q) || String(p.id) === q || String(p.id).includes(q) && q.length >= 3
      || (qMesa ? String(mesaVisible(p.mesa) ?? '') === qMesa : /^\d{1,3}$/.test(q) && String(mesaVisible(p.mesa) ?? '') === q);
    return todos.filter(a => (!filtro.formadora || String(a.f.formadora_id || '') === filtro.formadora)
      && (!filtro.grupo || grupoDe(a.f) === filtro.grupo)
      && (!filtro.linea || String(a.f.linea_id || '') === filtro.linea)
      && (!filtro.proceso || a.f.proceso === filtro.proceso)
      && (filtro.estado === 'todas' || (filtro.estado === 'curso' ? a.f.estado === 'formacion' : a.f.estado !== 'formacion'))
      && coincide(a.persona))
      .sort((x, y) => SEMAFORO[x.semaforo].orden - SEMAFORO[y.semaforo].orden || x.persona.nombre.localeCompare(y.persona.nombre));
  }, [todos, filtro]);

  // v1.70.0 · ?abrir=<id de formación> (desde el tablero de formadores) abre su seguimiento al cargar
  useEffect(() => {
    const ab = params.get('abrir'); if (!ab || !todos.length) return;
    if (todos.some(a => String(a.f.id) === ab)) setDetalle(todos.find(a => String(a.f.id) === ab).f.id);
    const n = { ...Object.fromEntries(params) }; delete n.abrir; setParams(n, { replace: true });
  }, [todos]); // eslint-disable-line react-hooks/exhaustive-deps
  const abierto = detalle != null ? todos.find(a => a.f.id === detalle) : null;
  const personaCurva = params.get('id') ? porId.get(Number(params.get('id'))) || null : null;
  const agregarPersonaLocal = p => setPersonas(l => (l.some(x => Number(x.id) === Number(p.id)) ? l : [...l, p]));   // v1.67.1 · persona nueva creada desde Formación
  const ctx = { sesion, editar, agregarPersonaLocal, temporada, nacional, calidad, recargarCalidad, personas, formadoras, lineas, recargar, abrir: setDetalle, irA, nombreFormadora, nombreLinea, hayDevoluciones: !!base?.hayDevoluciones, curva: base?.curva, sinBitacora: !!base?.sinBitacora };

  if (!temporada) return <Navigate to={`/aprendizaje${['ramos', 'aprende', 'guia', 'ruta', 'material'].includes(tab) ? `?vista=${tab}` : ''}`} replace />;   // fuera de temporada vive la Formación · Aprendizaje

  const nCurso = todos.filter(a => a.f.estado === 'formacion').length;
  return (
    <>
      <PageHeader title="Formación" subtitle={`${temporada.nombre || 'Temporada'} · ${nCurso} ${nCurso === 1 ? 'persona' : 'personas'} en formación`}>
        <GuiaVideo modulo="formacion" temporadaId={temporada.id} />
        {editar && <button className="btn-primary" onClick={() => irA('asignar')}><i className="fa-solid fa-user-plus"></i> Poner en formación</button>}
      </PageHeader>
      <div className="page fo-pagina">
        {lista?.sinTabla && <div className="alert err" role="alert"><i className="fa-solid fa-circle-exclamation"></i> Falta preparar la base: corre <b>supabase/formacion_bonificaciones.sql</b> en la base de <b>BONIFICACIONES</b> (la que tiene las tablas bon_ y emp_; no en la principal). Hasta entonces no se puede asignar a nadie.</div>}
        {error && <div className="alert err" role="alert"><i className="fa-solid fa-circle-exclamation"></i> {error}</div>}

        <nav className="fuente-toggle fo-tabs" role="tablist" aria-label="Formación">
          {TABS.map(([k, t, i]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'activo' : ''} onClick={() => irA(k)}><i className={`fa-solid ${i}`}></i> {t}</button>)}
        </nav>

        {!SIN_FILTROS.includes(tab) && <div className="fo-filtros" role="group" aria-label="Filtros">
          <label><span>Formador</span><select value={filtro.formadora} onChange={e => setFiltro(f => ({ ...f, formadora: e.target.value }))}><option value="">Todas</option>{formadoras.map(f => <option key={f.id} value={String(f.id)}>{f.nombre}</option>)}</select></label>
          <label><span>Grupo (día que ingresó)</span><select value={filtro.grupo} onChange={e => setFiltro(f => ({ ...f, grupo: e.target.value }))}><option value="">Todos</option>{grupos.map(([k, n]) => <option key={k} value={k}>{`Grupo del ${fLarga(k)} · ${n} ${n === 1 ? 'persona' : 'personas'}`}</option>)}{filtro.grupo && !grupos.some(([k]) => k === filtro.grupo) && <option value={filtro.grupo}>Grupo del {fLarga(filtro.grupo)}</option>}</select></label>
          <label><span>Línea</span><select value={filtro.linea} onChange={e => setFiltro(f => ({ ...f, linea: e.target.value }))}><option value="">Todas</option>{lineas.map(l => <option key={l.id} value={String(l.id)}>{l.nombre}</option>)}</select></label>
          <label className="fo-f-persona"><span>Persona</span><input type="search" placeholder="Nombre, código, ID o mesa (ej. m5)" value={filtro.persona} onChange={e => setFiltro(f => ({ ...f, persona: e.target.value }))} /></label>
          <label><span>Bonchadores / clasificadores</span><select value={filtro.proceso} onChange={e => setFiltro(f => ({ ...f, proceso: e.target.value }))}><option value="">Los dos</option><option value="boncheo">Solo bonchadores</option><option value="clasificacion">Solo clasificadores</option></select></label>
          <label><span>Estado</span><select value={filtro.estado} onChange={e => setFiltro(f => ({ ...f, estado: e.target.value }))}><option value="curso">En formación</option><option value="cerradas">Terminadas (120 días)</option><option value="todas">Todas</option></select></label>
          {(filtro.formadora || filtro.grupo || filtro.linea || filtro.persona || filtro.proceso || filtro.estado !== 'curso') && <button className="btn-secondary fo-limpiar" onClick={() => setFiltro({ formadora: '', grupo: '', linea: '', persona: '', proceso: '', estado: 'curso' })}>Quitar filtros</button>}
        </div>}

        {!SIN_FILTROS.includes(tab) && !base && !error && !lista?.sinTabla && <BloqueCargando alto={420} etiqueta={avance || 'Leyendo la formación…'} />}
        {tab === 'resumen' && base && <ResumenForm lista={visibles} todos={todos} filtro={filtro} ctx={ctx} />}
        {tab === 'matriz' && base && <Suspense fallback={<BloqueCargando alto={420} etiqueta="Armando la matriz…" />}><ControlFormador lista={visibles} nacional={nacionalVisibles} ctx={ctx} /></Suspense>}
        {tab === 'resumen' && base && <Suspense fallback={null}><CalidadForm lista={visibles} ctx={ctx} /></Suspense>}
        {tab === 'plan' && base && <PlanHoy lista={visibles} ctx={ctx} />}
        {tab === 'ruta' && <Suspense fallback={<BloqueCargando alto={420} etiqueta="Abriendo la ruta…" />}><RutaForm /></Suspense>}
        {tab === 'aprende' && <Suspense fallback={<BloqueCargando alto={360} etiqueta="Abriendo los dojos…" />}><EscuelaForm lista={todos} ctx={ctx} /></Suspense>}
        {tab === 'guia' && <Suspense fallback={<BloqueCargando alto={420} etiqueta="Abriendo la guía…" />}><GuiaLectura /></Suspense>}
        {tab === 'ramos' && <Suspense fallback={<BloqueCargando alto={360} etiqueta="Abriendo la libreta…" />}><RecetasRamos incrustado /></Suspense>}
        {tab === 'material' && <Suspense fallback={<BloqueCargando alto={320} etiqueta="Abriendo el material…" />}><MaterialForm irA={irA} /></Suspense>}
        {tab === 'asignar' && (base || lista?.sinTabla) && <AsignarForm lista={visibles} todos={todos} ctx={ctx} sinTabla={!!lista?.sinTabla} />}
        {tab === 'curva' && <Suspense fallback={<BloqueCargando alto={320} etiqueta="Abriendo la curva…" />}>
          <details className="fo-bloque fc-plegable"><summary><i className="fa-solid fa-download"></i> <b>Rendimientos esperados · curva de aprendizaje</b> <small>clasificación y boncheo · descargar en imagen, PDF, Word o Excel</small></summary>
            <div style={{ marginTop: 12 }}><FichaCurvaEsperada /></div>
          </details>
          <CurvaAprendizaje personas={personas} persona={personaCurva} onElegir={p => irA('curva', { id: String(p.id) })} sesion={sesion} />
        </Suspense>}
        {abierto && <DetalleForm a={abierto} ctx={ctx} onCerrar={() => setDetalle(null)} />}
        {!SIN_FILTROS.includes(tab) && <p className="fo-pie">Días de formación = días hábiles desde el inicio (sin domingos; 9 por defecto). Lo esperado de cada día sale de Configuración → Curva de aprendizaje (el último día = 80 % de la meta). Con código temporal, el rendimiento y las devoluciones de ese código en esos días se le cuentan a la persona en formación, solo aquí. Mientras alguien está en formación no cuenta en el Ranking ni en las alertas de bajo rendimiento. Datos al {fLarga(hoyISO())}; el día de hoy aparece cuando se carga al Histórico. {editar ? '' : 'Asignar o cerrar formaciones lo hace quien puede editar.'} <Link to="/configuracion">Ver la curva esperada</Link></p>}
      </div>
    </>
  );
}
