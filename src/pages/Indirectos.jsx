import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import { BloqueCargando } from '../components/Estados';
import { useSesion } from '../lib/useSesion';
import { cargarIndirectos, mensajeError, textoSinTabla } from '../lib/indirectos/datosInd';
import { filtrar, indicadores, porSemana, porItem, mapaItemSemana, porOperario, porSupervisor, porLabor, decisiones, sumarDias, diasEntre, iso } from '../lib/indirectos/analisisInd';
import PanoramaInd from '../components/indirectos/PanoramaInd';
import ItemsInd from '../components/indirectos/ItemsInd';
import OperariosInd, { DetalleOperario } from '../components/indirectos/OperariosInd';
import SupervisoresInd from '../components/indirectos/SupervisoresInd';
import AuditoriasInd from '../components/indirectos/AuditoriasInd';
import SubirInd from '../components/indirectos/SubirInd';
import { fCorta } from '../components/indirectos/comunInd';
import '../styles/formacion.css';
import '../styles/indirectos.css';

const TABS = [['panorama', 'Panorama', 'fa-gauge'], ['items', 'Incumplimientos', 'fa-list-check'], ['operarios', 'Personas', 'fa-users'], ['supervisores', 'Supervisoras', 'fa-user-shield'], ['auditorias', 'Auditorías', 'fa-clipboard-list'], ['subir', 'Subir Excel', 'fa-file-arrow-up']];
const PERIODOS = [['4', 'Últimas 4 semanas'], ['8', 'Últimas 8 semanas'], ['13', 'Últimos 3 meses'], ['todo', 'Todo'], ['otro', 'Escoger fechas']];
const VACIO = { periodo: '8', desde: '', hasta: '', labor: '', supervisor: '', persona: '' };

