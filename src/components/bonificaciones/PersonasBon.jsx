import { useEffect, useMemo, useRef, useState } from 'react';
import { guardarPersonas, quitarPersona, personasDeLaApp, limpiarPersona } from '../../lib/bonificaciones/datos';
import { normalizarRol } from '../../lib/bonificaciones/parametros';
import { validarArchivoExcel } from '../../lib/seguridad';
import { iniciarTarea } from '../../lib/actualizacionApp';
import { avisar } from '../../lib/avisos';
import { fmtN, lineaTxt } from './util';
import { useAtrasCierra } from '../../lib/atrasCierra';

const POR_PAGINA = 80;

export default function PersonasBon({ D, t, actualizar, soloLectura }) {
  const [q, setQ] = useState(''), [filtro, setFiltro] = useState('todos'), [pagina, setPagina] = useState(1);
  const [vista, setVista] = useState(null), [ocupado, setOcupado] = useState(''), [error, setError] = useState('');
  const [desdeApp, setDesdeApp] = useState(null), [nueva, setNueva] = useState(null);
  useAtrasCierra(desdeApp != null, () => setDesdeApp(null));   // v1.69.1 · «atrás» del teléfono cierra esta ventana
  const entrada = useRef(null);
  useEffect(() => setPagina(1), [q, filtro]);
  const roles = useMemo(() => Object.keys(D.params.roles).sort(), [D.params.roles]);
  const paqueteDe = p => D.params.roles[normalizarRol(p.rol)]?.[p.estado === 'NUEVO' ? 'nuevo' : 'antiguo'] ?? null;
  const conteo = useMemo(() => ({ total: D.personas.length, antiguos: D.personas.filter(p => p.estado !== 'NUEVO').length, nuevos: D.personas.filter(p => p.estado === 'NUEVO').length,
    sinPaquete: D.personas.filter(p => !paqueteDe(p)).length, retirados: D.personas.filter(p => p.activo === false || p.fecha_retiro).length }), [D.personas, D.params]);   // eslint-disable-line react-hooks/exhaustive-deps
  const lista = useMemo(() => {
    const s = q.trim().toUpperCase();
    return D.personas.filter(p => (!s || p.nombre.toUpperCase().includes(s) || String(p.colaborador_id).includes(s) || String(p.documento || '').includes(s) || (p.rol || '').includes(s))
      && (filtro === 'todos' || (filtro === 'sinpaquete' && !paqueteDe(p)) || (filtro === 'nuevos' && p.estado === 'NUEVO') || (filtro === 'antiguos' && p.estado !== 'NUEVO') || (filtro === 'retirados' && (p.activo === false || p.fecha_retiro)) || (filtro === 'restriccion' && p.restriccion)));
  }, [D.personas, q, filtro]);   // eslint-disable-line react-hooks/exhaustive-deps

  async function cambiar(p, cambios) {
    const nuevaFila = limpiarPersona({ ...p, ...cambios }, t.id);
    actualizar(prev => ({ ...prev, personas: prev.personas.map(x => (Number(x.colaborador_id) === Number(p.colaborador_id) ? { ...x, ...nuevaFila } : x)) }));
    try { await guardarPersonas(t.id, [nuevaFila]); }
    catch (e) { actualizar(prev => ({ ...prev, personas: prev.personas.map(x => (Number(x.colaborador_id) === Number(p.colaborador_id) ? p : x)) })); avisar(e.message || 'No se pudo guardar.', 'error'); }
  }
  async function quitar(p) {
    if (!confirm(`¿Quitar a ${p.nombre} de la temporada?\n\nTambién se borran sus datos de cada día (asistencia, calidad, cambios). Sus rendimientos de la app NO se tocan.`)) return;
    try { await quitarPersona(t.id, p.colaborador_id); actualizar(prev => { const m = new Map(prev.diaPersona); for (const [k, v] of m) if (Number(v.colaborador_id) === Number(p.colaborador_id)) m.delete(k); return { ...prev, personas: prev.personas.filter(x => Number(x.colaborador_id) !== Number(p.colaborador_id)), diaPersona: m }; }); avisar(`${p.nombre} ya no está en la temporada.`); }
    catch (e) { avisar(e.message || 'No se pudo quitar.', 'error'); }
  }
  async function agregarVarias(personas, mensaje) {
    const liberar = iniciarTarea(); setOcupado('guardando');
    try {
      await guardarPersonas(t.id, personas);
      const filas = personas.map(p => limpiarPersona(p, t.id));
      actualizar(prev => { const m = new Map(prev.personas.map(x => [Number(x.colaborador_id), x])); for (const f of filas) m.set(Number(f.colaborador_id), { ...(m.get(Number(f.colaborador_id)) || {}), ...f }); return { ...prev, personas: [...m.values()].sort((a, b) => a.nombre.localeCompare(b.nombre)) }; });
      avisar(mensaje); return true;
    } catch (e) { setError(e.message || 'No se pudo guardar.'); return false; }
    finally { liberar(); setOcupado(''); }
  }

  async function elegirBase(file) {
    setError(''); setVista(null);
    try {
      await validarArchivoExcel(file, { maxMB: 20 });
      setOcupado('leyendo');
      const { leerBase } = await import('../../lib/bonificaciones/archivos');
      const r = leerBase(await file.arrayBuffer(), { inicioTemporada: t.inicio });
      if (!r.personas.length) throw new Error('El archivo no trae personas con código y nombre.');
      const existentes = new Map(D.personas.map(p => [Number(p.colaborador_id), p]));
      setVista({ ...r, archivo: file.name, nuevas: r.personas.filter(p => !existentes.has(p.colaborador_id)).length, actualizadas: r.personas.filter(p => existentes.has(p.colaborador_id)).length,
        sinPaquete: r.personas.filter(p => !D.params.roles[normalizarRol(p.rol)]).map(p => p.rol || 'SIN ROL') });
    } catch (e) { setError(e.message || 'No se pudo leer el archivo.'); }
    setOcupado(''); if (entrada.current) entrada.current.value = '';
  }
  async function abrirDesdeApp() {
    try { const ps = await personasDeLaApp(); const ya = new Set(D.personas.map(p => Number(p.colaborador_id))); setDesdeApp({ lista: ps.filter(p => !ya.has(Number(p.id))), marcados: new Set(), q: '', estado: 'ANTIGUO', soloActivas: true }); }
    catch (e) { avisar(e.message || 'No se pudo leer Personas.', 'error'); }
  }
  async function descargar() { const { descargarPlantillaBase } = await import('../../lib/bonificaciones/archivos'); descargarPlantillaBase(D.personas); }

  const sinPaqueteRoles = [...new Set(D.personas.filter(p => !paqueteDe(p)).map(p => p.rol || 'SIN ROL'))];

  return (
    <div className="bon-personas">
      <section className="cards bon-kpis">
        <div className="card"><div className="icon"><i className="fa-solid fa-users"></i></div><div><span>En la temporada</span><h2>{fmtN(conteo.total)}</h2><small>{fmtN(conteo.antiguos)} antiguos · {fmtN(conteo.nuevos)} nuevos</small></div></div>
        <div className={`card ${conteo.sinPaquete ? 'acento-vino' : ''}`}><div className="icon"><i className="fa-solid fa-triangle-exclamation"></i></div><div><span>Sin paquete</span><h2>{fmtN(conteo.sinPaquete)}</h2><small>{conteo.sinPaquete ? 'su rol no está en Parámetros' : 'todos tienen paquete'}</small></div></div>
        <div className="card"><div className="icon"><i className="fa-solid fa-user-slash"></i></div><div><span>Retirados</span><h2>{fmtN(conteo.retirados)}</h2><small>{D.params.pagar_retirados ? 'se les paga' : 'no se les paga'}</small></div></div>
      </section>

      {!soloLectura && (
        <section className="panel">
          <div className="panel-header"><div><h2><i className="fa-solid fa-user-plus"></i> Sumar personas</h2><p>Sube la base (los mismos títulos de la hoja BASE INICIAL) o tráelas del catálogo de Personas. Si alguien ya estaba, se actualizan sus datos.</p></div></div>
          <div className="bon-acciones">
            <input ref={entrada} type="file" accept=".xlsx,.xls,.xlsm" hidden onChange={e => e.target.files?.[0] && elegirBase(e.target.files[0])} />
            <button className="btn btn-primary" disabled={!!ocupado} onClick={() => entrada.current?.click()}>{ocupado === 'leyendo' ? <><i className="fa-solid fa-spinner fa-spin"></i> Leyendo…</> : <><i className="fa-solid fa-file-excel"></i> Subir base (Excel)</>}</button>
            <button className="btn btn-secondary" onClick={abrirDesdeApp}><i className="fa-solid fa-users"></i> Desde Personas de la app</button>
            <button className="btn btn-secondary" onClick={() => setNueva({ colaborador_id: '', nombre: '', documento: '', estado: 'ANTIGUO', rol: '', linea: '' })}><i className="fa-solid fa-plus"></i> Una a mano</button>
            <button className="btn btn-secondary" onClick={descargar}><i className="fa-solid fa-download"></i> {D.personas.length ? 'Descargar la base' : 'Descargar plantilla'}</button>
          </div>
          {error && <p className="bon-error"><i className="fa-solid fa-circle-exclamation"></i> {error}</p>}
          {vista && (
            <div className="bon-vista">
              <p><b>{vista.archivo}</b> · hoja «{vista.hoja}»: <b>{fmtN(vista.personas.length)}</b> personas — <b>{fmtN(vista.nuevas)}</b> nuevas y <b>{fmtN(vista.actualizadas)}</b> que ya estaban (se actualizan).{vista.sinCodigo ? ` ${vista.sinCodigo} filas sin código no se usan.` : ''}</p>
              {vista.sinPaquete.length > 0 && <p className="bon-nota aviso"><i className="fa-solid fa-triangle-exclamation"></i> {vista.sinPaquete.length} persona{vista.sinPaquete.length === 1 ? '' : 's'} con un rol que no está en Parámetros ({[...new Set(vista.sinPaquete)].slice(0, 8).join(', ')}): quedarán «sin paquete» hasta que agregues ese rol.</p>}
              <p className="bon-nota"><i className="fa-solid fa-circle-info"></i> Antiguo/nuevo se toma de la columna ANTIGÜEDAD; si no está, es «nuevo» quien ingresó desde el inicio de la temporada.</p>
              <div className="bon-acciones"><button className="btn btn-primary" disabled={ocupado === 'guardando'} onClick={async () => { if (await agregarVarias(vista.personas, `Base guardada: ${fmtN(vista.personas.length)} personas.`)) setVista(null); }}><i className="fa-solid fa-floppy-disk"></i> Guardar</button><button className="btn btn-secondary" onClick={() => setVista(null)}>Cancelar</button></div>
            </div>
          )}
          {nueva && (
            <div className="bon-vista bon-form-persona">
              <label>Código<input type="number" min="1" value={nueva.colaborador_id} onChange={e => setNueva({ ...nueva, colaborador_id: e.target.value })} /></label>
              <label>Nombre<input value={nueva.nombre} maxLength={160} onChange={e => setNueva({ ...nueva, nombre: e.target.value })} /></label>
              <label>Documento<input value={nueva.documento} onChange={e => setNueva({ ...nueva, documento: e.target.value.replace(/\D/g, '') })} /></label>
              <label>Estado<select value={nueva.estado} onChange={e => setNueva({ ...nueva, estado: e.target.value })}><option value="ANTIGUO">Antiguo</option><option value="NUEVO">Nuevo</option></select></label>
              <label>Rol<select value={nueva.rol} onChange={e => setNueva({ ...nueva, rol: e.target.value })}><option value="">Elige…</option>{roles.map(r => <option key={r}>{r}</option>)}</select></label>
              <label>Línea<select value={nueva.linea} onChange={e => setNueva({ ...nueva, linea: e.target.value })}><option value="">Sin línea</option>{[1, 2, 3, 4, 5, 6].map(n => <option key={n} value={n}>Línea {n}</option>)}</select></label>
              <div className="bon-acciones"><button className="btn btn-primary" disabled={!Number(nueva.colaborador_id) || !nueva.nombre.trim() || !nueva.rol} onClick={async () => {
                if (D.personas.some(p => Number(p.colaborador_id) === Number(nueva.colaborador_id)) && !confirm('Ese código ya está en la temporada. ¿Reemplazar sus datos?')) return;
                if (await agregarVarias([{ ...nueva, colaborador_id: Number(nueva.colaborador_id), activo: true }], `${nueva.nombre} sumada a la temporada.`)) setNueva(null);
              }}><i className="fa-solid fa-floppy-disk"></i> Guardar</button><button className="btn btn-secondary" onClick={() => setNueva(null)}>Cancelar</button></div>
            </div>
          )}
        </section>
      )}

      {desdeApp && (
        <div className="bon-modal-fondo" role="dialog" aria-modal="true" aria-label="Sumar desde Personas" onMouseDown={e => { if (e.target === e.currentTarget) setDesdeApp(null); }}>
          <div className="bon-modal">
            <header><h3><i className="fa-solid fa-users"></i> Sumar desde Personas</h3><button className="cph-x" onClick={() => setDesdeApp(null)} aria-label="Cerrar"><i className="fa-solid fa-xmark"></i></button></header>
            <div className="bon-filtros">
              <label className="bon-buscar"><i className="fa-solid fa-magnifying-glass"></i><input type="search" autoFocus placeholder="Buscar…" value={desdeApp.q} onChange={e => setDesdeApp({ ...desdeApp, q: e.target.value })} /></label>
              <label className="bon-check"><input type="checkbox" checked={desdeApp.soloActivas} onChange={e => setDesdeApp({ ...desdeApp, soloActivas: e.target.checked })} /> Solo activas</label>
              <label>Entran como<select value={desdeApp.estado} onChange={e => setDesdeApp({ ...desdeApp, estado: e.target.value })}><option value="ANTIGUO">Antiguos</option><option value="NUEVO">Nuevos</option></select></label>
            </div>
            {(() => { const s = desdeApp.q.trim().toUpperCase(); const L2 = desdeApp.lista.filter(p => (!desdeApp.soloActivas || p.activo !== false) && (!s || p.nombre.toUpperCase().includes(s) || String(p.id).includes(s))); return (
              <>
                <div className="bon-acciones"><button className="btn btn-secondary btn-sm" onClick={() => setDesdeApp({ ...desdeApp, marcados: new Set([...desdeApp.marcados, ...L2.map(p => p.id)]) })}>Marcar las {L2.length} visibles</button><button className="btn btn-secondary btn-sm" onClick={() => setDesdeApp({ ...desdeApp, marcados: new Set() })}>Desmarcar</button></div>
                <ul className="bon-lista-sel">{L2.slice(0, 300).map(p => (
                  <li key={p.id}><label><input type="checkbox" checked={desdeApp.marcados.has(p.id)} onChange={e => { const m = new Set(desdeApp.marcados); e.target.checked ? m.add(p.id) : m.delete(p.id); setDesdeApp({ ...desdeApp, marcados: m }); }} /> <span>{p.nombre}</span><small>código {p.id}{p.rol ? ` · ${p.rol}` : ''}</small></label></li>))}
                  {!L2.length && <li className="bon-vacio">Todas ya están en la temporada o nadie coincide.</li>}</ul>
              </>); })()}
            <footer><span>{desdeApp.marcados.size} marcadas · el rol se toma de Personas (bonchador si no tiene); puedes cambiarlo después.</span>
              <button className="btn btn-primary" disabled={!desdeApp.marcados.size || ocupado === 'guardando'} onClick={async () => {
                const sel = desdeApp.lista.filter(p => desdeApp.marcados.has(p.id)).map(p => ({ colaborador_id: Number(p.id), nombre: p.nombre, estado: desdeApp.estado, rol: normalizarRol(p.rol || 'BONCHADOR'), activo: true }));
                if (await agregarVarias(sel, `${sel.length} personas sumadas a la temporada.`)) setDesdeApp(null);
              }}><i className="fa-solid fa-user-plus"></i> Sumar</button></footer>
          </div>
        </div>
      )}

      <section className="panel">
        <div className="panel-header"><div><h2><i className="fa-solid fa-table-list"></i> Base de la temporada</h2><p>Lo que cambies aquí vale para todos los días. Para un cambio de un solo día, usa Día a día.</p></div></div>
        {sinPaqueteRoles.length > 0 && <p className="bon-nota aviso"><i className="fa-solid fa-triangle-exclamation"></i> Roles sin paquete: {sinPaqueteRoles.join(', ')}. Asígnales paquete en Parámetros → Roles, o cámbiales el rol.</p>}
        <div className="bon-filtros">
          <label className="bon-buscar"><i className="fa-solid fa-magnifying-glass"></i><input type="search" placeholder="Buscar nombre, código, documento o rol…" value={q} onChange={e => setQ(e.target.value)} /></label>
          <select value={filtro} onChange={e => setFiltro(e.target.value)} aria-label="Filtrar"><option value="todos">Todas</option><option value="antiguos">Antiguos</option><option value="nuevos">Nuevos</option><option value="sinpaquete">Sin paquete</option><option value="retirados">Retirados</option><option value="restriccion">Con restricción</option></select>
        </div>
        <div className="table-wrapper">
          <table className="bon-tabla" data-sin-tarjetas>
            <thead><tr><th>Código</th><th>Nombre</th><th>Documento</th><th>Estado</th><th>Rol</th><th>Línea</th><th className="num">Paquete</th><th title="Restricción médica">Restr.</th><th>Activo</th>{!soloLectura && <th></th>}</tr></thead>
            <tbody>{lista.slice(0, pagina * POR_PAGINA).map(p => { const paq = paqueteDe(p); return (
              <tr key={p.colaborador_id} className={p.activo === false || p.fecha_retiro ? 'bon-no-cobra' : ''}>
                <td>{p.colaborador_id}</td><td className="bon-nombre">{p.nombre}</td><td>{p.documento || '—'}</td>
                <td><select disabled={soloLectura} value={p.estado} onChange={e => cambiar(p, { estado: e.target.value })} aria-label="Estado"><option value="ANTIGUO">Antiguo</option><option value="NUEVO">Nuevo</option></select></td>
                <td><select disabled={soloLectura} value={normalizarRol(p.rol)} onChange={e => cambiar(p, { rol: e.target.value || null })} aria-label="Rol"><option value="">Sin rol</option>{!roles.includes(normalizarRol(p.rol)) && p.rol && <option value={normalizarRol(p.rol)}>{normalizarRol(p.rol)} (sin paquete)</option>}{roles.map(r => <option key={r} value={r}>{r}</option>)}</select></td>
                <td><select disabled={soloLectura} value={p.linea ?? ''} onChange={e => cambiar(p, { linea: e.target.value === '' ? null : Number(e.target.value) })} aria-label="Línea"><option value="">{lineaTxt(null)}</option>{[1, 2, 3, 4, 5, 6, 7, 8].map(n => <option key={n} value={n}>Línea {n}</option>)}</select></td>
                <td className="num">{paq ? <span className="bon-paq" title={D.params.paquetes[paq]?.nombre}>{paq}</span> : <span className="bon-mal">—</span>}</td>
                <td className="centro"><input type="checkbox" disabled={soloLectura} checked={!!p.restriccion} onChange={e => cambiar(p, { restriccion: e.target.checked })} aria-label="Restricción" /></td>
                <td className="bon-activo"><select disabled={soloLectura} value={p.activo === false || p.fecha_retiro ? 'RETIRO' : 'ACTIVO'} onChange={e => cambiar(p, e.target.value === 'ACTIVO' ? { activo: true, fecha_retiro: null } : { activo: false })} aria-label="Activo"><option value="ACTIVO">Activo</option><option value="RETIRO">Retiro</option></select>
                  {(p.activo === false || p.fecha_retiro) && <input type="date" disabled={soloLectura} min={t.inicio} max={t.fin} value={p.fecha_retiro || ''} title="Desde qué día ya no trabaja (vacío = no se sabe; cuenta todos sus días)" onChange={e => cambiar(p, { fecha_retiro: e.target.value || null, activo: false })} aria-label="Fecha de retiro" />}</td>
                {!soloLectura && <td><button className="icon-btn" title="Quitar de la temporada" aria-label="Quitar de la temporada" onClick={() => quitar(p)}><i className="fa-solid fa-trash"></i></button></td>}
              </tr>); })}</tbody>
          </table>
        </div>
        {lista.length > pagina * POR_PAGINA && <div className="bon-acciones"><button className="btn btn-secondary" onClick={() => setPagina(x => x + 1)}>Mostrar más ({lista.length - pagina * POR_PAGINA} restantes)</button></div>}
        {!lista.length && <p className="bon-vacio">{D.personas.length ? 'Nadie coincide con el filtro.' : 'Todavía no hay personas en la temporada.'}</p>}
      </section>
    </div>
  );
}
