import { useCallback, useEffect, useMemo, useState } from 'react';
import { buscarPersonas } from '../../lib/buscarColaborador';
import { listarParesDia, asignarClasificador, quitarPar } from '../../lib/clasificadores';
import { avisar } from '../../lib/avisos';
import { getRendimientoPersonasDia } from '../../lib/lineas';
import { CifraDev } from '../devoluciones/PiezasDevLineas';

/** Buscador por NOMBRE o por CÓDIGO (el corto/mesa o el Emp.Cod) que devuelve la persona elegida. */
function BuscadorNombre({ etiqueta, paso, opciones, bloqueadas = [], elegido, onElegir, placeholder, vacio }) {
  const [texto, setTexto] = useState('');
  const [abierto, setAbierto] = useState(false);
  const resultados = useMemo(() => (texto.trim() ? buscarPersonas(opciones, texto, 8) : opciones.slice(0, 8)), [opciones, texto]);
  // v1.57.2: si alguien NO se puede elegir, igual sale al buscarlo, en gris y con el porqué
  const bloqueadasVistas = useMemo(() => (texto.trim() ? buscarPersonas(bloqueadas, texto, 4) : []), [bloqueadas, texto]);
  const e = opciones.find(o => o.id === elegido);
  return (
    <div className="asig-clasif-campo">
      <span className="asignacion-paso-num">{paso}</span>
      <div className="asignacion-paso-campo">
        <label>{etiqueta}</label>
        {e ? (
          <div className="asig-clasif-elegido"><b>{e.nombre}</b>{e.sub && <small>{e.sub}</small>}<button className="btn-secondary" onClick={() => { onElegir(null); setTexto(''); }} aria-label="Cambiar"><i className="fa-solid fa-xmark"></i></button></div>
        ) : (
          <div className="search asig-clasif-busca">
            <i className="fa-solid fa-magnifying-glass"></i>
            <input type="text" value={texto} maxLength={60} placeholder={placeholder} onFocus={() => setAbierto(true)} onChange={ev => { setTexto(ev.target.value); setAbierto(true); }} onBlur={() => setTimeout(() => setAbierto(false), 150)} />
            {abierto && (
              <ul className="asig-clasif-lista" role="listbox">
                {resultados.map(o => <li key={o.id}><button role="option" onMouseDown={ev => ev.preventDefault()} onClick={() => { onElegir(o.id); setTexto(''); setAbierto(false); }}><b>{o.nombre}</b>{o.sub && <small>{o.sub}</small>}</button></li>)}
                {bloqueadasVistas.map(o => <li key={`b${o.id}`} className="asig-clasif-bloqueada"><div title={o.motivo}><b>{o.nombre}</b><small>{o.sub}</small><em><i className="fa-solid fa-circle-info"></i> {o.motivo}</em></div></li>)}
                {resultados.length === 0 && bloqueadasVistas.length === 0 && <li className="asig-clasif-vacio">{texto.trim() ? 'No encontré a nadie con ese nombre o código: no está en el módulo Personas. Agrégala allí (o sube la nómina) y vuelve a buscarla.' : vacio}</li>}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * "Asigna un clasificador a un bonchador": cada día, un clasificador (persona del módulo Personas) con un bonchador.
 * Ese día el clasificador toma la asistencia, el rendimiento y las devoluciones del bonchador en el Tablero Integrado del Colaborador.
 */
export default function AsignarClasificador({ fecha, esHoy, asignaciones, personas, codigoDe, puedeModificar, devInfo, metaHora }) {
  const [rendBon, setRendBon] = useState(new Map());
  const [pares, setPares] = useState([]);
  const [disponible, setDisponible] = useState(true);
  const [clasificador, setClasificador] = useState(null);
  const [bonchador, setBonchador] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const cargar = useCallback(async () => {
    try { const r = await listarParesDia(fecha); setPares(r.pares); setDisponible(r.disponible); } catch (e) { avisar(e.message || 'No se pudieron leer las asignaciones.', 'error'); }
  }, [fecha]);
  useEffect(() => { setClasificador(null); setBonchador(null); cargar(); }, [cargar]);

  useEffect(() => {
    let vivo = true;
    getRendimientoPersonasDia(fecha, pares.map(p => p.bonchador_id)).then(r => vivo && setRendBon(r)).catch(() => vivo && setRendBon(new Map()));
    return () => { vivo = false; };
  }, [fecha, pares]);

  const nombres = useMemo(() => new Map(personas.map(p => [p.id, p.nombre])), [personas]);
  // Código corto de cada persona (mesa o el del turno/histórico) y su Emp.Cod: se puede buscar por cualquiera de los dos
  const mesaDe = useMemo(() => new Map(personas.map(p => [p.id, p.mesa])), [personas]);
  const codigo = useCallback(id => (codigoDe ? codigoDe(id, mesaDe.get(id)) : mesaDe.get(id)) ?? null, [codigoDe, mesaDe]);
  const conCodigos = (id, nombre, sub) => { const c = codigo(id), emp = id < 900000000 ? String(id) : null;
    return { id, nombre, codigo: c, emp, sub: [c != null ? `Código ${c}` : null, emp ? `Emp.Cod ${emp}` : null, sub].filter(Boolean).join(' · ') }; };
  const bonchadoresDelDia = useMemo(() => {
    const vistos = new Map();
    for (const a of asignaciones) if (!vistos.has(a.colaborador_id)) vistos.set(a.colaborador_id, conCodigos(a.colaborador_id, (/^Emp\.Cod /.test(a.colaborador || '') ? null : a.colaborador) || nombres.get(a.colaborador_id) || `Emp.Cod ${a.colaborador_id}`, `${a.formadora} · ${a.linea}`));
    return [...vistos.values()].sort((x, y) => x.nombre.localeCompare(y.nombre));
  }, [asignaciones, codigo, nombres]);
  // v1.57.2: CUALQUIER persona activa puede ser bonchador o clasificador (antes el bonchador tenía que estar asignado a un formador).
  // Quien no se puede elegir no se esconde: sale en gris con el motivo.
  const asigDeId = useMemo(() => new Map(asignaciones.map(a => [a.colaborador_id, a])), [asignaciones]);
  const yaClasificadores = useMemo(() => new Map(pares.map(p => [p.clasificador_id, p])), [pares]);
  // v1.57.3: CUALQUIER persona de la base (activa o inactiva) puede ser bonchador o clasificador. Lo único que no se puede es la misma
  // persona en los dos pasos (la base no lo permite). Lo demás se avisa en la línea de abajo del nombre, sin bloquear.
  const subDe = useCallback(p => {
    const a = asigDeId.get(p.id);
    const partes = [a ? `${a.formadora} · ${a.linea}` : (p.rol || 'sin línea este día')];
    if (p.activo === false) partes.push('inactiva en Personas');
    const par = yaClasificadores.get(p.id);
    if (par) partes.push(`ya clasifica a ${nombres.get(par.bonchador_id) || `ID ${par.bonchador_id}`} (si la eliges, se cambia)`);
    return partes.join(' · ');
  }, [asigDeId, yaClasificadores, nombres]);
  const motivo = useCallback((p, otro) => {
    if (otro != null && p.id === otro) return 'Ya la elegiste en el otro paso: el bonchador y el clasificador deben ser personas distintas.';
    return null;
  }, []);
  const repartir = otro => {
    const ok = [], no = [];
    for (const p of personas) { const m = motivo(p, otro); (m ? no : ok).push(m ? { ...conCodigos(p.id, p.nombre, subDe(p)), motivo: m } : conCodigos(p.id, p.nombre, subDe(p))); }
    // primero los asignados a un formador este día, luego las activas, al final las inactivas
    const act = new Map(personas.map(p => [p.id, p.activo !== false]));
    ok.sort((x, y) => (asigDeId.has(y.id) - asigDeId.has(x.id)) || (act.get(y.id) - act.get(x.id)) || x.nombre.localeCompare(y.nombre));
    return { ok, no };
  };
  const opcBonchador = useMemo(() => repartir(clasificador), [personas, motivo, clasificador, subDe, codigo]);
  const candidatos = useMemo(() => repartir(bonchador), [personas, motivo, bonchador, subDe, codigo]);
  const asigDe = useMemo(() => new Map(asignaciones.map(a => [a.colaborador_id, a])), [asignaciones]);
  // Igual que la tabla de bonchadores: ordenadas por línea y formadora
  const filasPares = useMemo(() => [...pares].sort((x, y) => {
    const a = asigDe.get(x.bonchador_id), b = asigDe.get(y.bonchador_id);
    return String(a?.linea || '~').localeCompare(String(b?.linea || '~'), 'es', { numeric: true }) || String(a?.formadora || '').localeCompare(String(b?.formadora || ''), 'es') || (nombres.get(x.bonchador_id) || '').localeCompare(nombres.get(y.bonchador_id) || '', 'es');
  }), [pares, asigDe, nombres]);
  const infoBonchador = useMemo(() => new Map(bonchadoresDelDia.map(b => [b.id, b])), [bonchadoresDelDia]);

  async function asignar() {
    if (!clasificador || !bonchador) return;
    setGuardando(true);
    try { await asignarClasificador({ fecha, clasificadorId: clasificador, bonchadorId: bonchador }); avisar('Clasificador asignado.'); setClasificador(null); setBonchador(null); await cargar(); }
    catch (e) { avisar(e.message || 'No se pudo asignar.', 'error'); } finally { setGuardando(false); }
  }
  async function quitar(id) {
    try { await quitarPar(id); await cargar(); avisar('Asignación quitada.'); } catch (e) { avisar(e.message || 'No se pudo quitar.', 'error'); }
  }

  return (
    <section className="step-panel asig-clasif">
      <h3><i className="fa-solid fa-people-arrows"></i> Asigna un clasificador a un bonchador · {fecha.split('-').reverse().join('/')}{esHoy ? ' (hoy)' : ''}</h3>
      <p className="asig-clasif-ayuda">
        Cada día se asigna un <b>clasificador</b> (una persona del módulo Personas) a un <b>bonchador</b>. Ese día el clasificador toma, en el <b>Tablero Integrado del Colaborador</b>, la <b>asistencia</b> (cuenta como si hubiera venido),
        el <b>rendimiento</b> y las <b>devoluciones</b> de su bonchador. Si mañana lo cambias de bonchador, cada día guarda lo del bonchador de ese día.
      </p>
      {!disponible && <div className="alert-inline"><i className="fa-solid fa-triangle-exclamation"></i> Falta preparar la base de datos: ejecuta la <b>sección 29</b> del archivo <code>migracion_autenticacion.sql</code> en Supabase.</div>}

      {pares.length > 0 ? (
        <div className="table-scroll asig-clasif-tabla">
          <table>
            <thead><tr><th>Clasificador</th><th>Bonchador</th><th>Formador</th><th>Línea</th><th className="th-dev" title="Rendimiento del bonchador ese día (tallos por hora trabajada). El clasificador toma este mismo número.">Rendimiento<small>tallos/h · hoy</small></th>{devInfo?.ver && <th className="th-dev" title="Devoluciones del bonchador en el período elegido en «Devoluciones». El clasificador toma estas mismas.">Devoluciones<small>{devInfo.etiqueta}</small></th>}{puedeModificar && <th>Acción</th>}</tr></thead>
            <tbody>
              {filasPares.map(p => { const b = infoBonchador.get(p.bonchador_id); const r = rendBon.get(p.bonchador_id); return (
                <tr key={p.id}>
                  <td><strong>{nombres.get(p.clasificador_id) || `ID ${p.clasificador_id}`}</strong><small className="asig-clasif-cod">{[codigo(p.clasificador_id) != null ? `Código ${codigo(p.clasificador_id)}` : null, p.clasificador_id < 900000000 ? `Emp.Cod ${p.clasificador_id}` : null].filter(Boolean).join(' · ')}</small></td>
                  <td><i className="fa-solid fa-arrow-right-long asig-clasif-flecha"></i> <strong>{nombres.get(p.bonchador_id) || `ID ${p.bonchador_id}`}</strong>{(b?.codigo ?? codigo(p.bonchador_id)) != null && <small className="asig-clasif-cod">Código {b?.codigo ?? codigo(p.bonchador_id)}</small>}</td>
                  <td>{asigDe.get(p.bonchador_id)?.formadora || '—'}</td>
                  <td>{asigDe.get(p.bonchador_id)?.linea || '—'}</td>
                  <td className="td-dev">{r?.rendimiento != null ? <span className={metaHora && r.rendimiento < metaHora ? 'tab-rojo' : 'tab-verde'} style={{ padding: '2px 8px', borderRadius: 8 }}>{r.rendimiento}</span> : <span className="asig-clasif-sin">—</span>}</td>
                  {devInfo?.ver && <td className="td-dev"><CifraDev valor={devInfo.valor(p.bonchador_id)} ultima={devInfo.ultima} periodo={devInfo.periodo} fecha={fecha} /></td>}
                  {puedeModificar && <td><button title="Quitar esta asignación" onClick={() => quitar(p.id)}><i className="fa-solid fa-trash"></i></button></td>}
                </tr>
              ); })}
            </tbody>
          </table>
        </div>
      ) : disponible && <p className="asig-clasif-ninguno">Este día todavía no tiene clasificadores asignados.</p>}

      {puedeModificar ? (
        <div className="asig-clasif-form">
          <BuscadorNombre paso="1" etiqueta="Bonchador (cualquier persona de la base, activa o inactiva)" opciones={opcBonchador.ok} bloqueadas={opcBonchador.no} elegido={bonchador} onElegir={setBonchador} placeholder="Busca al bonchador por nombre o código…" vacio="No hay personas en el módulo Personas." />
          <BuscadorNombre paso="2" etiqueta="Clasificador (cualquier persona de la base, activa o inactiva)" opciones={candidatos.ok} bloqueadas={candidatos.no} elegido={clasificador} onElegir={setClasificador} placeholder="Busca al clasificador por nombre o código…" vacio="No hay más personas disponibles." />
          <button className="btn-primary" onClick={asignar} disabled={!clasificador || !bonchador || guardando || !disponible}><i className={`fa-solid ${guardando ? 'fa-spinner fa-spin' : 'fa-link'}`}></i> Asignar clasificador</button>
        </div>
      ) : <p className="asig-clasif-ninguno"><i className="fa-solid fa-eye"></i> Solo visualización: quien tiene este rol no puede asignar ni quitar.</p>}
    </section>
  );
}
