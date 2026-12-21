import { pedirClave } from '../PedirClave';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { activarTemporada, cerrarTemporada, editarTemporada, eliminarTemporada, listarTemporadas, refrescarTemporada } from '../../lib/temporada';
import { avisar } from '../../lib/avisos';
import { diagnosticarBon } from '../../lib/bonificaciones/baseBon';
import { fFecha } from './util';
import { ReproductorGuia } from '../GuiaVideo';
import { marcarGuiaVista } from '../../lib/guias';

/** Configuración → Temporada de bonificaciones (solo el Administrador la activa o la cierra). */
export default function ConfigTemporada({ esAdmin }) {
  const [lista, setLista] = useState(null), [error, setError] = useState(''), [form, setForm] = useState(null), [ocupado, setOcupado] = useState(false), [diag, setDiag] = useState(null), [guia, setGuia] = useState(null);
  const cargar = () => listarTemporadas().then(l => { setLista(l); setError(''); }).catch(e => { setError(e.message); setLista([]); });
  useEffect(() => { cargar(); refrescarTemporada(); }, []);
  const activa = (lista || []).find(x => x.activa);
  const local = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;      // fecha de Colombia, no la UTC
  const hoy = local(new Date());
  const enDias = n => local(new Date(Date.now() + n * 864e5));

  async function hacer(fn, ok) {
    setOcupado(true);
    try { const r = await fn(); avisar(ok); setForm(null); await cargar(); if (r?.activa && !form?.editar) setGuia(r.id ?? 'nueva'); } catch (e) { setError(e.message || 'No se pudo.'); }
    finally { setOcupado(false); }
  }

  return (
    <section className="panel" id="temporada">
      <div className="panel-header"><div>
        <h2><i className="fa-solid fa-gift" style={{ color: 'var(--primary)', marginRight: 8 }}></i>Temporada de bonificaciones</h2>
        <p>Al activar una temporada aparece el módulo <b>Bonificaciones</b> (solo Administrador e Ingeniero) y la app entra en <b>modo rendimiento</b>: se apagan los adornos pesados porque en temporada se mueven muchos más datos. Al cerrarla, todo vuelve a la normalidad y los datos quedan guardados.</p>
      </div></div>
      {error && <div className="alert err"><i className="fa-solid fa-circle-exclamation"></i> {error}</div>}
      {error && esAdmin && (
        <div className="bon-acciones">
          <button className="btn btn-secondary btn-sm" disabled={diag === 'cargando'} onClick={async () => { setDiag('cargando'); const r = await diagnosticarBon(); setDiag(r.error ? { problemas: [r.error.message] } : r.data); }}>
            {diag === 'cargando' ? <><i className="fa-solid fa-spinner fa-spin"></i> Revisando…</> : <><i className="fa-solid fa-magnifying-glass"></i> Revisar la conexión</>}</button>
          <button className="btn btn-secondary btn-sm" onClick={() => { setError(''); setDiag(null); setLista(null); cargar(); }}><i className="fa-solid fa-rotate"></i> Volver a intentar</button>
        </div>
      )}
      {diag && diag !== 'cargando' && (
        <div className="bon-vista">
          <p><b>Base de Bonificaciones:</b> {diag.host || 'sin URL'} · conexión {diag.conecta ? '✅' : '❌'} · tablas {diag.tablas ? '✅' : '❌'}</p>
          {(diag.problemas || []).length ? <ul>{diag.problemas.map(x => <li key={x}>{x}</li>)}</ul> : <p>Todo bien: ya puedes activar la temporada.</p>}
        </div>
      )}
      {lista === null && <p className="bon-vacio"><i className="fa-solid fa-spinner fa-spin"></i> Revisando…</p>}
      {lista && !error && (
        activa ? (
          <div className="bon-temp-activa">
            <div className="bon-temporada"><span className="bon-punto on"></span><div><strong>{activa.nombre}</strong><small>Activa · {fFecha(activa.inicio)} → {fFecha(activa.fin)} · modo rendimiento encendido</small></div></div>
            <div className="bon-acciones">
              {esAdmin && <Link className="btn btn-primary" to="/bonificaciones"><i className="fa-solid fa-gift"></i> Abrir Bonificaciones</Link>}
              {esAdmin && <button className="btn btn-secondary" disabled={ocupado} onClick={() => setForm({ id: activa.id, nombre: activa.nombre, inicio: activa.inicio, fin: activa.fin, editar: true })}><i className="fa-solid fa-pen"></i> Cambiar nombre o fechas</button>}
              {esAdmin && <button className="btn btn-danger-outline" disabled={ocupado} onClick={() => confirm(`¿Cerrar la temporada «${activa.nombre}»?\n\nEl módulo Bonificaciones se oculta del menú y la app sale del modo rendimiento. Los datos y los cortes de pago NO se borran.`) && hacer(() => cerrarTemporada(activa.id), 'Temporada cerrada. La app vuelve a la normalidad.')}><i className="fa-solid fa-toggle-on"></i> Cerrar temporada</button>}
            </div>
          </div>
        ) : (
          <div className="bon-temp-activa">
            <div className="bon-temporada"><span className="bon-punto"></span><div><strong>Sin temporada activa</strong><small>La app funciona normal y el módulo Bonificaciones no se ve.</small></div></div>
            {esAdmin ? <div className="bon-acciones">
              <button className="btn btn-primary" disabled={ocupado} onClick={() => setForm({ id: null, nombre: '', inicio: hoy, fin: enDias(20) })}><i className="fa-solid fa-toggle-off"></i> Activar temporada</button>
              {lista.length > 0 && <select aria-label="Reactivar una temporada anterior" defaultValue="" onChange={e => { const x = lista.find(y => y.id === Number(e.target.value)); if (x) setForm({ id: x.id, nombre: x.nombre, inicio: x.inicio, fin: x.fin }); }}><option value="" disabled>Reactivar una anterior…</option>{lista.map(x => <option key={x.id} value={x.id}>{x.nombre} ({fFecha(x.inicio)})</option>)}</select>}
            </div> : <p className="bon-nota"><i className="fa-solid fa-lock"></i> Solo el Administrador activa la temporada.</p>}
          </div>
        )
      )}
      {lista && !error && esAdmin && lista.length > 0 && (
        <div className="bon-vista">
          <p><b>Temporadas guardadas</b></p>
          <ul className="bon-lista-temp">
            {lista.map(x => (
              <li key={x.id}>
                <span className={`bon-punto${x.activa ? ' on' : ''}`}></span>
                <span><strong>{x.nombre}</strong> <small>{fFecha(x.inicio)} → {fFecha(x.fin)}{x.activa ? ' · activa' : ''}</small></span>
                <button className="btn btn-danger-outline btn-sm" disabled={ocupado} onClick={() => {
                  const t = prompt(`Vas a ELIMINAR la temporada «${x.nombre}» con todos sus datos (personas, días, parámetros y cortes de pago). No se puede deshacer.\n\nPara confirmar escribe el nombre exacto de la temporada:`);
                  if (t === null) return;
                  if (t.trim() !== x.nombre.trim()) { setError('El nombre no coincide: no se eliminó nada.'); return; }
                  pedirClave({ titulo: `Eliminar la temporada «${x.nombre}»`, detalle: 'Se elimina con todos sus datos. Escribe la clave para eliminar.' })
                    .then(clave => { if (clave) hacer(() => eliminarTemporada(x.id, clave), 'Temporada eliminada. Quedó anotado con tu nombre.'); });
                }}><i className="fa-solid fa-trash"></i> Eliminar</button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {form && (
        <div className="bon-vista bon-form-persona">
          <label>Nombre<input value={form.nombre} maxLength={80} placeholder="Día de la Madre 2027" onChange={e => setForm({ ...form, nombre: e.target.value })} autoFocus /></label>
          <label>Inicio<input type="date" value={form.inicio} onChange={e => setForm({ ...form, inicio: e.target.value })} /></label>
          <label>Fin<input type="date" value={form.fin} min={form.inicio} onChange={e => setForm({ ...form, fin: e.target.value })} /></label>
          <p className="bon-nota"><i className="fa-solid fa-circle-info"></i> {form.inicio && form.fin && form.fin >= form.inicio ? `${Math.round((Date.parse(form.fin) - Date.parse(form.inicio)) / 864e5) + 1} días.` : 'Revisa las fechas.'} Los montos y escalones se ajustan dentro del módulo (pestaña Parámetros).</p>
          <div className="bon-acciones">
            <button className="btn btn-primary" disabled={ocupado || !form.nombre.trim()} onClick={() => hacer(() => (form.editar ? editarTemporada(form.id, form) : activarTemporada(form)), form.editar ? 'Temporada actualizada.' : `Temporada «${form.nombre.trim()}» activa: ya aparece Bonificaciones en el menú.`)}>
              <i className="fa-solid fa-floppy-disk"></i> {form.editar ? 'Guardar' : 'Activar'}</button>
            <button className="btn btn-secondary" onClick={() => setForm(null)}>Cancelar</button>
          </div>
        </div>
      )}
      {guia != null && <ReproductorGuia modulo="bonificaciones" onClose={() => { marcarGuiaVista('bonificaciones', guia); setGuia(null); }} />}
    </section>
  );
}
