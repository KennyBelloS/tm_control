import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';
import { ROL_LABEL } from '../../lib/roles';
import { idDispositivo, cambiarAcceso } from '../../lib/dispositivo';
import { avisar } from '../../lib/avisos';

const ICONO = { celular: 'fa-mobile-screen', tablet: 'fa-mobile-screen', computador: 'fa-desktop' };
const TIPO_TXT = { celular: 'Celular', tablet: 'Tablet', computador: 'Computador' };
const iniciales = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(p => p[0]).join('').toUpperCase();
const hace = iso => {
  if (!iso) return '—';
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
  if (m < 2) return 'ahora mismo'; if (m < 60) return `hace ${m} min`; const h = Math.round(m / 60); if (h < 24) return `hace ${h} h`;
  const d = Math.round(h / 24); return d < 30 ? `hace ${d} ${d === 1 ? 'día' : 'días'}` : new Date(iso).toLocaleDateString('es-CO', { day: '2-digit', month: 'short', year: '2-digit' });
};
const esLocal = ip => !ip || /^(::1|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|f[cd][0-9a-f]{2}:|fe80:)/i.test(String(ip));   // red propia: no se puede ubicar (pasa al probar en tu computador)
// v1.53.5: la ciudad que da la conexión casi nunca es la real (los celulares salen a internet por Barranquilla, Bogotá…), así que solo se muestra el país.
const PAISES = { CO: 'Colombia', US: 'Estados Unidos', EC: 'Ecuador', PE: 'Perú', VE: 'Venezuela', MX: 'México', ES: 'España' };
const lugar = r => (r.pais ? PAISES[String(r.pais).toUpperCase()] || r.pais : null);