export default function Indirectos() {
  const { sesion } = useSesion();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(t => t[0] === params.get('vista')) ? params.get('vista') : 'panorama';
  const irA = k => setParams(p => { const n = new URLSearchParams(p); n.set('vista', k); return n; }, { replace: true });
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');
  const [f, setF] = useState(VACIO);
  const [persona, setPersona] = useState(null);
  const rol = sesion?.rol, ed = sesion?.edicion || 'rol';
  const puedeSubir = rol === 'administrador' || ed === 'editar' || (ed !== 'ver' && ['ingeniero', 'digitador'].includes(rol));

  const cargar = useCallback(async () => {
    setError('');
    try { const d = await cargarIndirectos(); setDatos(d); if (d.problema && d.problema.tipo !== 'sin-tabla') setError(mensajeError({ message: d.problema.mensaje, code: d.problema.tipo === 'servidor' ? 'SIN_API' : '' })); }
    catch (e) { setError(e.message || 'No se pudo leer Indirectos.'); setDatos({ auditorias: [], lista: [], problema: null }); }
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const todas = datos?.auditorias || [];
  const ultima = todas.reduce((m, a) => (a.fecha > m ? a.fecha : m), '');
  // Período: termina en la última auditoría cargada (o en la fecha escogida) y se compara con el período anterior de igual largo.
  const rango = useMemo(() => {
    if (!ultima) return { desde: '', hasta: '' };
    if (f.periodo === 'otro') return { desde: f.desde || todas[0]?.fecha || '', hasta: f.hasta || ultima };
    if (f.periodo === 'todo') return { desde: todas.reduce((m, a) => (!m || a.fecha < m ? a.fecha : m), ''), hasta: ultima };
    return { desde: sumarDias(ultima, -(Number(f.periodo) * 7) + 1), hasta: ultima };
  }, [f.periodo, f.desde, f.hasta, ultima, todas]);
  const filtroBase = { labor: f.labor, supervisor: f.supervisor, persona: f.persona };
  const vis = useMemo(() => filtrar(todas, { ...rango, ...filtroBase }), [todas, rango, f.labor, f.supervisor, f.persona]); // eslint-disable-line react-hooks/exhaustive-deps
  const ant = useMemo(() => {
    if (!rango.desde || f.periodo === 'todo') return [];
    const largo = diasEntre(rango.desde, rango.hasta) + 1;
    return filtrar(todas, { desde: sumarDias(rango.desde, -largo), hasta: sumarDias(rango.desde, -1), ...filtroBase });
  }, [todas, rango, f.periodo, f.labor, f.supervisor, f.persona]); // eslint-disable-line react-hooks/exhaustive-deps
  const lista = useMemo(() => (datos?.lista || []).filter(x => x.tipo === 'operario'), [datos]);
  const a = useMemo(() => {
    const operarios = porOperario(vis, rango.hasta), items = porItem(vis, rango.hasta), supervisores = porSupervisor(vis, rango.hasta);
    return { k: indicadores(vis), kAnt: indicadores(ant), semanas: porSemana(vis), labores: porLabor(vis), items, mapa: mapaItemSemana(vis), operarios, supervisores,
      decisiones: decisiones({ operarios, items, supervisores, lista: f.persona || f.supervisor ? [] : lista, hasta: rango.hasta }) };
  }, [vis, ant, rango.hasta, lista, f.persona, f.supervisor]);
  const labores = useMemo(() => [...new Set(todas.map(x => x.labor))].sort(), [todas]);
  const supervisoras = useMemo(() => [...new Set(todas.map(x => x.supervisor).filter(Boolean))].sort(), [todas]);
  const existentes = useMemo(() => new Set(todas.map(x => x.id)), [todas]);
  const abrir = nombre => setPersona(a.operarios.find(o => o.nombre === nombre) || porOperario(filtrar(todas, { persona: '' }).filter(x => x.operario === nombre), ultima)[0] || null);
  const sinTabla = datos?.problema?.tipo === 'sin-tabla';
  const hayFiltro = f.labor || f.supervisor || f.persona || f.periodo !== '8';

  return <>
    <PageHeader title="Indirectos" subtitle={todas.length ? `Aseguramiento · ${todas.length.toLocaleString('es-CO')} auditorías cargadas · última el ${fCorta(ultima)}` : 'Aseguramiento del personal indirecto'}>
      {puedeSubir && tab !== 'subir' && <button className="btn-primary" onClick={() => irA('subir')}><i className="fa-solid fa-file-arrow-up"></i> Subir Excel</button>}
    </PageHeader>
    <div className="page fo-pagina ind-pagina">
      {sinTabla && <div className="alert err" role="alert"><i className="fa-solid fa-circle-exclamation"></i> {textoSinTabla}</div>}
      {error && <div className="alert err" role="alert"><i className="fa-solid fa-circle-exclamation"></i> {error}</div>}

      <nav className="fuente-toggle fo-tabs" role="tablist" aria-label="Indirectos">
        {TABS.filter(t => t[0] !== 'subir' || puedeSubir).map(([k, t, i]) => <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'activo' : ''} onClick={() => irA(k)}><i className={`fa-solid ${i}`}></i> {t}</button>)}
      </nav>

      {tab !== 'subir' && todas.length > 0 && <div className="fo-filtros" role="group" aria-label="Filtros">
        <label><span>Período</span><select value={f.periodo} onChange={e => setF(x => ({ ...x, periodo: e.target.value }))}>{PERIODOS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
        {f.periodo === 'otro' && <>
          <label><span>Desde</span><input type="date" value={f.desde || rango.desde} max={ultima} onChange={e => setF(x => ({ ...x, desde: e.target.value }))} /></label>
          <label><span>Hasta</span><input type="date" value={f.hasta || rango.hasta} max={iso(new Date())} onChange={e => setF(x => ({ ...x, hasta: e.target.value }))} /></label></>}
        <label><span>Labor</span><select value={f.labor} onChange={e => setF(x => ({ ...x, labor: e.target.value }))}><option value="">Todas</option>{labores.map(l => <option key={l}>{l}</option>)}</select></label>
        <label><span>Supervisora</span><select value={f.supervisor} onChange={e => setF(x => ({ ...x, supervisor: e.target.value }))}><option value="">Todas</option>{supervisoras.map(l => <option key={l}>{l}</option>)}</select></label>
        <label className="fo-f-persona"><span>Persona</span><input type="search" placeholder="Nombre (en cualquier orden) o código" value={f.persona} onChange={e => setF(x => ({ ...x, persona: e.target.value }))} /></label>
        {hayFiltro && <button className="btn-secondary fo-limpiar" onClick={() => setF(VACIO)}>Quitar filtros</button>}
        <p className="ind-rango">Del <b>{fCorta(rango.desde)}</b> al <b>{fCorta(rango.hasta)}</b> · {vis.length} auditoría{vis.length === 1 ? '' : 's'}{ant.length ? ` · se compara con las ${ant.length} del período anterior` : ''}</p>
      </div>}

      {!datos && <BloqueCargando alto={420} etiqueta="Leyendo las auditorías…" />}
      {datos && tab !== 'subir' && !todas.length && <div className="fo-bloque fo-vacio"><i className="fa-solid fa-clipboard-check"></i><h3>Todavía no hay auditorías</h3>
        <p>Sube el Excel «Aseguramiento_Indirectos_TM» para ver la conformidad, los incumplimientos más frecuentes, a quién reentrenar y qué supervisora audita cuánto.</p>
        {puedeSubir && <button className="btn-primary" onClick={() => irA('subir')}><i className="fa-solid fa-file-arrow-up"></i> Subir Excel</button>}</div>}

      {datos && todas.length > 0 && tab === 'panorama' && <PanoramaInd {...a} irA={irA} abrirPersona={abrir} />}
      {datos && todas.length > 0 && tab === 'items' && <ItemsInd items={a.items} mapa={a.mapa} abrirPersona={abrir} />}
      {datos && todas.length > 0 && tab === 'operarios' && <OperariosInd operarios={a.operarios} lista={f.persona || f.supervisor || f.labor ? [] : lista} abrirPersona={abrir} />}
      {datos && todas.length > 0 && tab === 'supervisores' && <SupervisoresInd supervisores={a.supervisores} />}
      {datos && todas.length > 0 && tab === 'auditorias' && <AuditoriasInd auditorias={vis} abrirPersona={abrir} />}
      {datos && tab === 'subir' && <SubirInd existentes={existentes} puedeSubir={puedeSubir} sinTabla={sinTabla} alGuardar={() => { cargar(); irA('panorama'); }} />}
      {persona && <DetalleOperario o={persona} onCerrar={() => setPersona(null)} />}

      <p className="fo-pie">La conformidad es el % de conformidad del proceso que trae el Excel de aseguramiento en cada auditoría (lo calcula la app de auditoría con el peso de cada ítem); el promedio es el de las auditorías del período. Los datos se guardan en la base de Bonificaciones.</p>
    </div>
  </>;
}
