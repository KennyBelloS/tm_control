import { useCallback, useEffect, useMemo, useState } from 'react';
import { EstadoVacio, BloqueCargando } from '../Estados';
import SelectorColab from './SelectorColab';
import CurvaGrafico from './CurvaGrafico';
import { NIVELES, valorCurva, agrupar, promedioMovil, ajusteAprendizaje, posicionMeta, resumenCurva, analisisCurva, analisisEsperado, sumarDias, diffDias, puntosManualDia, puntosHora, MIN_PUNTOS_CURVA } from '../../lib/curvaAprendizaje';
import { cargarCurvaPersona, cargarCurvaEquipo, claveSujeto, leerEsperado, guardarEsperado, quitarEsperado, listarManual, agregarManual, borrarManual, manualDe, nombresManuales, asociarManual, normNombre } from '../../lib/curvaDatos';
import { puedeEditar } from '../../lib/roles';
import { avisar } from '../../lib/avisos';
import { leerCurva, metaDeProceso, pctDe, PROCESOS_CURVA } from '../../lib/curvaParametros';

const nf = n => Math.round(n).toLocaleString('es-CO');
const hoyISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const ULTIMOS = { dia: [15, 30, 60, 90, 180, 0], semana: [8, 12, 26, 52, 0], mes: [6, 12, 0], hora: [0] };
const sufijo = { dia: 'días', semana: 'semanas', mes: 'meses', hora: '' };

/**
 * TIC → Curva de aprendizaje. Dos fuentes: CON CÓDIGO (la persona del catálogo: su rendimiento sale solo del Histórico y, para la hora a hora, del turno de hoy)
 * y MANUAL (puntos que se escriben a mano, para personas nuevas, sin código o días que no están cargados). La curva se mira por hora, día, semana o mes.
 */