/** Seguridad → quién entra, desde dónde y con qué dispositivo; y desde aquí mismo se le puede denegar la entrada a una persona. */
export default function AccesosDispositivos({ usuarios = [] }) {
  const [estado, setEstado] = useState({ cargando: true, filas: [], bloqueados: new Set(), falta: false });
  const [filtro, setFiltro] = useState('todos'), [q, setQ] = useState(''), [abierta, setAbierta] = useState(null), [trabajando, setTrabajando] = useState('');
  const [miId, setMiId] = useState(null);
  const miDisp = useMemo(() => { try { return idDispositivo(); } catch { return null; } }, []);
  const cargar = useCallback(async () => {
    const [a, b, s] = await Promise.all([
      supabase.from('accesos_dispositivos').select('*').order('ultima_vez', { ascending: false }).limit(400),
      supabase.from('dispositivos_bloqueados').select('dispositivo_id'),
      supabase.auth.getSession().catch(() => null)
    ]);
    setMiId(s?.data?.session?.user?.id || null);
    const falta = !!a.error && /does not exist|schema cache|Could not find|42P01|PGRST205/i.test(`${a.error.code || ''} ${a.error.message || ''}`);
    setEstado({ cargando: false, filas: a.error ? [] : (a.data || []), bloqueados: new Set((b.data || []).map(x => x.dispositivo_id)), falta, error: a.error && !falta ? a.error.message : '' });
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const porUsuario = useMemo(() => {
    const info = Object.fromEntries(usuarios.map(u => [u.id, u]));
    const m = new Map();
    for (const f of estado.filas) { const g = m.get(f.usuario_id) || { id: f.usuario_id, nombre: info[f.usuario_id]?.nombre || f.usuario_nombre || 'Sin nombre', rol: info[f.usuario_id]?.rol, activo: info[f.usuario_id]?.activo !== false, equipos: [] }; g.equipos.push(f); m.set(f.usuario_id, g); }
    return [...m.values()].map(g => {
      const equipos = g.equipos.filter(e => (filtro === 'todos' || (filtro === 'denegados' ? estado.bloqueados.has(e.dispositivo_id) : e.tipo === filtro)));
      return { ...g, equipos, todos: g.equipos, ultima: g.equipos[0]?.ultima_vez, denegado: g.equipos.length > 0 && g.equipos.every(e => estado.bloqueados.has(e.dispositivo_id)) };
    }).filter(g => g.equipos.length && (!q.trim() || [g.nombre, ...g.todos.map(e => `${e.ciudad || ''} ${e.pais || ''} ${e.ip || ''} ${e.navegador || ''}`)].join(' ').toLowerCase().includes(q.trim().toLowerCase())))
      .sort((a, b) => String(b.ultima).localeCompare(String(a.ultima)));
  }, [estado, usuarios, filtro, q]);

  const total = useMemo(() => ({ personas: new Set(estado.filas.map(f => f.usuario_id)).size, equipos: estado.filas.length, denegados: estado.filas.filter(f => estado.bloqueados.has(f.dispositivo_id)).length, ciudades: new Set(estado.filas.map(f => f.ciudad).filter(Boolean)).size }), [estado]);

  async function cambiar(accion, g, equipo, cuenta) {
    const clave = `${g.id}-${accion}`; setTrabajando(clave);
    try {
      const r = await cambiarAcceso({ accion, usuarioId: g.id, dispositivoId: equipo.dispositivo_id, cuenta });
      avisar(accion === 'bloquear' ? `Entrada denegada a ${g.nombre}${cuenta ? ' (equipos y cuenta)' : ` (${r.equipos} ${r.equipos === 1 ? 'equipo' : 'equipos'})`}.` : `Se le devolvió la entrada a ${g.nombre}.`);
      setAbierta(null); await cargar();
    } catch (e) { avisar(e.message || 'No se pudo cambiar el acceso.', 'error'); } finally { setTrabajando(''); }
  }

  return (
    <section className="seg-sec acc" aria-labelledby="acc-t">
      <div className="seg-sec-cab"><h2 id="acc-t"><i className="fa-solid fa-user-lock"></i> Quién entra, desde dónde y con qué</h2></div>
      {estado.cargando ? <p className="seg-vacio">Revisando los accesos…</p>
        : estado.falta ? <div className="alert warn"><i className="fa-solid fa-circle-info"></i> Falta preparar la base: corre <code>supabase/migracion_accesos.sql</code> en Supabase → SQL Editor y vuelve a entrar. Después aquí verás cada acceso y podrás denegarlo.</div>
        : estado.error ? <div className="alert err"><i className="fa-solid fa-circle-exclamation"></i> No se pudieron leer los accesos: {estado.error}</div>
        : (<>
          <dl className="acc-resumen">
            <div><dt>Personas</dt><dd>{total.personas}</dd></div><div><dt>Equipos</dt><dd>{total.equipos}</dd></div>
            <div><dt>Ciudades</dt><dd>{total.ciudades}</dd></div><div className={total.denegados ? 'rojo' : ''}><dt>Denegados</dt><dd>{total.denegados}</dd></div>
          </dl>
          <div className="acc-barra">
            <div className="seg-per" role="tablist" aria-label="Filtrar accesos">{[['todos', 'Todos'], ['celular', 'Celular'], ['computador', 'Computador'], ['tablet', 'Tablet'], ['denegados', 'Denegados']].map(([k, t]) => <button key={k} role="tab" aria-selected={filtro === k} className={filtro === k ? 'on' : ''} onClick={() => setFiltro(k)}>{t}</button>)}</div>
            <label className="acc-buscar"><i className="fa-solid fa-magnifying-glass"></i><input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Buscar persona, ciudad o IP" aria-label="Buscar accesos" /></label>
          </div>
          {porUsuario.length === 0 ? <p className="seg-vacio">{estado.filas.length === 0 ? 'Todavía no hay accesos anotados: se empiezan a registrar cuando las personas entran con esta versión de la app.' : 'Ningún acceso coincide con ese filtro.'}</p> : (
            <ul className="acc-personas">
              {porUsuario.map(g => (
                <li key={g.id} className={`acc-persona ${g.denegado ? 'denegado' : ''}`}>
                  <header><span className="acc-av">{iniciales(g.nombre)}</span>
                    <div><b>{g.nombre}</b>{g.rol && <span className={`rol-pill rol-${g.rol}`}>{ROL_LABEL[g.rol] || g.rol}</span>}{!g.activo && <em className="acc-tag cerrada">cuenta cerrada</em>}{g.denegado && <em className="acc-tag neg">entrada denegada</em>}</div>
                    <small>última vez {hace(g.ultima)} · {g.todos.length} {g.todos.length === 1 ? 'equipo' : 'equipos'}</small></header>
                  <ul className="acc-equipos">
                    {g.equipos.map(e => {
                      const neg = estado.bloqueados.has(e.dispositivo_id), yo = e.dispositivo_id === miDisp, suyo = g.id === miId, abre = abierta === `${g.id}|${e.dispositivo_id}`;
                      return (
                        <li key={e.id} className={neg ? 'neg' : ''}>
                          <i className={`fa-solid ${ICONO[e.tipo] || 'fa-desktop'} acc-ico`} title={TIPO_TXT[e.tipo] || 'Equipo'}></i>
                          <div className="acc-info"><b>{e.navegador || 'Navegador'}{e.sistema ? ` · ${e.sistema}` : ''}</b>
                            <span><i className="fa-solid fa-location-dot"></i> {lugar(e) || (e.ip && esLocal(e.ip) ? 'Este equipo (conexión local)' : 'Lugar no disponible')}{e.ip ? <code>{e.ip}</code> : null}</span></div>
                          <div className="acc-uso"><span>{hace(e.ultima_vez)}</span><small>{e.entradas} {e.entradas === 1 ? 'entrada' : 'entradas'}</small></div>
                          <div className="acc-acc">
                            {yo && <em className="acc-tag yo">este equipo</em>}
                            {suyo ? <small className="acc-nota">tu cuenta</small>
                              : neg ? <button className="btn-secondary" disabled={!!trabajando} onClick={() => cambiar('permitir', g, e, false)}><i className="fa-solid fa-lock-open"></i> Permitir</button>
                              : <button className="btn-secondary acc-negar" aria-expanded={abre} onClick={() => setAbierta(abre ? null : `${g.id}|${e.dispositivo_id}`)}><i className="fa-solid fa-ban"></i> Denegar entrada</button>}
                          </div>
                          {abre && !neg && !suyo && (
                            <div className="acc-confirma" role="group" aria-label={`Denegar la entrada a ${g.nombre}`}>
                              <p>¿Denegar la entrada a <b>{g.nombre}</b>? Sus equipos quedan sin ver ni el inicio de sesión; solo les aparece un error.</p>
                              <div>
                                <button className="btn-secondary" disabled={!!trabajando} onClick={() => cambiar('bloquear', g, e, false)}>Solo sus equipos</button>
                                <button className="acc-peligro" disabled={!!trabajando} onClick={() => cambiar('bloquear', g, e, true)}>Equipos y cerrar su cuenta</button>
                                <button className="btn-secondary" onClick={() => setAbierta(null)}>Cancelar</button>
                              </div>
                            </div>
                          )}
                          {neg && !g.activo && !suyo && <div className="acc-confirma"><p>Su cuenta también está cerrada.</p><div><button className="btn-secondary" disabled={!!trabajando} onClick={() => cambiar('permitir', g, e, true)}>Permitir y reabrir su cuenta</button></div></div>}
                        </li>
                      );
                    })}
                  </ul>
                </li>
              ))}
            </ul>
          )}
          <p className="seg-nota">Solo se muestra el país: la ciudad que entrega la conexión suele ser la de la empresa de internet (por eso salían ciudades que no tenían nada que ver). Para reconocer un equipo, fíjate en el tipo de equipo, el navegador y la IP. Si denegas la entrada, el equipo deja de ver hasta el inicio de sesión; si la persona borra los datos del navegador o usa otro equipo, «cerrar su cuenta» es lo que le impide entrar.</p>
        </>)}
    </section>
  );
}