export default function CurvaAprendizaje({ personas, persona, onElegir, sesion }) {
  const [modo, setModo] = useState('codigo');
  const [nivel, setNivel] = useState('dia');
  const [ultimos, setUltimos] = useState(60);
  const [datos, setDatos] = useState(null), [cargando, setCargando] = useState(false), [error, setError] = useState('');
  const [manual, setManual] = useState({ filas: [], enBase: true });
  const [otro, setOtro] = useState('');                       // nombre escrito a mano (persona fuera del catálogo)
  const [fechaHora, setFechaHora] = useState(hoyISO());
  const [f, setF] = useState({ fecha: hoyISO(), hora: '', tallos: '', horas: '', rend: '', nota: '' });
  const editar = puedeEditar(sesion);
  const [verEquipo, setVerEquipo] = useState(false), [equipo, setEquipo] = useState(null), [pideEquipo, setPideEquipo] = useState(false);
  const [esp, setEsp] = useState({ reg: null, enBase: true }), [edEsp, setEdEsp] = useState(''), [edFecha, setEdFecha] = useState('');
  const [curvaP, setCurvaP] = useState(null);                 // tablas de Configuración (bonchador / clasificador)
  const [proceso, setProceso] = useState('boncheo');
  useEffect(() => { let vivo = true; leerCurva().then(r => vivo && setCurvaP(r.curva)).catch(() => {}); return () => { vivo = false; }; }, []);
  useEffect(() => { if (persona) setProceso(/clasif/i.test(persona.rol || '') ? 'clasificacion' : 'boncheo'); }, [persona]);
  const [comparar, setComparar] = useState(false), [otra, setOtra] = useState(null), [datosOtra, setDatosOtra] = useState(null);
  useEffect(() => {
    if (!(verEquipo || pideEquipo) || equipo) return undefined;
    let vivo = true; cargarCurvaEquipo().then(d => vivo && setEquipo(d)).catch(e => vivo && (setError(e.message || 'No se pudo leer el promedio del equipo.'), setVerEquipo(false)));
    return () => { vivo = false; };
  }, [verEquipo, pideEquipo, equipo]);
  useEffect(() => {
    if (!comparar || !otra) { setDatosOtra(null); return undefined; }
    let vivo = true; cargarCurvaPersona(otra).then(d => vivo && setDatosOtra(d.dia)).catch(e => vivo && setError(e.message || 'No se pudo leer a la otra persona.'));
    return () => { vivo = false; };
  }, [comparar, otra]);

  const recargarManual = useCallback(() => listarManual().then(setManual).catch(e => setError(e.message || 'No se pudieron leer los puntos manuales.')), []);
  useEffect(() => { recargarManual(); }, [recargarManual]);
  useEffect(() => {
    if (!persona) { setDatos(null); return undefined; }
    let vivo = true; setCargando(true); setError('');
    cargarCurvaPersona(persona).then(d => { if (vivo) setDatos(d); }).catch(e => { if (vivo) { setDatos(null); setError(e.message || 'No se pudo leer el rendimiento de esta persona.'); } }).finally(() => vivo && setCargando(false));
    return () => { vivo = false; };
  }, [persona]);
  useEffect(() => { setUltimos(ULTIMOS[nivel].includes(ultimos) ? ultimos : ULTIMOS[nivel][Math.min(2, ULTIMOS[nivel].length - 1)]); }, [nivel]);   // eslint-disable-line react-hooks/exhaustive-deps

  const sujeto = modo === 'codigo' ? (persona ? { id: persona.id, nombre: persona.nombre } : null) : (otro.trim() ? { id: null, nombre: otro.trim() } : persona ? { id: persona.id, nombre: persona.nombre } : null);
  const delSujeto = useMemo(() => (sujeto ? manualDe(manual.filas, sujeto) : []), [manual, sujeto?.id, sujeto?.nombre]);          // eslint-disable-line react-hooks/exhaustive-deps

  // Persona sin código: se registra solo con el nombre; cuando ya tiene código, sus puntos se pasan a él (o se juntan solos si el nombre coincide)
  const [pendiente, setPendiente] = useState('');         // nombre que se estaba escribiendo cuando se eligió a la persona del catálogo
  const sinCodigo = modo === 'manual' ? (otro.trim() || pendiente) : '';
  const sueltos = useMemo(() => (sinCodigo ? manual.filas.filter(x => x.persona_id == null && normNombre(x.nombre) === normNombre(sinCodigo)) : []), [manual, sinCodigo]);
  const coincide = sinCodigo ? (personas || []).find(x => normNombre(x.nombre) === normNombre(sinCodigo)) : null;
  const destinoAsociar = coincide || (sinCodigo && persona ? persona : null);
  const [asociando, setAsociando] = useState(false);
  async function asociar() {
    if (!destinoAsociar || !sinCodigo) return;
    setAsociando(true);
    try {
      const r = await asociarManual(sinCodigo, destinoAsociar);
      avisar(`Listo: ${r.n} ${r.n === 1 ? 'punto' : 'puntos'} de «${sinCodigo}» ahora ${r.n === 1 ? 'es' : 'son'} de ${destinoAsociar.nombre}.`, 'ok');
      setOtro(''); setPendiente(''); onElegir(destinoAsociar); setModo('codigo'); await recargarManual();
    } catch (e) { avisar(e.message || 'No se pudo asociar al código.', 'err'); } finally { setAsociando(false); }
  }

  const claveEsp = sujeto ? claveSujeto(sujeto) : null;
  useEffect(() => {
    if (!claveEsp) { setEsp({ reg: null, enBase: true }); return undefined; }
    let vivo = true;
    leerEsperado(claveEsp).then(r => { if (vivo) { setEsp(r); setEdEsp(r.reg ? String(r.reg.esperado) : ''); setEdFecha(r.reg?.fecha_objetivo || ''); } }).catch(() => vivo && setEsp({ reg: null, enBase: true }));
    return () => { vivo = false; };
  }, [claveEsp]);
  const esperado = esp.reg?.esperado || 0, fechaObj = esp.reg?.fecha_objetivo || null;

  // Serie según el modo y el nivel
  const { pts, metaHora, hayBase } = useMemo(() => {
    const meta = datos?.metaHora || 470;
    if (nivel === 'hora') {
      const man = puntosHora(delSujeto.filter(x => x.hora && String(x.fecha).slice(0, 10) === fechaHora).map(x => ({ hora_inicio: x.hora, hora_fin: x.hora, total_tallos: x.tallos, tiempo_trabajado_min: x.horas ? x.horas * 60 : 0, rend_tallos: x.rend }))).map(p => ({ ...p, manual: true }));
      const base = modo === 'codigo' ? (datos?.hora || []) : [];
      return { pts: modo === 'manual' ? man : (base.length ? base : man), metaHora: meta, hayBase: base.length > 0 };
    }
    const base = modo === 'codigo' ? (datos?.dia || []) : [];
    const claves = new Set(base.map(p => p.clave));
    const man = puntosManualDia(delSujeto).filter(p => modo === 'manual' || !claves.has(p.clave));
    const dias = modo === 'manual' ? man : [...base, ...man];
    const ag = agrupar(dias, nivel);
    return { pts: ultimos > 0 ? ag.slice(-ultimos) : ag, metaHora: meta, hayBase: base.length > 0 };
  }, [datos, delSujeto, modo, nivel, ultimos, fechaHora]);

  // Día de experiencia de cada punto (n.º de día trabajado, contando desde su primer registro) y el mínimo que pide la tabla para ese día
  const tablaDias = curvaP?.[proceso]?.filas || [];
  const metaProc = metaDeProceso(curvaP, proceso, metaHora);
  const { minimos, filasTabla, fueraDeVista } = useMemo(() => {
    if (nivel !== 'dia' || !tablaDias.length) return { minimos: [], filasTabla: [], fueraDeVista: false };
    const base = modo === 'codigo' ? (datos?.dia || []) : [];
    const claves = new Set(base.map(p => p.clave));
    const todos = [...base, ...puntosManualDia(delSujeto).filter(p => modo === 'manual' || !claves.has(p.clave))].filter(p => modo !== 'manual' || p.manual).sort((a, b) => a.clave.localeCompare(b.clave));
    const diaDe = new Map(todos.map((p, i) => [p.clave, i + 1]));
    const porDia = new Map(tablaDias.map(f => [f.dia, f]));
    const mins = pts.map(p => { const d = diaDe.get(p.clave); const f = d && porDia.get(d); return d ? (f ? { dia: d, pct: f.pct ?? pctDe(metaProc, f.tallos), calidad: f.calidad, min: f.tallos } : { dia: d }) : null; });
    const filas = tablaDias.map(f => { const q = todos[f.dia - 1]; return { ...f, min: f.tallos, pct: f.pct ?? pctDe(metaProc, f.tallos), real: q ? q.y : null, fecha: q?.clave || null }; });
    const visibles = new Set(pts.map(p => p.clave));
    return { minimos: mins, filasTabla: filas, fueraDeVista: filas.some(f => f.fecha && !visibles.has(f.fecha)) };
  }, [nivel, tablaDias, metaProc, modo, datos, delSujeto, pts]);
  const conDato = filasTabla.filter(f => f.real != null), cumplidos = conDato.filter(f => f.real >= f.min).length;

  const ys = pts.map(p => p.y), movil = useMemo(() => promedioMovil(ys, nivel === 'hora' ? 2 : 3), [pts]);      // eslint-disable-line react-hooks/exhaustive-deps
  const ajuste = nivel === 'hora' ? null : ajusteAprendizaje(ys);
  const posMeta = ajuste ? posicionMeta(ajuste, metaHora, pts.length) : null;
  const proyectar = posMeta ? Math.min(posMeta - pts.length, Math.max(4, Math.round(pts.length * 0.6))) : 0;
  const res = resumenCurva(pts, metaHora);
  const ana = useMemo(() => analisisCurva(pts, metaHora, ajuste, nivel), [pts, metaHora, ajuste, nivel]);
  const hoy = hoyISO();
  const ana2 = useMemo(() => (esperado > 0 && nivel !== 'hora' ? analisisEsperado({ pts, ajuste, esperado, fechaObj, nivel, hoy }) : null), [pts, ajuste, esperado, fechaObj, nivel, hoy]);
  const extras = useMemo(() => {
    if (nivel === 'hora') return [];
    const alinear = base => { const m = new Map(agrupar(base, nivel).map(p => [p.clave, p.y])); return pts.map(p => m.get(p.clave) ?? null); };
    const out = [];
    if (verEquipo && equipo) out.push({ nombre: 'Promedio del equipo', valores: alinear(equipo), clase: 'l-eq' });
    if (comparar && otra && datosOtra) out.push({ nombre: otra.nombre, valores: alinear(datosOtra), clase: 'l-otra' });
    if (ana2?.ruta) out.push({ nombre: 'Ruta esperada', valores: ana2.ruta.valores, clase: 'l-plan', cls: 'plan' });
    return out;
  }, [pts, nivel, verEquipo, equipo, comparar, otra, datosOtra, ana2]);
  const exportar = () => {
    const filas = [['Punto', 'Tallos por hora', 'Tallos', 'Horas', 'Promedio móvil', 'Curva de aprendizaje', 'Origen'], ...pts.map((p, i) => [p.etiqueta, Math.round(p.y * 10) / 10, p.tallos || '', p.horas ? Math.round(p.horas * 100) / 100 : '', Math.round(movil[i] * 10) / 10, ajuste ? Math.round(valorCurva(ajuste, i + 1) * 10) / 10 : '', p.manual ? 'manual' : 'base'])];
    const csv = '\ufeff' + filas.map(f => f.map(c => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = `curva_${(sujeto?.nombre || 'persona').replace(/\s+/g, '_')}_${nivel}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  };
  const unidadNivel = { hora: 'hora', dia: 'jornada', semana: 'semana', mes: 'mes' }[nivel];

  const guardar = async e => {
    e.preventDefault();
    if (!sujeto) { avisar('Elige una persona o escribe un nombre.', 'err'); return; }
    const tallos = f.tallos === '' ? null : Number(f.tallos), horas = f.horas === '' ? null : Number(f.horas);
    const rend = tallos > 0 && horas > 0 ? tallos / horas : Number(f.rend);
    if (!(rend > 0) || rend > 5000) { avisar('Pon los tallos y las horas, o el rendimiento (tallos por hora).', 'err'); return; }
    if (!f.fecha || f.fecha > hoyISO()) { avisar('La fecha no puede estar vacía ni ser futura.', 'err'); return; }
    try {
      const r = await agregarManual({ persona_id: sujeto.id, nombre: sujeto.nombre, fecha: f.fecha, hora: f.hora || null, tallos, horas, rend: Math.round(rend * 100) / 100, nota: f.nota.trim().slice(0, 200) });
      avisar(r.enBase ? 'Punto guardado.' : 'Punto guardado solo en este navegador (falta correr el SQL de la curva).', r.enBase ? 'ok' : 'info');
      setF(x => ({ ...x, hora: '', tallos: '', horas: '', rend: '', nota: '' })); await recargarManual();
      if (f.hora) { setNivel('hora'); setFechaHora(f.fecha); } else if (nivel === 'hora') setNivel('dia');
    } catch (err) { avisar(err.message || 'No se pudo guardar el punto.', 'err'); }
  };
  const guardarEsp = async e => {
    e.preventDefault();
    const v = Number(edEsp);
    if (!sujeto) return;
    if (!(v > 0) || v > 5000) { avisar('Pon cuántos tallos por hora se esperan (un número mayor que 0).', 'err'); return; }
    if (edFecha && edFecha < hoyISO()) { avisar('La fecha objetivo no puede estar en el pasado.', 'err'); return; }
    try {
      const r = await guardarEsperado(sujeto, { esperado: Math.round(v * 100) / 100, fecha_objetivo: edFecha || null });
      avisar(r.enBase ? 'Listo: se guardó lo esperado.' : 'Se guardó solo en este navegador (falta correr el SQL de lo esperado).', r.enBase ? 'ok' : 'info');
      setEsp({ reg: { esperado: Math.round(v * 100) / 100, fecha_objetivo: edFecha || null }, enBase: r.enBase });
    } catch (err) { avisar(err.message || 'No se pudo guardar.', 'err'); }
  };
  const quitarEsp = async () => { try { await quitarEsperado(sujeto); setEsp({ reg: null, enBase: esp.enBase }); setEdEsp(''); setEdFecha(''); } catch (err) { avisar(err.message || 'No se pudo quitar.', 'err'); } };
  const sugerencias = useMemo(() => {
    const out = [{ txt: `Meta general · ${nf(metaHora)}`, v: metaHora }];
    if (equipo?.length) { const t = equipo.slice(-30), h = t.reduce((a, p) => a + (p.horas || 0), 0), tl = t.reduce((a, p) => a + (p.tallos || 0), 0); const m = h > 0 ? tl / h : t.reduce((a, p) => a + p.y, 0) / t.length; if (m > 0) out.push({ txt: `Promedio del equipo (30 días) · ${nf(m)}`, v: Math.round(m) }); }
    const base = (datos?.dia?.length ? datos.dia : pts).map(p => p.y); if (base.length >= 3) out.push({ txt: `Su mejor día +5 % · ${nf(Math.max(...base) * 1.05)}`, v: Math.round(Math.max(...base) * 1.05) });
    return out;
  }, [metaHora, equipo, datos, pts]);
  const quitar = async id => { try { await borrarManual(id); await recargarManual(); } catch (err) { avisar(err.message || 'No se pudo borrar.', 'err'); } };
  const sinDatosBase = modo === 'codigo' && persona && datos && !datos.dia.length && !datos.hora.length && !delSujeto.length;

  return (
    <div className="cv-pagina">
      <div className="cv-barra">
        <div className="fuente-toggle" role="tablist" aria-label="De dónde salen los datos">
          <button role="tab" aria-selected={modo === 'codigo'} className={modo === 'codigo' ? 'activo' : ''} onClick={() => setModo('codigo')}><i className="fa-solid fa-database"></i> Con código</button>
          <button role="tab" aria-selected={modo === 'manual'} className={modo === 'manual' ? 'activo' : ''} onClick={() => setModo('manual')}><i className="fa-solid fa-pen-to-square"></i> Manual</button>
        </div>
        <div className="fuente-toggle" role="tablist" aria-label="Escala de la curva">
          {Object.entries(NIVELES).map(([k, v]) => <button key={k} role="tab" aria-selected={nivel === k} className={nivel === k ? 'activo' : ''} onClick={() => setNivel(k)}>{v}</button>)}
        </div>
        {nivel === 'hora'
          ? <label className="cv-rango">Día <input type="date" value={fechaHora} max={hoyISO()} onChange={e => setFechaHora(e.target.value || hoyISO())} /></label>
          : <label className="cv-rango">Mostrar <select value={ultimos} onChange={e => setUltimos(Number(e.target.value))}>{ULTIMOS[nivel].map(v => <option key={v} value={v}>{v ? `últimos ${v} ${sufijo[nivel]}` : 'todo'}</option>)}</select></label>}
      </div>

      {nivel === 'dia' && <div className="cv-barra"><span className="cv-proceso">Comparar con la tabla de</span>
        <div className="fuente-toggle" role="tablist" aria-label="Tabla de la curva de aprendizaje">{PROCESOS_CURVA.map(([k, t, q]) => <button key={k} role="tab" aria-selected={proceso === k} className={proceso === k ? 'activo' : ''} onClick={() => setProceso(k)}>{t} <small>· {q}</small></button>)}</div>
        <span className="cv-ayuda" style={{ margin: 0 }}>Meta {nf(metaProc)} t/h · se cambia en Configuración</span></div>}
      <div className="cv-quien">
        <SelectorColab personas={personas} elegido={persona} onElegir={p => { if (otro.trim()) setPendiente(otro.trim()); setOtro(''); onElegir(p); }} />
        {modo === 'manual' && (
          <label className="cv-otro">o una persona que no está en el catálogo
            <input type="text" value={otro} maxLength={80} list="cv-nombres" placeholder="Escribe su nombre" onChange={e => setOtro(e.target.value)} />
            <datalist id="cv-nombres">{nombresManuales(manual.filas).map(n => <option key={n} value={n} />)}</datalist>
          </label>
        )}
      </div>
      {sinCodigo && sueltos.length > 0 && destinoAsociar && editar && (
        <p className="cv-asociar"><i className="fa-solid fa-link"></i> <b>{sinCodigo}</b> tiene {sueltos.length} {sueltos.length === 1 ? 'punto' : 'puntos'} guardados solo con el nombre. {coincide ? 'Ya está en el catálogo.' : 'Si ya tiene código, se asocian a la persona elegida.'}
          <button type="button" className="btn-secondary" disabled={asociando} onClick={asociar}>{asociando ? 'Asociando…' : `Asociar al código de ${destinoAsociar.nombre}`}</button></p>
      )}
      {sinCodigo && sueltos.length > 0 && !destinoAsociar && editar && <p className="cv-asociar"><i className="fa-solid fa-link"></i> <span><b>{sinCodigo}</b> aún no tiene código. Cuando lo tenga, elige su nombre arriba en el catálogo y aparecerá el botón para asociar sus {sueltos.length} {sueltos.length === 1 ? 'punto' : 'puntos'}.</span></p>}
      {sujeto && nivel !== 'hora' && (
        <div className="cv-comparar" aria-label="Comparar la curva">
          <label><input type="checkbox" checked={verEquipo} onChange={e => setVerEquipo(e.target.checked)} /> Comparar con el promedio del equipo{verEquipo && !equipo ? ' (cargando…)' : ''}</label>
          <label><input type="checkbox" checked={comparar} onChange={e => setComparar(e.target.checked)} /> Comparar con otra persona</label>
          {comparar && <SelectorColab personas={personas} elegido={otra} onElegir={setOtra} />}
        </div>
      )}
      {sujeto && (
        <section className="panel cv-esperado" aria-label="Lo que se espera de esta persona">
          <h3><i className="fa-solid fa-bullseye"></i> Lo que se espera de {sujeto.nombre.split(' ')[0]} <small style={{ fontWeight: 500, color: 'var(--gray)' }}>— aparte de la meta general ({nf(metaHora)} t/h)</small></h3>
          {editar ? (
            <form className="cv-esp-fila" onSubmit={guardarEsp} onFocusCapture={() => setPideEquipo(true)}>
              <label>Tallos por hora esperados<input type="number" min="1" max="5000" step="1" value={edEsp} onChange={e => setEdEsp(e.target.value)} placeholder="ej. 450" /></label>
              <label>Para qué fecha (opcional)<input type="date" min={hoyISO()} value={edFecha} onChange={e => setEdFecha(e.target.value)} /></label>
              <button className="btn-primary" type="submit"><i className="fa-solid fa-check"></i> Guardar</button>
              {esp.reg && <button className="btn-secondary" type="button" onClick={quitarEsp}>Quitar</button>}
            </form>
          ) : <p className="cv-ayuda" style={{ margin: 0 }}>{esp.reg ? `Se espera ${nf(esp.reg.esperado)} t/h${esp.reg.fecha_objetivo ? ` para el ${esp.reg.fecha_objetivo}` : ''}.` : 'Todavía no se ha puesto qué se espera de esta persona.'}</p>}
          {editar && <div className="cv-chips"><span>Sugerencias:</span>{sugerencias.map(x => <button type="button" key={x.txt} className="cv-chip" onClick={() => setEdEsp(String(x.v))}>{x.txt}</button>)}{!equipo && <button type="button" className="cv-chip" onClick={() => setPideEquipo(true)}>ver el del equipo</button>}</div>}
          {esp.reg && !esp.enBase && <p className="cv-ayuda" style={{ margin: 0 }}>Guardado solo en este navegador: falta correr el SQL «lo esperado» (supabase/migracion_curva_esperado.sql).</p>}
        </section>
      )}
      {!manual.enBase && <div className="alert info"><i className="fa-solid fa-circle-info"></i> Los puntos manuales se están guardando solo en este navegador. Para guardarlos en la base y verlos desde cualquier equipo, un administrador debe correr el SQL «Curva de aprendizaje» (supabase/migracion_curva_aprendizaje.sql).</div>}
      {error && <div className="alert err"><i className="fa-solid fa-circle-exclamation"></i> {error}</div>}

      {!sujeto && <EstadoVacio icono="fa-chart-line" titulo="Elige a una persona" texto={modo === 'codigo' ? 'Busca por código o por nombre. La curva se arma sola con su rendimiento del Histórico, día por día.' : 'Elige a alguien del catálogo o escribe su nombre, y agrega sus puntos abajo.'} />}
      {sujeto && cargando && modo === 'codigo' && <BloqueCargando />}
      {sujeto && !cargando && (
        <>
          <header className="cv-cabecera"><h2>{sujeto.nombre}</h2><span>{modo === 'codigo' ? 'Datos de Personas y del Histórico de rendimientos' : 'Puntos escritos a mano'}{delSujeto.length && modo === 'codigo' ? ` · incluye ${delSujeto.length} punto${delSujeto.length === 1 ? '' : 's'} manual${delSujeto.length === 1 ? '' : 'es'}` : ''}</span></header>
          {sinDatosBase && <div className="alert info"><i className="fa-solid fa-circle-info"></i> Esta persona no tiene rendimientos en el Histórico (por ejemplo, una persona indirecta o clasificadora). Cambia a <b>Manual</b> para armar su curva con puntos propios.</div>}
          {pts.length === 0 && !sinDatosBase && <EstadoVacio icono="fa-chart-line" titulo={nivel === 'hora' ? 'Sin horas para ese día' : 'Todavía no hay puntos'} texto={nivel === 'hora' ? (modo === 'codigo' ? 'La hora a hora se guarda solo del turno de hoy (hasta las 10 a. m. del día siguiente). Para otros días, agrégala en Manual.' : 'Agrega puntos con hora para ese día en el formulario de abajo.') : 'Con código se necesita al menos un día con rendimiento en el Histórico; en Manual, agrega puntos abajo.'} />}
          {pts.length > 0 && (
            <>
              {res && (
                <div className="cv-kpis">
                  <div className="cv-kpi"><small>Puntos</small><b>{res.n}</b><span>{hayBase ? 'de la base' : 'manuales'}{pts.some(p => p.manual) && hayBase ? ' + manuales' : ''}</span></div>
                  <div className="cv-kpi"><small>Al comienzo</small><b>{nf(res.primeras)}</b><span>promedio de los primeros {res.k}</span></div>
                  <div className="cv-kpi"><small>Ahora</small><b>{nf(res.recientes)}</b><span>promedio de los últimos {res.k}</span></div>
                  <div className={`cv-kpi ${res.mejora >= 0 ? 'bien' : 'mal'}`}><small>Cambio</small><b>{res.mejora === null ? '—' : `${res.mejora >= 0 ? '+' : ''}${res.mejora.toFixed(1)}%`}</b><span>del comienzo a ahora</span></div>
                  <div className="cv-kpi"><small>Mejor {unidadNivel}</small><b>{nf(res.mejor.y)}</b><span>{res.mejor.etiqueta}</span></div>
                  {ana2 && <div className={`cv-kpi esp ${ana2.pct >= 95 ? 'bien' : ana2.pct < 85 ? 'mal' : ''}`}><small>Frente a lo esperado</small><b>{Math.round(ana2.pct)}%</b><span>{ana2.brecha >= 0 ? '+' : ''}{nf(ana2.brecha)} t/h vs {nf(ana2.debeHoy)}{fechaObj ? ' (ruta de hoy)' : ''}</span></div>}
                  {conDato.length > 0 && <div className={`cv-kpi ${cumplidos === conDato.length ? 'bien' : cumplidos < conDato.length / 2 ? 'mal' : ''}`}><small>Días de la tabla</small><b>{cumplidos} de {conDato.length}</b><span>con el mínimo cumplido (días {tablaDias[0]?.dia}–{tablaDias[tablaDias.length - 1]?.dia})</span></div>}
                  <div className="cv-kpi"><small>Último vs. meta</small><b>{res.vsMeta === null ? '—' : `${Math.round(res.vsMeta)}%`}</b><span>meta {nf(metaHora)} t/h</span></div>
                </div>
              )}
              <section className="panel cv-panel" aria-label="Curva de rendimiento">
                {conDato.length > 0 && (() => { const u = conDato[conDato.length - 1], bajo = conDato.filter(f => f.real < f.min); return <p className={`cv-lectura-frase${bajo.length > conDato.length / 2 ? ' mal' : ''}`}>Lleva <b>{conDato.length} {conDato.length === 1 ? 'día' : 'días'}</b> con mínimo en la tabla y cumplió <b>{cumplidos}</b>{bajo.length ? <>; quedó por debajo el día {bajo.map(f => f.dia).join(', ')}</> : ''}. Último día con tabla (día {u.dia}): hizo <b>{nf(u.real)}</b> t/h y se pedía <b>{nf(u.min)}</b> — {u.real >= u.min ? <>va <b>{nf(u.real - u.min)}</b> por encima.</> : <>le faltaron <b>{nf(u.min - u.real)}</b>.</>}</p>; })()}
                <div className="cv-leyenda" aria-hidden="true">{minimos.some(m => m?.min > 0) && <><span><i className="l-min"></i> Mínimo de cada día · tabla del {PROCESOS_CURVA.find(x => x[0] === proceso)?.[2]}</span><span><i className="l-ok"></i> Cumple el mínimo</span><span><i className="l-no"></i> Por debajo del mínimo</span></>}<span><i className="l-real"></i> Rendimiento real (un punto por día)</span><span><i className="l-ajuste"></i> Tendencia (curva de aprendizaje)</span>{proyectar > 0 && <span><i className="l-proy"></i> Proyección</span>}{extras.map(e => <span key={e.nombre}><i className={e.clase}></i> {e.nombre}</span>)}<span><i className="l-meta"></i> Meta ({nf(metaHora)})</span>{esperado > 0 && <span><i className="l-esp"></i> Esperado</span>}{pts.some(p => p.manual) && <span><i className="l-man"></i> Punto manual</span>}</div>
                <CurvaGrafico clave={`${modo}-${nivel}-${sujeto.id ?? sujeto.nombre}-${ultimos}-${fechaHora}-${extras.length}-${esperado}-${proceso}-${metaProc}`} pts={pts} movil={movil} meta={metaHora} ajuste={ajuste} proyectar={proyectar} extras={extras} esperado={esperado} minimos={minimos} />
                <p className="cv-ayuda">Pasa el cursor o el dedo por la curva para ver cada punto. Con el teclado: ← →.</p>
              </section>
              {filasTabla.length > 0 && (
                <section className="panel cv-lectura" aria-label="Días de la curva de aprendizaje">
                  <h3><i className="fa-solid fa-list-check"></i> Sus primeros días frente a la tabla · {PROCESOS_CURVA.find(x => x[0] === proceso)?.[1]}</h3>
                  {fueraDeVista && <p className="cv-ayuda" style={{ marginTop: 0 }}>Algunos de estos días no se ven en la gráfica: elige «Mostrar: todo» para verlos.</p>}
                  <div className="table-scroll"><table className="cv-tabla-dias"><thead><tr><th>Día</th><th>Fecha</th><th>Mínimo</th><th>Real</th><th>Avance</th><th>Estado</th></tr></thead>
                    <tbody>{filasTabla.map(f => { const pct = f.real != null && f.min > 0 ? Math.min(100, (f.real / f.min) * 100) : 0; const ok = f.real != null && f.real >= f.min; return (
                      <tr key={f.dia}><td><b>{f.dia}</b></td><td>{f.fecha ? `${f.fecha.slice(8)}/${f.fecha.slice(5, 7)}` : '—'}</td><td>{nf(f.min)} <small>({f.pct} %)</small></td><td>{f.real != null ? <b>{nf(f.real)}</b> : '—'}</td>
                        <td>{f.real != null ? <div className="cv-barra-min" title={`${Math.round((f.real / f.min) * 100)} % del mínimo`}><i className={ok ? '' : 'no'} style={{ width: `${pct}%` }}></i></div> : null}</td>
                        <td className={f.real == null ? 'sin' : ok ? 'ok' : 'no'}>{f.real == null ? 'sin registro' : ok ? 'Cumple ✔' : `Faltan ${nf(f.min - f.real)}`}</td></tr>); })}</tbody></table></div>
                  <p className="cv-ayuda">El día cuenta solo los días que trabajó (con tiempo trabajado), desde su primer registro; los días sin trabajar no cuentan. Mínimo = tallos esperados de la tabla de Configuración (fijos); el % es ese mínimo frente a la meta por hora del {PROCESOS_CURVA.find(x => x[0] === proceso)?.[2]} ({nf(metaProc)}). Calidad mínima pedida: {tablaDias[0]?.calidad} %.</p>
                </section>
              )}
              {ana && nivel !== 'hora' && (
                <div className="cv-extras-grid">
                  <section className="panel cv-lectura" aria-label="Más sobre esta curva">
                    <h3><i className="fa-solid fa-chart-line"></i> Más sobre esta curva {ana.fase && <span className={`cv-fase ${ana.fase.clave}`} title={ana.fase.nota}>{ana.fase.texto}</span>}</h3>
                    <ul className="cv-hitos">
                      {ana.fase && <li><i className="fa-solid fa-seedling"></i><span>Fase: <b>{ana.fase.texto}</b> — {ana.fase.nota}.</span></li>}
                      <li><i className="fa-solid fa-chart-line"></i><span>Constancia: {ana.cv === null ? '—' : `varía ±${ana.cv.toFixed(0)} % alrededor de su promedio (${nf(ana.prom)} t/h)`}{ana.cv !== null ? (ana.cv <= 10 ? ' · muy constante' : ana.cv <= 20 ? ' · constancia media' : ' · muy variable') : ''}.</span></li>
                      {metaHora > 0 && <li><i className="fa-solid fa-bullseye"></i><span>Estuvo en o sobre la meta en el <b>{Math.round(ana.sobreMeta)} %</b> de sus {unidadNivel === 'jornada' ? 'jornadas' : `${unidadNivel}s`}; racha actual: <b>{ana.racha}</b>, mejor racha: <b>{ana.mejorRacha}</b>.</span></li>}
                      {ana.primera && <li><i className="fa-solid fa-flag-checkered"></i><span>Primera vez en la meta: <b>{ana.primera.etiqueta}</b> ({unidadNivel === 'jornada' ? 'jornada' : unidadNivel} n.º {ana.primera.i + 1}).</span></li>}
                      {ana.horas > 0 && <li><i className="fa-solid fa-clock"></i><span>Experiencia en este tramo: <b>{nf(ana.horas)}</b> horas y <b>{nf(ana.tallos)}</b> tallos.</span></li>}
                    </ul>
                    <div className="cv-acciones"><button type="button" className="btn-secondary" onClick={exportar}><i className="fa-solid fa-download"></i> Descargar estos puntos (CSV)</button></div>
                  </section>
                  {ana.semana && (
                    <section className="panel cv-lectura" aria-label="Rendimiento por día de la semana">
                      <h3><i className="fa-solid fa-calendar-week"></i> Por día de la semana</h3>
                      {(() => { const mx = Math.max(...ana.semana.map(d => d.y)), mn = Math.min(...ana.semana.map(d => d.y)); return (
                        <div className="cv-semana">{ana.semana.map(d => <div key={d.dia} title={`${d.dia}: ${nf(d.y)} t/h en ${d.n} día${d.n === 1 ? '' : 's'}`}><b>{nf(d.y)}</b><i className={d.y === mx ? 'top' : d.y === mn ? 'low' : ''} style={{ height: `${Math.max(8, (d.y / mx) * 80)}%` }}></i><span>{d.dia}</span></div>)}</div>); })()}
                      <p className="cv-ayuda">Promedio de tallos por hora en cada día de la semana (dorado = su mejor día, vino = el más bajo).</p>
                    </section>
                  )}
                </div>
              )}
              <section className="panel cv-lectura" aria-label="Lectura de la curva">
                <h3><i className="fa-solid fa-lightbulb"></i> Qué dice la curva</h3>
                <ul>
                  {res && res.mejora !== null && nivel !== 'hora' && <li>{res.mejora >= 3 ? `Va mejorando: pasó de ${nf(res.primeras)} a ${nf(res.recientes)} tallos por hora (+${res.mejora.toFixed(1)}%).` : res.mejora <= -3 ? `Ha bajado: pasó de ${nf(res.primeras)} a ${nf(res.recientes)} tallos por hora (${res.mejora.toFixed(1)}%).` : `Se mantiene estable alrededor de ${nf(res.recientes)} tallos por hora.`}</li>}
                  {nivel === 'hora' && res && <li>Su mejor hora fue {res.mejor.etiqueta} con {nf(res.mejor.y)} tallos por hora; la última fue {res.ultimo.etiqueta} con {nf(res.ultimo.y)}.</li>}
                  {nivel !== 'hora' && !ajuste && <li>Para ajustar la curva de aprendizaje se necesitan al menos {MIN_PUNTOS_CURVA} puntos; hay {pts.length}.</li>}
                  {ajuste && <li>Ritmo de aprendizaje: cada vez que su experiencia se duplica ({unidadNivel === 'jornada' ? 'jornadas' : `${unidadNivel}s`} trabajadas), su rendimiento {ajuste.tasa >= 1 ? 'sube' : 'baja'} cerca de {Math.abs((ajuste.tasa - 1) * 100).toFixed(1)}%. <small>Ajuste de potencia y = a·nᵇ con {ajuste.n} puntos; qué tan bien se ajusta: R² = {ajuste.r2.toFixed(2)}{ajuste.r2 < 0.3 ? ' (baja: los datos varían mucho, tómalo como orientación)' : ''}.</small></li>}
                  {ajuste && posMeta && <li>A este ritmo llegaría a la meta de {nf(metaHora)} t/h hacia {unidadNivel === 'jornada' ? 'la jornada' : `el ${unidadNivel}`} n.º {posMeta} (faltan {posMeta - pts.length}).</li>}
                  {ajuste && !posMeta && res?.ultimo && ajuste.b > 0.005 && <li>La curva ya está en o sobre la meta de {nf(metaHora)} t/h.</li>}
                  {ana2 && <li><span className={`cv-estado ${ana2.estado.clave}`}>{ana2.estado.texto}</span> Lo esperado es <b>{nf(esperado)} t/h</b>{fechaObj ? <> para el <b>{fechaObj}</b>{ana2.diasObj > 0 ? ` (faltan ${ana2.diasObj} días)` : ana2.diasObj === 0 ? ' (es hoy)' : ' (la fecha ya pasó)'}</> : ''}. Su nivel reciente es {nf(ana2.recientes)}: {ana2.brecha >= 0 ? `va ${nf(ana2.brecha)} por encima` : `le faltan ${nf(-ana2.brecha)} t/h`}{fechaObj && ana2.diasObj > 0 ? ' frente a la ruta que debería llevar hoy' : ''}.</li>}
                  {ana2?.yaLlego && ana2.recientes >= esperado && <li>Ya alcanzó lo esperado; la primera vez fue el {ana2.yaLlego.etiqueta}. Conviene sostenerlo.</li>}
                  {ana2 && ana2.recientes < esperado && ana2.fechaEta && <li>Según su curva llegaría a lo esperado hacia el <b>{ana2.fechaEta}</b> (en unos {ana2.faltan} {unidadNivel === 'jornada' ? 'jornadas' : `${unidadNivel}s`}){ana2.aTiempo != null ? (ana2.aTiempo >= 0 ? <> — <b>{ana2.aTiempo} días antes</b> de la fecha objetivo.</> : <> — <b>{-ana2.aTiempo} días después</b> de la fecha objetivo.</>) : '.'}</li>}
                  {ana2 && ana2.recientes < esperado && !ana2.fechaEta && <li>{ajuste ? 'Con su ritmo actual la curva no llega a lo esperado: haría falta un cambio (capacitación, acompañamiento o revisar el puesto).' : `Todavía no hay curva para estimar cuándo llegaría (se necesitan ${MIN_PUNTOS_CURVA} puntos).`}</li>}
                  {ana2 && ana2.ritmoNecesario != null && <li>Para llegar a tiempo debería ganar cerca de <b>{ana2.ritmoNecesario.toFixed(1)} t/h por {unidadNivel === 'jornada' ? 'jornada' : unidadNivel}</b>{ana2.ritmoActual != null ? <>; hoy gana {ana2.ritmoActual.toFixed(1)}{ana2.ritmoActual >= ana2.ritmoNecesario ? ' — va bien.' : ' — va lento.'}</> : '.'}</li>}
                  {ajuste && ajuste.b <= 0.005 && <li>La curva no muestra mejora sostenida con los datos actuales.</li>}
                </ul>
              </section>
            </>
          )}
        </>
      )}

      {modo === 'manual' && (
        <section className="panel cv-manual" aria-label="Agregar punto a mano">
          <h3><i className="fa-solid fa-pen-to-square"></i> Agregar un punto{sujeto ? ` a ${sujeto.nombre}` : ''}</h3>
          {!editar && <p className="cv-ayuda">Tu rol puede ver las curvas pero no agregar puntos.</p>}
          {editar && (
            <form className="form-row cv-form" onSubmit={guardar}>
              <div><label>Fecha *</label><input type="date" value={f.fecha} max={hoyISO()} onChange={e => setF({ ...f, fecha: e.target.value })} required /></div>
              <div><label>Hora (opcional)</label><input type="time" value={f.hora} onChange={e => setF({ ...f, hora: e.target.value })} /></div>
              <div><label>Tallos</label><input type="number" min="0" value={f.tallos} onChange={e => setF({ ...f, tallos: e.target.value })} placeholder="ej. 3200" /></div>
              <div><label>Horas trabajadas</label><input type="number" min="0" step="0.05" value={f.horas} onChange={e => setF({ ...f, horas: e.target.value })} placeholder="ej. 7.5" /></div>
              <div><label>o Rendimiento (t/h)</label><input type="number" min="0" step="0.1" value={f.rend} onChange={e => setF({ ...f, rend: e.target.value })} placeholder="si no tienes tallos y horas" disabled={Number(f.tallos) > 0 && Number(f.horas) > 0} /></div>
              <div><label>Nota</label><input type="text" maxLength={200} value={f.nota} onChange={e => setF({ ...f, nota: e.target.value })} /></div>
              <div className="cv-guardar"><button className="btn-primary" type="submit" disabled={!sujeto}><i className="fa-solid fa-plus"></i> Agregar punto</button></div>
            </form>
          )}
          {delSujeto.length > 0 && (
            <div className="table-scroll"><table className="tabla-curva"><thead><tr><th>Fecha</th><th>Hora</th><th>Tallos</th><th>Horas</th><th>Tallos/h</th><th>Nota</th>{editar && <th></th>}</tr></thead>
              <tbody>{[...delSujeto].sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)) || String(b.hora || '').localeCompare(String(a.hora || ''))).map(x => (
                <tr key={x.id}><td>{String(x.fecha).slice(0, 10)}</td><td>{x.hora ? String(x.hora).slice(0, 5) : '—'}</td><td>{x.tallos ?? '—'}</td><td>{x.horas ?? '—'}</td><td><b>{nf(x.rend)}</b></td><td>{x.nota || ''}</td>
                  {editar && <td><button type="button" className="pe-eliminar" title="Borrar este punto" aria-label="Borrar este punto" onClick={() => quitar(x.id)}><i className="fa-solid fa-trash-can"></i></button></td>}</tr>))}</tbody></table></div>
          )}
        </section>
      )}
    </div>
  );
}
